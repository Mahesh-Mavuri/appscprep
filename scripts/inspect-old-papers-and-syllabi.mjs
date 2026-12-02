import fs from 'node:fs';

// 1. Inspect portal_Old_Question_Papers.json
for (const fname of ['portal_Old_Question_Papers.json', 'portal_Syllabus.json']) {
  const p = `raw_backup/crawl/${fname}`;
  if (fs.existsSync(p)) {
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    console.log(`\n=== ${fname}: ${j.count} links ===`);
    for (const l of (j.links || []).slice(0, 45)) {
      console.log(`  - ${l.text || '(link)'} | ${l.url} | ${(l.row || '').slice(0, 100)}`);
    }
  }
}

// 2. Locate exact syllabus ranges in the 6 extracted txt files
const keys = ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'];
for (const k of keys) {
  const txt = fs.readFileSync(`raw_backup/local_notes/syllabi/${k}.txt`, 'utf8');
  const idx = txt.search(/ANNEXURE\s*[-–]?\s*(II|III|I)|\bSYLLABUS\b/i);
  const tailIdx = txt.lastIndexOf('SYLLABUS');
  const start = txt.indexOf('--- PAGE 15 ---') > 0 ? Math.min(idx > 0 ? idx : 999999, txt.indexOf('SCHEME AND SYLLABUS') > 0 ? txt.indexOf('SCHEME AND SYLLABUS') : 999999) : idx;
  console.log(`\n=== SYLLABUS ${k}: total=${txt.length}, firstMatch=${idx}, lastSYLLABUS=${tailIdx}, computedStart=${start} ===`);
  const snippet = txt.slice(Math.max(0, start), Math.min(txt.length, Math.max(0, start) + 800));
  console.log(snippet.replace(/\n+/g, ' | '));
}
