import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('raw_backup/crawl');
const PDF_DIR = path.resolve('raw_backup/pdfs');
const LOCAL_KEYS_JSON = 'C:\\Users\\mahes\\OneDrive\\Desktop\\APPSC\\AEE\\Previous Papers\\appsc_keys_links.json';

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(PDF_DIR, { recursive: true });

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({
        headless: true,
        ...(channel ? { channel } : {}),
        args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
      });
    } catch (err) {
      console.warn(`Launch channel=${channel || 'bundled'} failed: ${err.message}`);
    }
  }
  throw new Error('Could not launch Chrome, Edge, or bundled Chromium');
}

async function collectAllLinksFromPage(page, url, label) {
  console.log(`\n[Crawl] Opening ${label}: ${url}`);
  const result = {
    url,
    label,
    title: '',
    status: null,
    navLinks: [],
    allLinks: [],
    tables: [],
    textSample: '',
    error: null,
  };
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    result.status = resp?.status() ?? null;
    await page.waitForTimeout(3000);
    // Try expanding any accordions / DataTable lengths / year tabs if present
    await page.evaluate(async () => {
      const selects = document.querySelectorAll('select');
      for (const s of selects) {
        const opts = Array.from(s.options);
        const allOpt = opts.find((o) => /all|-1|100|500/i.test(o.value) || /all|100|500/i.test(o.textContent || ''));
        if (allOpt) {
          s.value = allOpt.value;
          s.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      const toggles = document.querySelectorAll('[data-bs-toggle="collapse"], [data-toggle="collapse"], .accordion-button.collapsed');
      toggles.forEach((el) => {
        try { el.click(); } catch {}
      });
    });
    await page.waitForTimeout(2000);

    const extracted = await page.evaluate(() => {
      const title = document.title;
      const seen = new Set();
      const allLinks = [];
      for (const a of document.querySelectorAll('a[href]')) {
        const href = a.href || a.getAttribute('href') || '';
        const text = (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim();
        const row = a.closest('tr');
        const rowText = row ? row.innerText.replace(/\s+/g, ' ').trim() : '';
        const parentText = a.closest('div, li, td')?.innerText?.replace(/\s+/g, ' ').trim().slice(0, 300) || '';
        const key = `${href}::${text}`;
        if (href && !seen.has(key)) {
          seen.add(key);
          allLinks.push({
            text,
            url: href,
            isPdf: /\.pdf(\?|$)/i.test(href),
            rowText: rowText || parentText,
          });
        }
      }
      // Also look for onclick URLs / window.open
      for (const el of document.querySelectorAll('[onclick]')) {
        const oc = el.getAttribute('onclick') || '';
        const m = oc.match(/(https?:\/\/[^'")\s]+|\/[^'")\s]+\.pdf)/i);
        if (m) {
          allLinks.push({
            text: (el.innerText || '').replace(/\s+/g, ' ').trim(),
            url: m[1].startsWith('http') ? m[1] : new URL(m[1], location.origin).href,
            isPdf: /\.pdf/i.test(m[1]),
            rowText: oc,
          });
        }
      }
      const tables = Array.from(document.querySelectorAll('table')).slice(0, 20).map((t) => {
        return Array.from(t.querySelectorAll('tr')).slice(0, 300).map((tr) =>
          Array.from(tr.querySelectorAll('th,td')).map((td) => ({
            text: (td.innerText || '').replace(/\s+/g, ' ').trim(),
            links: Array.from(td.querySelectorAll('a[href]')).map((a) => ({
              text: (a.innerText || '').replace(/\s+/g, ' ').trim(),
              href: a.href,
            })),
          }))
        );
      });
      const textSample = (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 4000);
      return { title, allLinks, tables, textSample };
    });

    result.title = extracted.title;
    result.allLinks = extracted.allLinks;
    result.tables = extracted.tables;
    result.textSample = extracted.textSample;
    console.log(`[Crawl] ${label}: status=${result.status}, links=${result.allLinks.length}, tables=${result.tables.length}`);
  } catch (err) {
    result.error = err.message;
    console.error(`[Crawl] Error on ${label}: ${err.message}`);
  }
  return result;
}

async function main() {
  const browser = await launchBrowser();
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    acceptDownloads: true,
  });
  const page = await context.newPage();

  const targets = [
    { url: 'https://portal-psc.ap.gov.in/HomePages/KeysToPapers', label: 'portal_keys_to_papers' },
    { url: 'https://psc.ap.gov.in/', label: 'psc_home' },
    { url: 'https://psc.ap.gov.in/HomePages/PreviousQuestionPapers', label: 'psc_prev_papers' },
    { url: 'https://psc.ap.gov.in/HomePages/Notifications', label: 'psc_notifications' },
    { url: 'https://psc.ap.gov.in/HomePages/Syllabus', label: 'psc_syllabus' },
    { url: 'https://portal-psc.ap.gov.in/HomePages/Notifications', label: 'portal_notifications' },
    { url: 'https://portal-psc.ap.gov.in/HomePages/PreviousQuestionPapers', label: 'portal_prev_papers' },
  ];

  const results = [];
  const discoveredSubpages = new Set();

  for (const t of targets) {
    const res = await collectAllLinksFromPage(page, t.url, t.label);
    results.push(res);
    fs.writeFileSync(path.join(OUT_DIR, `${t.label}.json`), JSON.stringify(res, null, 2));
    for (const l of res.allLinks) {
      if (
        !l.isPdf &&
        /^https:\/\/(portal-)?psc\.ap\.gov\.in/i.test(l.url) &&
        /(key|paper|syllabus|notification|question|mains|prelim|group|aee|ipo|endow|welfare|old)/i.test(l.url + ' ' + l.text)
      ) {
        discoveredSubpages.add(l.url);
      }
    }
  }

  let subIdx = 0;
  for (const subUrl of Array.from(discoveredSubpages).slice(0, 25)) {
    if (targets.some((t) => t.url === subUrl)) continue;
    subIdx += 1;
    const res = await collectAllLinksFromPage(page, subUrl, `sub_${subIdx}`);
    results.push(res);
    fs.writeFileSync(path.join(OUT_DIR, `sub_${subIdx}.json`), JSON.stringify(res, null, 2));
  }

  // Merge with local appsc_keys_links.json
  let localLinks = [];
  if (fs.existsSync(LOCAL_KEYS_JSON)) {
    localLinks = JSON.parse(fs.readFileSync(LOCAL_KEYS_JSON, 'utf8'));
  }

  const mergedMap = new Map();
  for (const item of localLinks) {
    mergedMap.set(item.url, { ...item, sources: ['local_appsc_keys_links'] });
  }
  for (const res of results) {
    for (const item of res.allLinks) {
      const existing = mergedMap.get(item.url);
      if (existing) {
        if (!existing.sources.includes(res.label)) existing.sources.push(res.label);
        if (!existing.rowText && item.rowText) existing.rowText = item.rowText;
      } else {
        mergedMap.set(item.url, { ...item, sources: [res.label] });
      }
    }
  }

  const merged = Array.from(mergedMap.values());
  fs.writeFileSync(path.join(OUT_DIR, 'merged_links.json'), JSON.stringify(merged, null, 2));
  console.log(`\n[Merge] Total unique URLs: ${merged.length}, PDFs: ${merged.filter((x) => x.isPdf).length}`);

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
