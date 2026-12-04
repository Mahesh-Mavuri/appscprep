import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from 'canvas';
import { createWorker } from 'tesseract.js';

function extractGlyphText(glyphArray) {
  if (!Array.isArray(glyphArray)) return '';
  let out = '';
  for (const g of glyphArray) {
    if (typeof g === 'number') {
      if (g < -120) out += ' ';
    } else if (g && typeof g === 'object' && g.unicode) {
      out += g.unicode;
    }
  }
  return out;
}

function imgToCanvas(img, scale = 2, pad = 16) {
  const c0 = createCanvas(img.width, img.height);
  const ctx0 = c0.getContext('2d');
  const idata = ctx0.createImageData(img.width, img.height);
  if (img.data.length === img.width * img.height * 4) {
    idata.data.set(img.data);
  } else if (img.data.length === img.width * img.height * 3) {
    for (let s = 0, d = 0; s < img.data.length; s += 3, d += 4) {
      idata.data[d] = img.data[s];
      idata.data[d + 1] = img.data[s + 1];
      idata.data[d + 2] = img.data[s + 2];
      idata.data[d + 3] = 255;
    }
  } else if (img.data.length === img.width * img.height) {
    for (let s = 0, d = 0; s < img.data.length; s++, d += 4) {
      idata.data[d] = idata.data[d + 1] = idata.data[d + 2] = img.data[s];
      idata.data[d + 3] = 255;
    }
  }
  ctx0.putImageData(idata, 0, 0);

  const c = createCanvas(img.width * scale + pad * 2, img.height * scale + pad * 2);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(c0, pad, pad, img.width * scale, img.height * scale);
  return c;
}

async function processPdf(name, pdfPath, jsonPath) {
  const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const targetQIds = new Set();
  for (const q of parsed) {
    const stem = (q.stem || '')
      .replace(/Corr\s*ect Marks\s*:\s*[\d.]+\s*W\s*r\s*ong Marks\s*:\s*[\d.]+/gi, '')
      .replace(/Instruction\s*T\s*ime\s*:\s*\d+/gi, '')
      .trim();
    const nonEmptyOpts = (q.options || []).filter((o) => o.text && o.text.trim().length > 0).length;
    if (stem.length < 8 || nonEmptyOpts < 4) {
      targetQIds.add(q.qId);
    }
  }

  const outDir = path.join('raw_backup/ocr_images', name);
  fs.mkdirSync(outDir, { recursive: true });
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;

  let curQId = null;
  let curQNo = null;
  let curSlot = 'stem';
  let lineBuf = '';
  let lastY = 0;
  let curY = 0;
  const extracted = []; // { qNo, qId, slot, page, width, height, pngPath }
  const seenKey = new Set();

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const ops = await page.getOperatorList();

    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      const args = ops.argsArray[i];
      if (fn === pdfjsLib.OPS.beginText) {
        curY = 0;
      } else if (fn === pdfjsLib.OPS.setTextMatrix && args) {
        const m = args.length === 1 ? args[0] : args;
        const ny = Math.round(m?.[5] ?? 0);
        if (Math.abs(ny - lastY) > 5) lineBuf = '';
        curY = lastY = ny;
      } else if (fn === pdfjsLib.OPS.moveText && args) {
        const dy = Array.isArray(args[0]) ? args[0][1] : args[1];
        if (Math.abs(dy ?? 0) > 5) lineBuf = '';
        curY = lastY = Math.round(curY + (dy ?? 0));
      } else if (fn === pdfjsLib.OPS.nextLine) {
        lineBuf = '';
        curY -= 12;
      } else if (fn === pdfjsLib.OPS.showText || fn === pdfjsLib.OPS.showSpacedText) {
        lineBuf += extractGlyphText(args?.[0]);
        const clean = lineBuf.replace(/\s+/g, ' ').trim();
        const qm = clean.match(/Question Number\s*:\s*(\d+)\s+Question Id\s*:\s*(\d+)/i);
        if (qm) {
          curQNo = Number(qm[1]);
          curQId = qm[2];
          curSlot = 'stem';
        } else if (/^Options\s*:/i.test(clean)) {
          curSlot = 'opt0';
        } else {
          const om = clean.match(/^([1-4])\.\s*/);
          if (om && curSlot.startsWith('opt')) {
            curSlot = `opt${om[1]}`;
          }
        }
      } else if (fn === pdfjsLib.OPS.paintImageXObject && curQId && targetQIds.has(curQId)) {
        const imgName = args[0];
        const img = page.objs.has(imgName) ? page.objs.get(imgName) : (page.commonObjs.has(imgName) ? page.commonObjs.get(imgName) : null);
        if (!img || !img.data || (img.width <= 20 && img.height <= 20)) continue;
        // Avoid duplicates across English/Telugu copies by keying (qId, slot, idx)
        const key = `${curQId}_${curSlot}_${img.width}x${img.height}`;
        if (seenKey.has(key)) continue;
        seenKey.add(key);

        const pngName = `q${String(curQNo).padStart(3, '0')}_${curQId}_${curSlot}_p${p}.png`;
        const pngPath = path.join(outDir, pngName);
        const canvas = imgToCanvas(img);
        fs.writeFileSync(pngPath, canvas.toBuffer('image/png'));
        extracted.push({ qNo: curQNo, qId: curQId, slot: curSlot, page: p, width: img.width, height: img.height, pngPath });
      }
    }
  }

  console.log(`[IMG] ${name}: extracted ${extracted.length} images for ${targetQIds.size} target Qs`);

  const worker = await createWorker('eng');
  for (const item of extracted) {
    const { data: { text } } = await worker.recognize(item.pngPath);
    item.ocrText = text.replace(/\s+/g, ' ').trim();
  }
  await worker.terminate();

  const outJson = path.join(outDir, 'ocr_extracted.json');
  fs.writeFileSync(outJson, JSON.stringify(extracted, null, 2));
  console.log(`[OCR] ${name}: saved ${outJson}`);
}

const jobs = [
  {
    name: 'elec_inspector_2024_p2',
    pdf: 'raw_backup/pdfs/aee/elec_inspector_2024_p2_final.pdf',
    json: 'raw_backup/parsed_aponline/elec_inspector_2024_p2.json',
  },
  {
    name: 'ipo_2022_p2',
    pdf: 'raw_backup/pdfs/ipo/ipo_2022_p2_final.pdf',
    json: 'raw_backup/parsed_aponline/ipo_2022_p2.json',
  },
  {
    name: 'aswo_2019_p1_gsma',
    pdf: 'raw_backup/pdfs/welfare/aswo_2019_p1_gsma_final.pdf',
    json: 'raw_backup/parsed_aponline/aswo_2019_p1.json',
  },
  {
    name: 'pl_2023_chem',
    pdf: 'raw_backup/pdfs/ipo/pl_2023_chem_final.pdf',
    json: 'raw_backup/parsed_aponline/pl_2023_chem.json',
  },
  {
    name: 'pl_2023_cs',
    pdf: 'raw_backup/pdfs/ipo/pl_2023_cs_final.pdf',
    json: 'raw_backup/parsed_aponline/pl_2023_cs.json',
  },
];

const requestedJob = process.argv[2];
const selectedJobs = requestedJob
  ? jobs.filter((job) => job.name === requestedJob)
  : jobs.slice(0, 2);

if (requestedJob && selectedJobs.length === 0) {
  throw new Error(`Unknown APOnline image-extraction job: ${requestedJob}`);
}

for (const job of selectedJobs) {
  await processPdf(job.name, job.pdf, job.json);
}
