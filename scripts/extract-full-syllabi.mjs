import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const APPSC = 'C:\\Users\\mahes\\OneDrive\\Desktop\\APPSC';
const DOCS = [
  { key: 'group1', file: path.join(APPSC, 'GROUP-I SERVICES', 'Group_I_07_2026.pdf') },
  { key: 'group2', file: path.join(APPSC, 'GROUP-II SERVICES', 'Group_II_Detailed_Notification_37_2026.pdf') },
  { key: 'aee_electrical', file: path.join(APPSC, 'AEE', 'AEE_Revised_272026.pdf') },
  { key: 'ipo', file: path.join(APPSC, 'INDUSTRIAL PROMOTION OFFICERS', 'IPODetailedNotification_242026.pdf') },
  { key: 'aswo_bc_welfare', file: path.join(APPSC, 'ASSISTANT SOCIAL WELFARE OFFICER IN A.P. SOCIAL WELFARE SERVICE', 'ASWO_ATWO_262026.pdf') },
  { key: 'eo_grade3', file: path.join(APPSC, 'EXECUTIVE OFFICER GRADE-III IN A.P. ENDOWMENTS SUBORDINATE SERVICE', 'EO_Grade_III_DetailedNotification_232026.pdf') },
];

fs.mkdirSync('raw_backup/local_notes/syllabi', { recursive: true });

async function extractText(filePath) {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  let pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    const tc = await p.getTextContent();
    // Reconstruct lines by Y coordinate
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
  return pages;
}

async function main() {
  for (const d of DOCS) {
    const pages = await extractText(d.file);
    const full = pages.map((p) => `--- PAGE ${p.page} ---\n${p.text}`).join('\n\n');
    fs.writeFileSync(`raw_backup/local_notes/syllabi/${d.key}.txt`, full, 'utf8');
    // Find annexure/syllabus start
    const sylIdx = pages.findIndex((p) => /SYLLABUS|SCHEME AND SYLLABUS|PAPER-I/i.test(p.text) && p.page > 5);
    console.log(`${d.key}: ${pages.length} pages, syllabus starts around page ${sylIdx >= 0 ? pages[sylIdx].page : 'N/A'}, total chars=${full.length}`);
  }
}

main().catch(console.error);
