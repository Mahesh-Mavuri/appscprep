import { chromium } from 'playwright';
import fs from 'node:fs';

const buckets = JSON.parse(fs.readFileSync('raw_backup/crawl/exam_buckets.json', 'utf8'));
for (const [k, v] of Object.entries(buckets)) {
  const finals = v.filter((x) => /final/i.test(x.url + ' ' + x.text) || !/initial|revised/i.test(x.url));
  console.log(`\n*** ${k} (total=${v.length}, final_or_paper=${finals.length}) ***`);
  for (const x of finals.slice(0, 50)) {
    console.log(`  ${x.text} => ${x.url}`);
  }
}

let browser;
for (const channel of ['chrome', 'msedge', undefined]) {
  try {
    browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
    break;
  } catch {}
}
const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
const page = await ctx.newPage();

await page.goto('https://portal-psc.ap.gov.in/Default.aspx', { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(2500);
const links = await page.evaluate(() =>
  Array.from(document.querySelectorAll('a[href]'))
    .map((a) => ({
      text: (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim(),
      url: a.href,
    }))
    .filter((x) => x.url && !x.url.endsWith('#') && !x.url.startsWith('javascript:'))
);
fs.writeFileSync('raw_backup/crawl/portal_default_links.json', JSON.stringify(links, null, 2));
console.log('\n=== PORTAL DEFAULT LINKS ===', links.length);
for (const l of links) {
  if (/question|paper|key|notif|syllabus|old|main|prev/i.test(l.text + ' ' + l.url)) {
    console.log(`  NAV: ${l.text} => ${l.url}`);
  }
}

const subTargets = links
  .filter((l) => /question|paper|notif|syllabus|old|main|prev/i.test(l.text + ' ' + l.url) && !/KeysToPapers/i.test(l.url))
  .slice(0, 12);

for (const t of subTargets) {
  try {
    await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(2500);
    const subLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href]'))
        .map((a) => ({
          text: (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim(),
          url: a.href,
          isPdf: /\.pdf(\?|$)/i.test(a.href),
          row: (a.closest('tr')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 220),
        }))
        .filter((x) => x.isPdf || /group|aee|ipo|welfare|endowment|paper|main/i.test(x.text + ' ' + x.url))
    );
    const safe = (t.text || 'sub').replace(/[^a-z0-9]+/gi, '_').slice(0, 35);
    fs.writeFileSync(`raw_backup/crawl/portal_${safe}.json`, JSON.stringify({ target: t, count: subLinks.length, links: subLinks }, null, 2));
    console.log(`Subpage [${t.text}] ${t.url} => ${subLinks.length} links`);
  } catch (e) {
    console.log(`Subpage error [${t.url}]: ${e.message}`);
  }
}

await browser.close();
