import fs from 'node:fs';
import path from 'node:path';

const pkp = JSON.parse(fs.readFileSync('raw_backup/crawl/portal_keys_to_papers.json', 'utf8'));
const home = JSON.parse(fs.readFileSync('raw_backup/crawl/psc_home.json', 'utf8'));
console.log('=== PSC HOME LINKS ===');
console.log(JSON.stringify(home.allLinks, null, 2));
console.log('=== PORTAL NON-PDF LINKS ===');
console.log(JSON.stringify(pkp.allLinks.filter((x) => !x.isPdf).slice(0, 60), null, 2));

const merged = JSON.parse(fs.readFileSync('raw_backup/crawl/merged_links.json', 'utf8'));
const pdfs = merged.filter((x) => x.isPdf);
const buckets = {
  group1: [],
  group2: [],
  aee: [],
  ipo: [],
  welfare_bc_aswo: [],
  endowment_eo: [],
  common_gsma: [],
  other_final_keys: [],
};

for (const p of pdfs) {
  const s = `${p.text} ${p.url} ${p.rowText || ''}`.toLowerCase();
  if (/group.?i\b|group-i\b|group_i\b|072026|112024|182018|072025|282022|012020|group.?1/i.test(s) && !/group.?ii\b|group-ii\b|group_ii\b|group.?2/i.test(s)) {
    buckets.group1.push(p);
  } else if (/group.?ii\b|group-ii\b|group_ii\b|112023|052019|272018|372026|group.?2/i.test(s)) {
    buckets.group2.push(p);
  } else if (/\baee\b|assistant executive engineer|elect|272026|192022|092018|aee_/i.test(s)) {
    buckets.aee.push(p);
  } else if (/industrial promotion|\bipo\b|242026/i.test(s)) {
    buckets.ipo.push(p);
  } else if (/social welfare|tribal welfare|bc welfare|aswo|atwo|asst_bc|262026|202018|252018/i.test(s)) {
    buckets.welfare_bc_aswo.push(p);
  } else if (/endowment|hindu philosophy|executive officer|eo_apro|232026|102025/i.test(s)) {
    buckets.endowment_eo.push(p);
  } else if (/general studies|gsma|gs & ma|paper-i\b|gs_cp|common/i.test(s)) {
    buckets.common_gsma.push(p);
  } else if (/final/i.test(s)) {
    buckets.other_final_keys.push(p);
  }
}

for (const [k, v] of Object.entries(buckets)) {
  console.log(`\n=== BUCKET ${k}: ${v.length} ===`);
  for (const item of v.slice(0, 30)) {
    console.log(`  - ${item.text || '(no text)'} | ${item.url} | ${(item.rowText || '').slice(0, 120)}`);
  }
}
fs.writeFileSync('raw_backup/crawl/exam_buckets.json', JSON.stringify(buckets, null, 2));
