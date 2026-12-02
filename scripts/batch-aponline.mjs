import fs from 'node:fs';
import path from 'node:path';
import { parseApOnlinePdf } from './parse-aponline-pdf.mjs';

const JOBS = [
  ['raw_backup/pdfs/ipo/ipo_2022_p2_final.pdf', 'raw_backup/parsed_aponline/ipo_2022_p2.json'],
  ['raw_backup/pdfs/ipo/ipo_2022_p1_gsma_initial.pdf', 'raw_backup/parsed_aponline/ipo_2022_p1_gsma.json'],
  ['raw_backup/pdfs/ipo/pl_2023_physics_final.pdf', 'raw_backup/parsed_aponline/pl_2023_physics.json'],
  ['raw_backup/pdfs/ipo/pl_2023_chem_final.pdf', 'raw_backup/parsed_aponline/pl_2023_chem.json'],
  ['raw_backup/pdfs/ipo/pl_2023_math_final.pdf', 'raw_backup/parsed_aponline/pl_2023_math.json'],
  ['raw_backup/pdfs/ipo/pl_2023_cs_final.pdf', 'raw_backup/parsed_aponline/pl_2023_cs.json'],
  ['raw_backup/pdfs/welfare/aswo_2024_p1_gsma_final.pdf', 'raw_backup/parsed_aponline/aswo_2024_p1.json'],
  ['raw_backup/pdfs/welfare/aswo_2024_p2_sch_final.pdf', 'raw_backup/parsed_aponline/aswo_2024_p2.json'],
  ['raw_backup/pdfs/welfare/aswo_2024_p3_const_welfare_final.pdf', 'raw_backup/parsed_aponline/aswo_2024_p3.json'],
  ['raw_backup/pdfs/aee/elec_inspector_2024_p2_final.pdf', 'raw_backup/parsed_aponline/elec_inspector_2024_p2.json'],
  ['raw_backup/pdfs/aee/pl_2023_eee_final.pdf', 'raw_backup/parsed_aponline/pl_2023_eee.json'],
  ['raw_backup/pdfs/eo/eo_2021_p1_gsma_final.pdf', 'raw_backup/parsed_aponline/eo_2021_p1.json'],
  ['raw_backup/pdfs/eo/eo_2021_p2_hindu_final.pdf', 'raw_backup/parsed_aponline/eo_2021_p2.json'],
  ['raw_backup/pdfs/eo/ac_endowments_2021_p2_hindu_law.pdf', 'raw_backup/parsed_aponline/ac_endowments_2021_p2.json'],
  ['raw_backup/pdfs/eo/ac_endowments_2021_p3_act.pdf', 'raw_backup/parsed_aponline/ac_endowments_2021_p3.json'],
  ['raw_backup/pdfs/group2/g2_2018_mains_p1_gsma_final.pdf', 'raw_backup/parsed_aponline/g2_2018_mains_p1.json'],
  ['raw_backup/pdfs/group2/g2_2018_mains_p2_aphist_const_final.pdf', 'raw_backup/parsed_aponline/g2_2018_mains_p2.json'],
  ['raw_backup/pdfs/group2/g2_2018_mains_p3_economy_final.pdf', 'raw_backup/parsed_aponline/g2_2018_mains_p3.json'],
  ['raw_backup/pdfs/gsma/gsma_2025_fro_112024_final.pdf', 'raw_backup/parsed_aponline/gsma_2025_fro_112024.json'],
  ['raw_backup/pdfs/gsma/gsma_2024_deo_142023_final.pdf', 'raw_backup/parsed_aponline/gsma_2024_deo_142023.json'],
];

fs.mkdirSync('raw_backup/parsed_aponline', { recursive: true });
for (const [src, dst] of JOBS) {
  if (!fs.existsSync(src)) continue;
  try {
    const qs = await parseApOnlinePdf(src);
    const keyed = qs.filter((q) => q.correctOption).length;
    fs.writeFileSync(dst, JSON.stringify(qs, null, 2));
    console.log(`[APONLINE] ${path.basename(src)} => total=${qs.length}, greenKeyed=${keyed}`);
  } catch (err) {
    console.log(`[ERR] ${path.basename(src)}: ${err.message}`);
  }
}
