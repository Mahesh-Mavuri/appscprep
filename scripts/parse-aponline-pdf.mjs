import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

/**
 * Extracts APOnline CBRT Final Key PDFs directly from PDF operator streams,
 * tagging every text run with its exact RGB fill color (#008000 = green/correct, #ff0000 = red/wrong).
 */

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

export async function parseApOnlinePdf(pdfPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const runs = []; // { page, text, color, y }

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const opList = await page.getOperatorList();
    let colorStack = ['#000000'];
    let curColor = '#000000';
    let curY = 0;

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];
      if (fn === pdfjsLib.OPS.save) {
        colorStack.push(curColor);
      } else if (fn === pdfjsLib.OPS.restore) {
        curColor = colorStack.pop() || '#000000';
      } else if (fn === pdfjsLib.OPS.beginText) {
        curY = 0;
      } else if (fn === pdfjsLib.OPS.setFillRGBColor) {
        curColor = String(args?.[0] || '#000000').toLowerCase();
      } else if (fn === pdfjsLib.OPS.setTextMatrix && args) {
        const m = args.length === 1 ? args[0] : args;
        curY = Math.round(m?.[5] ?? 0);
      } else if (fn === pdfjsLib.OPS.moveText && args) {
        const dy = Array.isArray(args[0]) ? args[0][1] : args[1];
        curY = Math.round(curY + (dy ?? 0));
      } else if (fn === pdfjsLib.OPS.nextLine) {
        curY -= 12;
      } else if (fn === pdfjsLib.OPS.showText || fn === pdfjsLib.OPS.showSpacedText) {
        const txt = extractGlyphText(args?.[0]);
        if (txt.trim()) {
          runs.push({ page: p, y: curY, color: curColor, text: txt });
        }
      }
    }
  }

  // Group runs into lines by (page, abs difference in y <= 5)
  const lines = [];
  for (const r of runs) {
    const last = lines[lines.length - 1];
    if (last && last.page === r.page && Math.abs(last.y - r.y) <= 5) {
      last.text = last.text.endsWith(' ') || r.text.startsWith(' ') ? last.text + r.text : `${last.text} ${r.text}`;
      if (r.color === '#008000') last.hasGreen = true;
      if (r.color === '#ff0000') last.hasRed = true;
    } else {
      lines.push({
        page: r.page,
        y: r.y,
        text: r.text,
        hasGreen: r.color === '#008000',
        hasRed: r.color === '#ff0000',
      });
    }
  }

  // Group lines into Question objects
  const rawQuestions = [];
  let cur = null;
  let inOptions = false;
  let curOpt = null;

  for (const ln of lines) {
    const clean = ln.text.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const qMatch = clean.match(/^Question Number\s*:\s*(\d+)\s+Question Id\s*:\s*(\d+)/i);
    if (qMatch) {
      if (curOpt && cur) cur.options.push(curOpt);
      curOpt = null;
      inOptions = false;
      cur = { qNo: Number(qMatch[1]), qId: qMatch[2], page: ln.page, lines: [], options: [] };
      rawQuestions.push(cur);
      continue;
    }
    if (!cur) continue;
    if (/^(Question Type|Correct Marks|Wrong Marks|Single Line|Sub-Section|Section type|Is Question|Calculator|Response Time|Think Time|Minimum Instruction|Enable Mark|Maximum Instruction|Is Section|Examiner|Show Progress)/i.test(clean)) {
      continue;
    }
    if (/^None Response Time/i.test(clean)) {
      const stripped = clean.replace(/^None Response Time\s*:\s*N\.A Think Time\s*:\s*N\.A Minimum Instruction Time\s*:\s*\d+/i, '').trim();
      if (stripped) cur.lines.push(stripped);
      continue;
    }
    if (/^Correct Marks\s*:/i.test(clean)) continue;
    if (/^Options\s*:$/i.test(clean)) {
      inOptions = true;
      continue;
    }
    if (!inOptions) {
      cur.lines.push(clean);
    } else {
      const optMatch = clean.match(/^([1-4])\.\s*(.*)$/);
      if (optMatch) {
        if (curOpt) cur.options.push(curOpt);
        curOpt = { num: optMatch[1], text: optMatch[2].trim(), isCorrect: ln.hasGreen };
      } else if (curOpt) {
        curOpt.text = `${curOpt.text} ${clean}`.trim();
        if (ln.hasGreen) curOpt.isCorrect = true;
      }
    }
  }
  if (curOpt && cur) cur.options.push(curOpt);

  // Deduplicate English vs Telugu copies by qId (prefer ASCII stem)
  const qMap = new Map();
  for (const q of rawQuestions) {
    const stem = q.lines
      .join(' ')
      .replace(/None Response Time\s*:\s*N\.A\s*Think Time\s*:\s*N\.A\s*Minimum Instruction Time\s*:\s*\d+/gi, '')
      .replace(/Correct Marks\s*:\s*[\d.]+\s*Wrong Marks\s*:\s*[\d.]+/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const asciiCount = (stem.match(/[A-Za-z]/g) || []).length;
    const prev = qMap.get(q.qId);
    if (!prev || asciiCount > prev._ascii) {
      const correctOpt = q.options.find((o) => o.isCorrect);
      qMap.set(q.qId, {
        qNo: q.qNo,
        qId: q.qId,
        page: q.page,
        stem,
        options: q.options,
        correctOption: correctOpt ? correctOpt.num : null,
        correctText: correctOpt ? correctOpt.text : null,
        _ascii: asciiCount,
      });
    }
  }

  return Array.from(qMap.values()).map(({ _ascii, ...rest }) => rest);
}

if (process.argv[1] && process.argv[1].endsWith('parse-aponline-pdf.mjs') && process.argv[2]) {
  const input = process.argv[2];
  const out = process.argv[3];
  const parsed = await parseApOnlinePdf(input);
  const withKey = parsed.filter((q) => q.correctOption).length;
  console.log(`Parsed ${parsed.length} unique questions from ${path.basename(input)} (with green final key: ${withKey})`);
  console.log('Sample 1:', JSON.stringify(parsed[0], null, 2));
  console.log('Sample 2:', JSON.stringify(parsed[1], null, 2));
  if (out) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(parsed, null, 2));
  }
}
