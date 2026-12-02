import fs from 'node:fs';
import path from 'node:path';
import { extractPdfTextPages } from './pdf-utils.mjs';

const PDF_ROOT = path.resolve('raw_backup/pdfs');
const APPSC_LOCAL = [
  'C:\\Users\\mahes\\OneDrive\\Desktop\\APPSC\\AEE\\Previous Papers\\GSMA (1).pdf',
  'C:\\Users\\mahes\\OneDrive\\Desktop\\APPSC\\AEE\\Previous Papers\\GSMA_Common_14_Notifications_03022026.pdf',
  'C:\\Users\\mahes\\OneDrive\\Desktop\\APPSC\\EXECUTIVE OFFICER GRADE-III IN A.P. ENDOWMENTS SUBORDINATE SERVICE\\Previous Papers\\GSMA.pdf',
  'C:\\Users\\mahes\\OneDrive\\Desktop\\APPSC\\EXECUTIVE OFFICER GRADE-III IN A.P. ENDOWMENTS SUBORDINATE SERVICE\\Previous Papers\\PaperII.pdf',
];

function walk(dir) {
  let out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else if (e.name.toLowerCase().endsWith('.pdf')) out.push(full);
  }
  return out;
}

async function main() {
  const files = [...walk(PDF_ROOT), ...APPSC_LOCAL.filter((p) => fs.existsSync(p))];
  fs.mkdirSync('raw_backup/extracted_text', { recursive: true });
  const report = [];
  for (const f of files) {
    try {
      const { numPages, pages } = await extractPdfTextPages(f);
      const totalChars = pages.reduce((a, p) => a + p.text.length, 0);
      const avgChars = Math.round(totalChars / Math.max(1, numPages));
      const mode = avgChars > 180 ? 'TEXT' : 'SCANNED';
      const rel = path.basename(f, '.pdf');
      const cat = f.includes('OneDrive') ? 'local_applied' : path.basename(path.dirname(f));
      if (totalChars > 100) {
        fs.mkdirSync(path.join('raw_backup/extracted_text', cat), { recursive: true });
        fs.writeFileSync(
          path.join('raw_backup/extracted_text', cat, `${rel}.txt`),
          pages.map((p) => `--- PAGE ${p.page} ---\n${p.text}`).join('\n\n'),
          'utf8'
        );
      }
      report.push({ cat, file: path.basename(f), numPages, totalChars, avgChars, mode, path: f });
      console.log(`[${mode}] ${cat}/${path.basename(f)} | pages=${numPages} | avgChars=${avgChars}`);
    } catch (err) {
      report.push({ file: path.basename(f), mode: 'ERROR', error: err.message, path: f });
      console.log(`[ERR] ${path.basename(f)}: ${err.message}`);
    }
  }
  fs.writeFileSync('raw_backup/crawl/pdf_probe_report.json', JSON.stringify(report, null, 2));
}

main().catch(console.error);
