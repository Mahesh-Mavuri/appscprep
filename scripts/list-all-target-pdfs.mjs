import fs from 'node:fs';

const files = [
  'raw_backup/crawl/portal_Old_Question_Papers.json',
  'raw_backup/crawl/portal_Syllabus.json',
  'raw_backup/crawl/portal_Click_Here.json',
];

const buckets = JSON.parse(fs.readFileSync('raw_backup/crawl/exam_buckets.json', 'utf8'));
for (const k of ['group1', 'group2', 'aee', 'ipo', 'welfare_bc_aswo', 'endowment_eo', 'common_gsma', 'other_final_keys']) {
  console.log(`\n=== BUCKET: ${k} (${buckets[k].length}) ===`);
  for (const item of buckets[k]) {
    console.log(`  [${item.text}] => ${item.url}`);
  }
}

const oldQ = JSON.parse(fs.readFileSync('raw_backup/crawl/portal_Old_Question_Papers.json', 'utf8'));
console.log(`\n=== OLD QUESTION PAPERS (${oldQ.links.length}) ===`);
for (const l of oldQ.links.filter((x) => x.isPdf)) {
  console.log(`  [${l.row || l.text}] => ${l.url}`);
}

const syl = JSON.parse(fs.readFileSync('raw_backup/crawl/portal_Syllabus.json', 'utf8'));
console.log(`\n=== PORTAL SYLLABUS (${syl.links.length}) ===`);
for (const l of syl.links.filter((x) => x.isPdf)) {
  console.log(`  [${l.row || l.text}] => ${l.url}`);
}
