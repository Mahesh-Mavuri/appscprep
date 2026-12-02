import fs from 'node:fs';

const keys = ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'];
for (const k of keys) {
  const txt = fs.readFileSync(`raw_backup/local_notes/syllabi/${k}.txt`, 'utf8');
  const pages = txt.split(/--- PAGE \d+ ---/);
  console.log(`\n==================== ${k} (${pages.length - 1} pages) ====================`);
  for (let i = 1; i < pages.length; i++) {
    const p = pages[i];
    if (/ANNEXURE\s*[-–]?\s*(II|III)|SCHEME AND SYLLABUS|SCHEME OF THE EXAMINATION|GENERAL STUDIES AND MENTAL ABILITY|PAPER\s*[-–]?\s*(I|II|III|IV|V)\b/i.test(p) && i >= 4) {
      const firstLine = p.trim().split('\n').slice(0, 4).join(' // ').slice(0, 180);
      console.log(`  p.${i}: ${firstLine}`);
    }
  }
}
