import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from 'canvas';
import { createWorker } from 'tesseract.js';

const insecureAgent = new https.Agent({ rejectUnauthorized: false });

export async function downloadPdf(url, destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 2000) {
    return destPath;
  }
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0',
    },
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return destPath;
}

export async function extractPdfTextPages(pdfPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    const tc = await p.getTextContent();
    const lines = [];
    let currentY = null;
    let buf = [];
    for (const it of tc.items) {
      const y = Math.round(it.transform[5]);
      if (currentY !== null && Math.abs(y - currentY) > 4) {
        lines.push(buf.join(' ').replace(/\s+/g, ' ').trim());
        buf = [];
      }
      currentY = y;
      buf.push(it.str);
    }
    if (buf.length) lines.push(buf.join(' ').replace(/\s+/g, ' ').trim());
    pages.push({ page: i, text: lines.filter(Boolean).join('\n') });
  }
  return { numPages: doc.numPages, pages };
}

class NodeCanvasFactory {
  create(width, height) {
    const canvas = createCanvas(width, height);
    const context = canvas.getContext('2d');
    return { canvas, context };
  }
  reset(canvasAndContext, width, height) {
    canvasAndContext.canvas.width = width;
    canvasAndContext.canvas.height = height;
  }
  destroy(canvasAndContext) {
    canvasAndContext.canvas.width = 0;
    canvasAndContext.canvas.height = 0;
    canvasAndContext.canvas = null;
    canvasAndContext.context = null;
  }
}

export async function renderAndOcrPdf(pdfPath, renderDir, options = {}) {
  const { startPage = 1, endPage = null, scale = 1.8, runOcr = true } = options;
  fs.mkdirSync(renderDir, { recursive: true });
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0, canvasFactory: new NodeCanvasFactory() }).promise;
  const maxPage = Math.min(doc.numPages, endPage || doc.numPages);

  let worker = null;
  if (runOcr) {
    worker = await createWorker('eng');
  }

  const results = [];
  try {
    for (let i = startPage; i <= maxPage; i++) {
      const pngPath = path.join(renderDir, `page_${String(i).padStart(3, '0')}.png`);
      if (!fs.existsSync(pngPath)) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = createCanvas(viewport.width, viewport.height);
        const context = canvas.getContext('2d');
        await page.render({ canvasContext: context, viewport }).promise;
        fs.writeFileSync(pngPath, canvas.toBuffer('image/png'));
      }
      let ocrText = '';
      if (worker) {
        const { data: ocr } = await worker.recognize(pngPath);
        ocrText = ocr.text;
      }
      results.push({ page: i, pngPath, ocrText });
    }
  } finally {
    if (worker) await worker.terminate();
  }
  return { numPages: doc.numPages, results };
}
