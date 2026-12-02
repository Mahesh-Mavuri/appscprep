import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = process.env.APP_URL || 'http://127.0.0.1:4173/';
const USER = process.env.VAULT_USERNAME || 'mahesh';
const PASS = process.env.VAULT_PASSWORD;

if (!PASS) {
  console.error('Set VAULT_PASSWORD env var for E2E test');
  process.exit(1);
}

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
    } catch {}
  }
  throw new Error('Browser launch failed');
}

async function runViewportChecks(browser, viewport, label) {
  const isMobile = viewport.width < 768;
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('form', { timeout: 15000 });

  // Verify PWA manifest & icon assets are served cleanly
  const pwaOk = await page.evaluate(async () => {
    const m = await fetch('./manifest.webmanifest');
    const ic = await fetch('./icon-192.png');
    const sw = await fetch('./sw.js');
    return m.ok && ic.ok && sw.ok;
  });
  if (!pwaOk) {
    throw new Error(`[${label}] PWA assets (manifest.webmanifest / icon-192.png / sw.js) failed to load`);
  }

  // 0. Minimal exposure before login (no leaked syllabus/question/username hints, no raw .enc jargon)
  const lockedBody = await page.textContent('body');
  if (/Soil Mechanics|Alternators|Circuit Breakers|Mahesh-Mavuri|vault@appsc|vault\.enc\.json|AES-256-GCM/i.test(lockedBody)) {
    throw new Error(`[${label}] Pre-login screen leaked protected content, hint, or crypto jargon!`);
  }

  // 1. Verify wrong passphrase is rejected
  await page.fill('input[type="text"]', USER);
  await page.fill('input[type="password"]', 'wrong-passphrase-test');
  await page.click('button[type="submit"]');
  await page.waitForFunction(
    () => /invalid|incorrect|failed|error/i.test(document.body.textContent || ''),
    { timeout: 5000 }
  );

  // 2. Verify right passphrase unlocks into Today & Mistake Revision Hub AND persists cleanly across page refresh!
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForSelector('text=APPSC Prep Vault', { timeout: 15000 });
  await page.waitForSelector('text=Today & Mistake Revision Hub', { timeout: 10000 });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=Today & Mistake Revision Hub', { timeout: 10000 });
  const todayTxt = await page.textContent('body');
  if (!/Basics First/i.test(todayTxt) || !/Revisit Loop/i.test(todayTxt)) {
    throw new Error(`[${label}] Today & Mistake Revision Hub missing after reload`);
  }

  if (!isMobile) {
    const navLayout = await page.evaluate(() => {
      const b = document.querySelector('.brand')?.getBoundingClientRect();
      const navEl = document.querySelector('.desktop-nav');
      const n = navEl?.getBoundingClientRect();
      const adminBtn = Array.from(navEl?.querySelectorAll('button') || []).find((btn) =>
        /Admin & Sync/i.test(btn.textContent || '')
      );
      const a = adminBtn?.getBoundingClientRect();
      if (!b || !n || !navEl) return null;
      return {
        brandRight: Math.round(b.right),
        navLeft: Math.round(n.left),
        overlaps: b.right > n.left + 2,
        hasAdminBtn: Boolean(adminBtn),
        adminVisible: Boolean(a && a.width > 0 && a.right <= n.right + 2 && a.right <= window.innerWidth),
        clippedNav: navEl.scrollWidth > navEl.clientWidth + 2,
      };
    });
    if (!navLayout || navLayout.overlaps || !navLayout.hasAdminBtn || !navLayout.adminVisible || navLayout.clippedNav) {
      throw new Error(`[${label}] Topbar/Admin nav issue: ${JSON.stringify(navLayout)}`);
    }
  }

  const navScope = isMobile ? '.mobile-nav' : '.desktop-nav';

  // Navigate to PYQ Practice tab
  await page.locator(`${navScope} button:visible:has-text("${isMobile ? 'PYQs' : 'PYQ Practice'}")`).first().click();
  await page.waitForTimeout(300);

  // 3. Check Question cards, Repeated PYQs, Mistakes & Unattempted pills
  await page.waitForFunction(
    () => /Group-I|AEE Electrical|EO Grade-III/i.test(document.body.textContent || ''),
    { timeout: 15000 }
  );
  const textAfterLogin = await page.textContent('body');
  if (!/Group-I|AEE Electrical|EO Grade-III/i.test(textAfterLogin)) {
    throw new Error(`[${label}] Expected exam names not rendered in PYQ Practice`);
  }
  const repBtn = page.locator('button:has-text("Repeated Only")').first();
  if (await repBtn.isVisible()) {
    await repBtn.click();
    await page.waitForTimeout(300);
    const repTxt = await page.textContent('body');
    if (!/Repeated/i.test(repTxt)) {
      throw new Error(`[${label}] Repeated Only filter did not render repeated badges`);
    }
    const repTooltip = await page.locator('.q-meta-row .badge[title*="Appeared in"]').first().getAttribute('title');
    if (!repTooltip || !/Appeared in [\s\S]*20\d{2}/i.test(repTooltip)) {
      throw new Error(`[${label}] Pill hover tooltip missing exam/year details: ${repTooltip}`);
    }
    await repBtn.click();
    await page.waitForTimeout(200);
  }

  // 3b. Verify Prelims/Mains stage segregation & strict cascading multi-select Subject filtering
  await page.locator('button:visible:has-text("Mains / Core Papers")').first().click();
  await page.waitForTimeout(250);
  await page.locator('.tabs-scroll button:visible:has-text("AEE Electrical")').first().click();
  await page.waitForTimeout(250);
  await page.locator('button:visible:has-text("Filters")').first().click();
  await page.waitForTimeout(250);
  const subjBtn = page.locator('button:visible:has-text("All Subjects")').first();
  await subjBtn.click();
  await page.waitForTimeout(200);
  const cascadeTxt = await page.textContent('body');
  if (/Hindu Philosophy/i.test(cascadeTxt)) {
    throw new Error(`[${label}] Cascading filter failed: AEE Electrical Mains showed Hindu Philosophy subject!`);
  }
  if (!/Sub-Topics \(/i.test(cascadeTxt)) {
    throw new Error(`[${label}] Sub-Topics filter dropdown not rendered inside Filters drawer`);
  }
  await page.locator('.tabs-scroll button:visible:has-text("All Exams")').first().click();
  await page.locator('button:visible:has-text("All Stages")').first().click();
  await page.waitForTimeout(200);

  // 3c. Verify Group-I Prelims Paper-I & Paper-II pills + Shuffle Papers + Guided Prev/Next Question Flow
  await page.locator('.tabs-scroll button:visible:has-text("Group-I")').first().click();
  await page.locator('button:visible:has-text("Prelims / Screening / Paper-I")').first().click();
  await page.waitForTimeout(250);
  const g1PrelimsTxt = await page.textContent('body');
  if (
    !/Prelims Paper-I: General Studies/i.test(g1PrelimsTxt) ||
    !/Prelims Paper-II: General Aptitude/i.test(g1PrelimsTxt)
  ) {
    throw new Error(`[${label}] Group-I Prelims should display BOTH Paper-I and Paper-II selector pills`);
  }
  await page.locator('button:visible:has-text("Prelims Paper-II:")').first().click();
  await page.waitForTimeout(200);
  await page.locator('button:visible:has-text("All Papers")').first().click();
  await page.waitForTimeout(200);
  await page.locator('button:visible:has-text("MCQs Only")').first().click();
  await page.locator('button:visible:has-text("Unattempted")').first().click();
  await page.locator('button:visible:has-text("Hide Answers / Self-Test")').first().click();
  await page.waitForTimeout(200);
  const firstStemBefore = await page.locator('.question-card .q-stem').first().textContent();
  await page.locator('.question-card .option-btn').first().click();
  await page.waitForTimeout(200);
  const firstStemAfter = await page.locator('.question-card .q-stem').first().textContent();
  const firstCardAfter = await page.locator('.question-card').first().textContent();
  if (firstStemBefore !== firstStemAfter || !/(Official Key:|Question Deleted in Official Final Key)/i.test(firstCardAfter || '')) {
    throw new Error(`[${label}] Answering under Unattempted+SelfTest hid the card or failed to reveal Key/Notice!`);
  }
  const fakeKeyOptCount = await page.locator('.option-btn:has-text("Final Key Answer:")').count();
  if (fakeKeyOptCount > 0) {
    throw new Error(`[${label}] 1-item Final Key Answer placeholder rendered as selectable option button!`);
  }
  await page.locator('button:visible:has-text("Self-Test Mode: ON")').first().click();
  await page.locator('button:visible:has-text("Unattempted")').first().click();
  await page.locator('button:visible:has-text("MCQs Only")').first().click();
  await page.waitForTimeout(200);
  await page.locator('button:visible:has-text("Shuffle Papers")').first().click();
  await page.waitForTimeout(200);
  await page.locator('button:visible:has-text("Start Q-by-Q Flow (Q1)")').first().click();
  await page.waitForSelector('.drawer-panel', { timeout: 5000 });
  const q1Txt = await page.textContent('.drawer-panel');
  if (!/Q 1 \//i.test(q1Txt)) {
    throw new Error(`[${label}] Guided flow drawer did not start at Q 1`);
  }
  await page.locator('.drawer-panel button:visible:has-text("Next")').last().click();
  await page.waitForTimeout(200);
  const q2Txt = await page.textContent('.drawer-panel');
  if (!/Q 2 \//i.test(q2Txt)) {
    throw new Error(`[${label}] Guided flow Next button did not advance to Q 2`);
  }
  await page.locator('.drawer-panel button:visible:has-text("Previous")').first().click();
  await page.waitForTimeout(200);
  // Test Personal Micro-Note inside Q-by-Q Flow drawer
  await page.fill('.drawer-panel input[type="text"]', 'Art 356 President Rule mnemonic');
  await page.locator('.drawer-panel button:visible:has-text("Save Note")').click();
  await page.waitForTimeout(200);
  await page.locator('.drawer-panel button[aria-label="Close details"]').click();
  await page.waitForTimeout(200);
  // Test 15Q Timed Mini-Mock with -1/3 scoring
  await page.locator('button:visible:has-text("15Q Timed Mock")').first().click();
  await page.waitForTimeout(250);
  await page.locator('.option-btn').first().click();
  await page.waitForTimeout(150);
  await page.locator('button:visible:has-text("Finish & Score Mock")').first().click();
  await page.waitForTimeout(250);
  const mockScoreTxt = await page.textContent('body');
  if (!/Net Score:/i.test(mockScoreTxt)) {
    throw new Error(`[${label}] Timed Mini-Mock scorecard not rendered`);
  }
  await page.locator('button:visible:has-text("Dismiss")').first().click();
  await page.waitForTimeout(150);
  const resetMisBtn = page.locator('button:visible:has-text("Reset Mistakes")').first();
  if (await resetMisBtn.isVisible()) {
    page.once('dialog', (d) => d.accept());
    await resetMisBtn.click();
    await page.waitForTimeout(200);
    const afterResetTxt = await page.textContent('body');
    if (!/Mistakes \(0\)/i.test(afterResetTxt)) {
      throw new Error(`[${label}] Reset Mistakes button did not clear wrong attempts to 0`);
    }
  }
  await page.locator('.tabs-scroll button:visible:has-text("All Exams")').first().click();
  await page.locator('button:visible:has-text("All Stages")').first().click();
  await page.waitForTimeout(200);

  // Verify saved micro-note & mock history appear in Today & Mistake Revision Hub
  await page.locator(`${navScope} button:visible:has-text("${isMobile ? 'Revise' : 'Today & Revise'}")`).first().click();
  await page.waitForTimeout(300);
  const reviseAfterTxt = await page.textContent('body');
  if (!/My Micro-Notes \(1\)/i.test(reviseAfterTxt) || !/Recent Timed Mini-Mocks/i.test(reviseAfterTxt)) {
    throw new Error(`[${label}] Today & Revise hub missing saved Micro-Note count or Mock History`);
  }
  await page.locator('button:visible:has-text("Spaced Recall")').first().click();
  await page.waitForTimeout(150);
  await page.locator('button:visible:has-text("Mindmaps & Playbook")').first().click();
  await page.waitForTimeout(200);
  const mmTxt = await page.textContent('body');
  if (!/Polity Diff Matrix/i.test(mmTxt) || !/OMR Eliminator/i.test(mmTxt)) {
    throw new Error(`[${label}] Today & Revise Mindmaps & Playbook tab did not render mindmaps`);
  }
  await page.locator('button:visible:has-text("Jan 24 Plan")').first().click();
  await page.waitForTimeout(200);
  const planTxt = await page.textContent('body');
  if (!/Front-Loaded Sprint/i.test(planTxt) || !/How to Live With This Plan Daily/i.test(planTxt)) {
    throw new Error(`[${label}] Today & Revise Jan 24 Plan tab did not render front-loaded plan & daily routine`);
  }
  await page.locator('button:visible:has-text("Exam Order")').first().click();
  await page.waitForTimeout(200);
  const orderTxt = await page.textContent('body');
  if (!/Priority #1/i.test(orderTxt) || !/24 Jan 2027/i.test(orderTxt)) {
    throw new Error(`[${label}] Today & Revise Exam Order tab did not render ordered schedule`);
  }
  await page.locator('button:visible:has-text("Quick App Tour")').first().click();
  await page.waitForTimeout(200);
  const tourTxt = await page.textContent('body');
  if (!/Homework_Plan\.md/i.test(tourTxt) || !/Quick App Tour/i.test(tourTxt)) {
    throw new Error(`[${label}] Quick App Tour modal did not render`);
  }
  await page.locator('button[aria-label="Close app tour"]').click();
  await page.waitForTimeout(150);

  // 4. Test Basics & Prerequisites view
  await page.locator(`${navScope} button:visible:has-text("Basics")`).first().click();
  await page.waitForTimeout(300);
  const basicsTxt = await page.textContent('body');
  if (
    !/Prerequisites/i.test(basicsTxt) ||
    !/Mark Baseline Ready/i.test(basicsTxt) ||
    !/Where to Study These Basics/i.test(basicsTxt)
  ) {
    throw new Error(`[${label}] Basics & Prerequisites view or Where to Study resources not rendered`);
  }

  // 4a. Test Study Paths view (Subject Book Study Plans + Single-Activity Homework Download)
  await page.locator(`${navScope} button:visible:has-text("${isMobile ? 'Paths' : 'Study Paths'}")`).first().click();
  await page.waitForTimeout(400);
  const pathsTxt = await page.textContent('body');
  if (
    !/Learning Path|Cross-Exam Overlap|Roadmap/i.test(pathsTxt) ||
    !/Single-Activity Homework/i.test(pathsTxt) ||
    !/Subject Book Study Plan/i.test(pathsTxt) ||
    !/Uncovered Paperbacks/i.test(pathsTxt)
  ) {
    throw new Error(`[${label}] Study Paths view missing Subject Book Study Plan or Homework Pack`);
  }
  const [hwDownload] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }),
    page.locator('button:visible:has-text("Homework (.md)")').first().click(),
  ]);
  if (!/Homework_Plan\.md$/i.test(hwDownload.suggestedFilename())) {
    throw new Error(`[${label}] Unexpected Homework download filename: ${hwDownload.suggestedFilename()}`);
  }

  // 4b. Test Unified Syllabus & Books Hub (References -> Syllabus Clauses -> Sources)
  await page.locator(`${navScope} button:visible:has-text("${isMobile ? 'Syllabus' : 'Syllabus & Books'}")`).first().click();
  await page.waitForTimeout(400);
  const refsTxt = await page.textContent('body');
  if (!/Level 1/i.test(refsTxt) || !/Level 2/i.test(refsTxt) || !/Stage Segregation/i.test(refsTxt) || !/Mark Topic Prepared/i.test(refsTxt)) {
    throw new Error(`[${label}] Syllabus Hub References 3-tier hierarchy or topic tracker not rendered`);
  }
  await page.locator('button:visible:has-text("Mark Topic Prepared")').first().click();
  await page.waitForTimeout(250);
  const refsAfterToggle = await page.textContent('body');
  if (!/Prepared ✓/i.test(refsAfterToggle)) {
    throw new Error(`[${label}] References Topic Prepared toggle did not update`);
  }
  await page.locator('button:visible:has-text("Prepared ✓")').first().click();
  await page.waitForTimeout(200);

  // 5. Switch to Syllabus Clauses sub-view (verify AEE Electrical without Civil leakage)
  await page.locator('button:visible:has-text("Syllabus Clauses")').first().click();
  await page.waitForTimeout(400);
  await page.locator('button:visible:has-text("AEE Electrical")').first().click();
  await page.waitForTimeout(300);
  const aeeSyl = await page.textContent('body');
  if (!/Alternators|Circuit Breakers|Electric Circuits/i.test(aeeSyl)) {
    throw new Error(`[${label}] AEE Electrical detailed syllabus not visible`);
  }
  if (/Soil Mechanics and Foundation/i.test(aeeSyl)) {
    throw new Error(`[${label}] AEE view should NOT contain Civil Engineering Soil Mechanics!`);
  }

  // 6. Switch to Sources & Drive Books sub-view
  await page.locator('button:visible:has-text("Sources & Drive Books")').first().click();
  await page.waitForTimeout(400);
  const srcText = await page.textContent('body');
  if (!/NPTEL|NCERT|India Code|Endowments/i.test(srcText) || !/High-Yield Chapters/i.test(srcText)) {
    throw new Error(`[${label}] Authoritative sources or chapter/concept consolidation missing`);
  }

  // 7. Test Progress & Weightage Tracker view
  await page.locator(`${navScope} button:visible:has-text("Progress")`).first().click();
  await page.waitForTimeout(400);
  const prepTxt = await page.textContent('body');
  if (!/Preparedness|Prelims|Mains|Topic/i.test(prepTxt)) {
    throw new Error(`[${label}] Preparedness tracker view not rendered`);
  }

  // 8. Test Admin Editor & Personal Sync panels (GitHub + Google Sheets + Drive + Multi-User Vault)
  await page.locator(`${navScope} button:visible:has-text("${isMobile ? 'Admin' : 'Admin & Sync'}")`).first().click();
  await page.waitForTimeout(300);
  await page.locator('button:visible:has-text("GitHub Repo Sync")').first().click();
  await page.waitForTimeout(400);
  const adminTxt = await page.textContent('body');
  if (!/GitHub/i.test(adminTxt) || !/Google Sheets/i.test(adminTxt) || !/Google Drive Reference Folder/i.test(adminTxt) || !/Drive-Only Mode/i.test(adminTxt) || !/VAULT_USERS_JSON/i.test(adminTxt)) {
    throw new Error(`[${label}] Admin GitHub, Google Sheets, Google Drive-Only, or Multi-User Vault panel not visible`);
  }

  if (pageErrors.length > 0) {
    throw new Error(`[${label}] Uncaught page errors: ${pageErrors.join('; ')}`);
  }
  if (consoleErrors.length > 0) {
    throw new Error(`[${label}] Console errors: ${consoleErrors.join('; ')}`);
  }

  console.log(`[PASS] ${label} viewport (${viewport.width}x${viewport.height}) — zero-leak lock, unlock, repeated PYQs, learning paths, syllabus, sources, preparedness, admin & sync all verified!`);
  await ctx.close();
}

async function main() {
  const browser = await launchBrowser();
  try {
    await runViewportChecks(browser, { width: 1280, height: 800 }, 'Desktop');
    await runViewportChecks(browser, { width: 390, height: 844 }, 'Mobile');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
