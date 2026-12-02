import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { createWorker } from 'tesseract.js';

function cleanStem(stem) {
  return (stem || '')
    .replace(/Corr\s*ect Marks\s*:\s*[\d.]+\s*W\s*r\s*ong Marks\s*:\s*[\d.]+/gi, '')
    .replace(/Instruction\s*T\s*ime\s*:\s*\d+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getNeededPages(jsonPath) {
  const arr = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const pages = new Set();
  for (const q of arr) {
    const stem = cleanStem(q.stem);
    const nonEmptyOpts = (q.options || []).filter((o) => o.text && o.text.trim().length > 0).length;
    if (stem.length < 8 || nonEmptyOpts < 4) {
      if (q.page) pages.add(q.page);
      // Sometimes a question spans into the next page
      if (q.page) pages.add(q.page + 1);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

async function main() {
  const jobs = [
    {
      name: 'elec_inspector_2024_p2',
      json: 'raw_backup/parsed_aponline/elec_inspector_2024_p2.json',
      pdf: 'raw_backup/pdfs/aee/elec_inspector_2024_p2_final.pdf',
    },
    {
      name: 'ipo_2022_p2',
      json: 'raw_backup/parsed_aponline/ipo_2022_p2.json',
      pdf: 'raw_backup/pdfs/ipo/ipo_2022_p2_final.pdf',
    },
    {
      name: 'ipo_2022_p1_gsma',
      json: 'raw_backup/parsed_aponline/ipo_2022_p1_gsma.json',
      pdf: 'raw_backup/pdfs/ipo/ipo_2022_p1_gsma_initial.pdf',
    },
  ];

  const root = process.cwd();
  const server = http.createServer((req, res) => {
    const rel = req.url.split('?')[0];
    if (rel === '/viewer.html') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`<!doctype html><html><body><canvas id="c"></canvas>
      <script type="module">
        import * as pdfjsLib from '/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs';
        window.renderPdfPage = async (pdfUrl, pageNum, scale = 2.0) => {
          if (!window._pdfCache) window._pdfCache = {};
          if (!window._pdfCache[pdfUrl]) window._pdfCache[pdfUrl] = await pdfjsLib.getDocument(pdfUrl).promise;
          const doc = window._pdfCache[pdfUrl];
          if (pageNum < 1 || pageNum > doc.numPages) return null;
          const page = await doc.getPage(pageNum);
          const vp = page.getViewport({ scale });
          const c = document.getElementById('c');
          c.width = vp.width; c.height = vp.height;
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
          return c.toDataURL('image/png');
        };
      </script></body></html>`);
      return;
    }
    const fp = path.join(root, decodeURIComponent(rel));
    if (!fs.existsSync(fp)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    const ext = path.extname(fp);
    const ct = ext === '.mjs' || ext === '.js' ? 'application/javascript' : ext === '.pdf' ? 'application/pdf' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': ct });
    fs.createReadStream(fp).pipe(res);
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/viewer.html`);
  const worker = await createWorker('eng');

  try {
    for (const job of jobs) {
      const outDir = path.join('raw_backup/ocr_cache', job.name);
      fs.mkdirSync(outDir, { recursive: true });
      const cacheFile = path.join(outDir, 'ocr_pages.json');
      const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
      const needed = getNeededPages(job.json);
      console.log(`[OCR] ${job.name}: ${needed.length} pages needed`);

      for (const pg of needed) {
        if (cache[pg]) continue;
        const dataUrl = await page.evaluate(({ pdfUrl, pg }) => window.renderPdfPage(pdfUrl, pg, 2.0), {
          pdfUrl: '/' + job.pdf,
          pg,
        });
        if (!dataUrl) continue;
        const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
        const { data: { text } } = await worker.recognize(buf);
        cache[pg] = text;
        if (Object.keys(cache).length % 10 === 0) {
          fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
        }
      }
      fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
      console.log(`[OCR] ${job.name}: saved ${Object.keys(cache).length} OCR pages -> ${cacheFile}`);
    }
  } finally {
    await worker.terminate();
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
