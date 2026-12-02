import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const APPSC_DIR = 'C:\\Users\\mahes\\OneDrive\\Desktop\\APPSC';
const OUT_DIR = path.resolve('raw_backup/local_notes');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function readPdfSummary(filePath, maxPages = 15) {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const pages = [];
  const limit = Math.min(doc.numPages, maxPages);
  for (let i = 1; i <= limit; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    const text = tc.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
    pages.push({ page: i, chars: text.length, preview: text.slice(0, 500) });
  }
  return { file: path.basename(filePath), fullPath: filePath, numPages: doc.numPages, sampledPages: pages };
}

async function main() {
  const targets = [
    path.join(APPSC_DIR, 'GROUP-II SERVICES', 'Indian Society Notes.pdf'),
    ...fs.readdirSync(path.join(APPSC_DIR, 'Books')).filter((f) => f.endsWith('.pdf')).map((f) => path.join(APPSC_DIR, 'Books', f)),
    path.join(APPSC_DIR, 'Books', 'Aptitude', 'RS Agarwal Book.pdf'),
    ...fs.readdirSync(path.join(APPSC_DIR, 'Social VI')).filter((f) => f.endsWith('.pdf')).map((f) => path.join(APPSC_DIR, 'Social VI', f)),
  ];

  const catalog = [];
  for (const t of targets) {
    if (!fs.existsSync(t)) continue;
    try {
      const info = await readPdfSummary(t, t.includes('Social VI') ? 2 : 8);
      catalog.push(info);
      console.log(`${info.file}: ${info.numPages} pages (p1 chars=${info.sampledPages[0]?.chars || 0})`);
    } catch (err) {
      console.error(`Failed ${t}: ${err.message}`);
    }
  }
  fs.writeFileSync(path.join(OUT_DIR, 'books_and_notes_catalog.json'), JSON.stringify(catalog, null, 2));
}

main().catch(console.error);
