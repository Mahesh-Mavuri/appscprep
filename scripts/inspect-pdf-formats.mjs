import fs from 'node:fs';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

// 1. Check page 4-6 of eo_2025_p2_hindu_final.txt and g2_2023_mains_p1_final_qp.txt
for (const p of [
  'raw_backup/extracted_text/eo/eo_2025_p2_hindu_final.txt',
  'raw_backup/extracted_text/group2/g2_2023_mains_p1_final_qp.txt',
  'raw_backup/extracted_text/group2/g2_2018_mains_p2_aphist_const_final.txt',
  'raw_backup/extracted_text/group1/g1_2022_prelims_p1_final.txt',
  'raw_backup/extracted_text/welfare/aswo_2024_p2_sch_final.txt',
  'raw_backup/extracted_text/welfare/aswo_2024_p3_const_welfare_final.txt',
  'raw_backup/extracted_text/welfare/bc_welfare_2018_gsma_final.txt',
  'raw_backup/extracted_text/aee/elec_inspector_2024_p2_final.txt',
]) {
  if (!fs.existsSync(p)) continue;
  const txt = fs.readFileSync(p, 'utf8');
  const pg4 = txt.split(/--- PAGE 5 ---/)[1]?.slice(0, 900) || txt.slice(0, 900);
  console.log(`\n=== SAMPLE p.5 of ${p.split('/').slice(-2).join('/')} ===\n${pg4}`);
}

// 2. Check RGB colors / icons in ipo_2022_p2_final.pdf page 2 to see how APOnline marks green vs red!
async function checkColors(pdfPath, pageNum = 2) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const page = await doc.getPage(pageNum);
  const op = await page.getOperatorList();
  const colors = new Set();
  for (let i = 0; i < op.fnArray.length; i++) {
    const fn = op.fnArray[i];
    if (fn === pdfjsLib.OPS.setFillRGBColor || fn === pdfjsLib.OPS.setStrokeRGBColor) {
      colors.add(JSON.stringify(op.argsArray[i]));
    }
  }
  console.log(`\nRGB colors in ${pdfPath} p.${pageNum}:`, [...colors]);
}
await checkColors('raw_backup/pdfs/ipo/ipo_2022_p2_final.pdf', 2);
await checkColors('raw_backup/pdfs/welfare/aswo_2024_p2_sch_final.pdf', 2);
await checkColors('raw_backup/pdfs/aee/elec_inspector_2024_p2_final.pdf', 2);
