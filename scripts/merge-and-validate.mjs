import fs from 'node:fs';
import path from 'node:path';

const CHUNKS_DIR = path.resolve('data/chunks');
const OUT_QUESTIONS = path.resolve('data/questions.json');
const OUT_META = path.resolve('data/meta.json');
const SYLLABUS_FILE = path.resolve('data/syllabus.json');
const VALID_EXAMS = new Set(['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3']);

const URL_REPLACEMENTS = new Map([
  ['https://endowments.ap.gov.in/', 'https://aptemples.ap.gov.in/'],
  ['https://scert.ap.gov.in/', 'https://cse.ap.gov.in/loadacademictextbookpublicview'],
  ['https://epathshala.nic.in/', 'https://diksha.gov.in/'],
  ['https://tribal.nic.in/', 'https://socialjustice.gov.in/'],
  ['https://pib.gov.in/', 'https://pib.gov.in/AllRelease.aspx'],
  ['https://www.isro.gov.in/', 'https://www.isro.gov.in/Launchers.html'],
  ['https://www.rbi.org.in/', 'https://www.rbi.org.in/Scripts/MonetaryPolicyReports.aspx'],
  ['https://ndma.gov.in/', 'https://ndma.gov.in/sites/default/files/PDF/ndmp-2019.pdf'],
  ['https://www.indiacode.nic.in/', 'https://www.legislative.gov.in/constitution-of-india'],
  ['https://legislative.gov.in/constitution-of-india/', 'https://www.legislative.gov.in/constitution-of-india'],
  ['https://ncert.nic.in/textbook.php', 'https://diksha.gov.in/'],
  ['https://ncert.nic.in/textbook.php?lehs1=0-4', 'https://diksha.gov.in/'],
]);

const STOPWORDS = new Set([
  'unit', 'paper', 'india', 'indian', 'andhra', 'pradesh', 'with', 'from', 'their', 'about',
  'basic', 'general', 'studies', 'concepts', 'introduction', 'major', 'issues', 'system',
  'systems', 'history', 'culture', 'polity', 'economy', 'science', 'technology', 'society',
  'welfare', 'development', 'state', 'national', 'government', 'public', 'policy', 'social',
  'economic', 'various', 'important', 'features', 'overview', 'principles', 'special', 'focus',
]);

function extractUnitTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

function normalizeSubjectBucket(sub = '') {
  const s = sub.toLowerCase();
  if (s.includes('electrical') || s.includes('machine') || s.includes('power') || s.includes('circuit') || s.includes('control') || s.includes('measurement') || s.includes('switchgear') || s.includes('utilization') || s.includes('electronics')) return 'electrical';
  if (s.includes('hindu') || s.includes('endowment') || s.includes('agama') || s.includes('vedic')) return 'endowments';
  if (s.includes('welfare') || s.includes('society')) return 'welfare_society';
  if (s.includes('polity') || s.includes('constitution') || s.includes('governance') || s.includes('ethics') || s.includes('law') || s.includes('foreign')) return 'polity';
  if (s.includes('history') || s.includes('satavahana') || s.includes('andhra')) return 'history';
  if (s.includes('econom') || s.includes('plan') || s.includes('budget') || s.includes('finance')) return 'economy';
  if (s.includes('geograph')) return 'geography';
  if (s.includes('science') || s.includes('environment') || s.includes('disaster') || s.includes('physics') || s.includes('chem')) return 'science';
  if (s.includes('mental') || s.includes('aptitude') || s.includes('data') || s.includes('math')) return 'aptitude';
  if (s.includes('current')) return 'current_affairs';
  if (s.includes('management') || s.includes('computer') || s.includes('ipo')) return 'ipo_tech';
  return 'general';
}

function buildSyllabusMatchers() {
  if (!fs.existsSync(SYLLABUS_FILE)) return [];
  const syl = JSON.parse(fs.readFileSync(SYLLABUS_FILE, 'utf8'));
  const entries = [];
  for (const cu of syl.commonGsmaUnits || []) {
    const id = cu.code || cu.id;
    const text = [cu.title, cu.subject, ...(cu.detailedPoints || [])].join(' ');
    entries.push({
      unitId: id,
      examId: 'common_gsma',
      appliesToExams: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
      bucket: normalizeSubjectBucket(cu.subject || cu.title),
      tokens: new Set(extractUnitTokens(text)),
    });
  }
  for (const ex of syl.exams || []) {
    for (const p of ex.papers || []) {
      if (p.usesCommonGsma) continue;
      for (const u of p.units || []) {
        const id = u.code || u.id;
        const text = [u.title, u.subject, ...(u.detailedPoints || [])].join(' ');
        entries.push({
          unitId: id,
          examId: ex.id,
          appliesToExams: [ex.id],
          bucket: normalizeSubjectBucket(u.subject || u.title),
          tokens: new Set(extractUnitTokens(text)),
        });
      }
    }
  }
  return entries;
}

/**
 * Strictly recomputes cross-exam overlaps (`examCrossRefs`) and `relatedUnitIds` from
 * `data/syllabus.json` without keeping false legacy cross-exam broadcasts.
 */
function annotateCrossSyllabusCoverage(questions) {
  const unitEntries = buildSyllabusMatchers();
  if (unitEntries.length === 0) return;

  const isTrulyCommonGsmaStage = (stage = '', unitId = '') => {
    if (String(unitId || '').startsWith('GSMA-')) return true;
    const s = String(stage || '').toLowerCase();
    if (/paper[-\s]?(ii|iii|iv|v)\b/.test(s) || /\bmains\b/.test(s) || /\bpart[-\s]?b\b/.test(s)) {
      return false;
    }
    return /\b(prelims|screening|part[-\s]?a|common\s+10)\b/.test(s) || /\bpaper[-\s]?i\b/.test(s);
  };

  for (const q of questions) {
    if (q.sourceUrl && URL_REPLACEMENTS.has(q.sourceUrl)) {
      q.sourceUrl = URL_REPLACEMENTS.get(q.sourceUrl);
    }

    const uid = String(q.syllabusUnitId || '');
    const isExamExclusiveUnit =
      uid.startsWith('aee-') ||
      uid.startsWith('eo-') ||
      uid.startsWith('ipo-') ||
      /parva|agama|vaikhanasa|pancharatra|endowment|act 30\/1987|transformers|alternator|circuit breaker|synchronous motor/i.test(
        `${q.questionText || ''} ${q.topic || ''} ${q.paper || ''}`
      );

    // Wipe stale cross-refs so non-overlapping Paper-II/III items (like EO Mahabharata Parvas or AEE Machines) never leak onto wrong exams
    const relSet = new Set();
    const crossSet = new Set();

    const qBucket = normalizeSubjectBucket(`${q.subject || ''} ${q.topic || ''} ${q.syllabusUnitTitle || ''}`);
    const qTokens = new Set(extractUnitTokens(`${q.questionText || ''} ${q.topic || ''} ${q.syllabusUnitTitle || ''}`));

    const matches = [];
    if (!isExamExclusiveUnit) {
      for (const ue of unitEntries) {
        if (ue.unitId === uid) continue;
        if (ue.unitId.startsWith('aee-') || ue.unitId.startsWith('eo-') || ue.unitId.startsWith('ipo-')) {
          continue;
        }
        if (
          ue.bucket !== qBucket &&
          !(ue.bucket === 'history' && qBucket === 'welfare_society') &&
          !(ue.bucket === 'polity' && qBucket === 'welfare_society')
        ) {
          continue;
        }
        let overlap = 0;
        for (const t of ue.tokens) {
          if (qTokens.has(t)) overlap++;
        }
        if (overlap >= 3) {
          matches.push({ unitId: ue.unitId, appliesToExams: ue.appliesToExams, overlap });
        }
      }
    }

    matches.sort((a, b) => b.overlap - a.overlap);
    for (const m of matches.slice(0, 4)) {
      relSet.add(m.unitId);
      for (const exId of m.appliesToExams) {
        if (exId !== q.examId) crossSet.add(exId);
      }
    }

    if (isTrulyCommonGsmaStage(q.stage, uid) && !isExamExclusiveUnit) {
      for (const exId of ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3']) {
        if (exId !== q.examId) crossSet.add(exId);
      }
    }

    // Group-I & Group-II share AP History / Economy / Constitution with ASWO Paper-II/III (NOT AEE/IPO/EO)
    if (q.examId === 'aswo_bc_welfare' && (uid.startsWith('welf-p2-') || uid.startsWith('welf-p3-'))) {
      crossSet.add('group1');
      crossSet.add('group2');
    } else if (q.examId === 'group2' && (uid.startsWith('g2-m1-') || uid.startsWith('g2-m2-') || uid.startsWith('g2-p-'))) {
      crossSet.add('group1');
      if (qBucket === 'history' || qBucket === 'polity' || qBucket === 'welfare_society') {
        crossSet.add('aswo_bc_welfare');
      }
    }

    if (relSet.size > 0) q.relatedUnitIds = Array.from(relSet);
    else delete q.relatedUnitIds;

    if (crossSet.size > 0) {
      q.examCrossRefs = Array.from(crossSet);
    } else {
      q.examCrossRefs = [];
      if (isExamExclusiveUnit) {
        q.overlapNote = `Exam-specific syllabus (${EXAM_SHORT[q.examId] || q.examId} ${q.stage || ''}).`;
      }
    }
  }
}

const EXAM_SHORT = {
  group1: 'Group-I',
  group2: 'Group-II',
  aee_electrical: 'AEE Electrical',
  ipo: 'IPO',
  aswo_bc_welfare: 'Welfare Officers',
  eo_grade3: 'EO Grade-III',
};

function normalizeStem(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\[diagram-dependent[^\]]*\]/gi, '')
    .replace(/\b(which of the following|is|are|the|in|of|to|for|and|a|an|that|from|with|by|on|as|was|were|be)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(norm) {
  return norm.split(' ').filter((w) => w.length >= 3);
}

function jaccard(aSet, bSet) {
  if (!aSet.size || !bSet.size) return 0;
  let inter = 0;
  for (const w of aSet) {
    if (bSet.has(w)) inter++;
  }
  return inter / (aSet.size + bSet.size - inter);
}

/**
 * Finds questions repeated across different exams, years, or papers using normalized stem
 * grouping + token-overlap buckets so identical/near-identical PYQs get tagged with
 * repeatedCount, repeatedAppearances, expanded examCrossRefs, and 'high' weightage.
 */
function annotateRepeatedQuestions(questions) {
  const n = questions.length;
  const norms = questions.map((q) => normalizeStem(q.questionText));
  const tokenSets = norms.map((s) => new Set(tokenize(s)));

  // Build inverted index on informative tokens (>= 5 chars) to find near-duplicates in O(n)
  const inverted = new Map();
  for (let i = 0; i < n; i++) {
    if (norms[i].length < 24) continue;
    for (const w of tokenSets[i]) {
      if (w.length < 5) continue;
      if (!inverted.has(w)) inverted.set(w, []);
      inverted.get(w).push(i);
    }
  }

  // Union-Find for repeated clusters
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  // Exact normalized stem match first
  const exactMap = new Map();
  for (let i = 0; i < n; i++) {
    const key = norms[i];
    if (key.length < 20) continue;
    if (exactMap.has(key)) {
      union(exactMap.get(key), i);
    } else {
      exactMap.set(key, i);
    }
  }

  // Near-identical high-similarity match (>= 0.84 Jaccard with >= 5 shared tokens)
  for (let i = 0; i < n; i++) {
    if (tokenSets[i].size < 5) continue;
    const candCounts = new Map();
    for (const w of tokenSets[i]) {
      if (w.length < 5) continue;
      const list = inverted.get(w);
      if (!list || list.length > 80) continue;
      for (const j of list) {
        if (j <= i) continue;
        candCounts.set(j, (candCounts.get(j) || 0) + 1);
      }
    }
    for (const [j, shared] of candCounts.entries()) {
      if (shared < 4) continue;
      const sim = jaccard(tokenSets[i], tokenSets[j]);
      if (sim >= 0.84) {
        union(i, j);
      }
    }
  }

  // Collect clusters with >= 2 distinct appearances (different id / examId / year / paper)
  const clusters = new Map();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    if (!clusters.has(root)) clusters.set(root, []);
    clusters.get(root).push(i);
  }

  let repeatedGroups = 0;
  let repeatedItems = 0;

  for (const idxs of clusters.values()) {
    if (idxs.length < 2) {
      const q = questions[idxs[0]];
      delete q.repeatedCount;
      delete q.repeatedAppearances;
      continue;
    }

    // Build deduplicated appearances sorted by year descending
    const seenOcc = new Set();
    const appearances = [];
    for (const i of idxs) {
      const q = questions[i];
      const occKey = `${q.examId}|${q.year}|${q.paper || q.stage}`;
      if (!seenOcc.has(occKey)) {
        seenOcc.add(occKey);
        appearances.push({
          examId: q.examId,
          shortName: EXAM_SHORT[q.examId] || q.examId,
          year: q.year,
          stage: q.stage,
          paper: q.paper || '',
          label: `${EXAM_SHORT[q.examId] || q.examId} (${q.year})`,
        });
      }
    }

    if (appearances.length < 2) {
      for (const i of idxs) {
        delete questions[i].repeatedCount;
        delete questions[i].repeatedAppearances;
      }
      continue;
    }

    appearances.sort((a, b) => (b.year || 0) - (a.year || 0) || a.shortName.localeCompare(b.shortName));
    const distinctExamIds = Array.from(new Set(appearances.map((a) => a.examId)));

    repeatedGroups++;
    repeatedItems += idxs.length;

    for (const i of idxs) {
      const q = questions[i];
      q.repeatedCount = appearances.length;
      q.repeatedAppearances = appearances;
      q.weightage = 'high';
      const existingRefs = Array.isArray(q.examCrossRefs) ? q.examCrossRefs : [];
      q.examCrossRefs = Array.from(new Set([...existingRefs, ...distinctExamIds.filter((id) => id !== q.examId)]));
      const appLabels = appearances.map((a) => a.label).join(', ');
      if (!q.overlapNote || !q.overlapNote.includes('Repeated')) {
        q.overlapNote = `Repeated across ${appearances.length} APPSC papers: ${appLabels}.${q.overlapNote ? ' ' + q.overlapNote : ''}`;
      }
    }
  }

  console.log(`[merge] Detected ${repeatedGroups} repeated question clusters spanning ${repeatedItems} PYQ records.`);
}

function main() {
  const rebuildFromChunks = process.argv.includes('--from-chunks');
  const all = [];
  const seenIds = new Set();

  if ((rebuildFromChunks || !fs.existsSync(OUT_QUESTIONS)) && fs.existsSync(CHUNKS_DIR)) {
    const files = fs.readdirSync(CHUNKS_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const f of files) {
      const items = JSON.parse(fs.readFileSync(path.join(CHUNKS_DIR, f), 'utf8'));
      if (!Array.isArray(items)) continue;
      for (const q of items) {
        if (!q.id || seenIds.has(q.id)) continue;
        if (!VALID_EXAMS.has(q.examId)) {
          console.warn(`[warn] Invalid examId ${q.examId} in ${f}:${q.id}`);
          continue;
        }
        seenIds.add(q.id);
        all.push(q);
      }
    }
  } else if (fs.existsSync(OUT_QUESTIONS)) {
    const existing = JSON.parse(fs.readFileSync(OUT_QUESTIONS, 'utf8'));
    for (const q of existing) {
      if (q.id && !seenIds.has(q.id) && VALID_EXAMS.has(q.examId)) {
        seenIds.add(q.id);
        all.push(q);
      }
    }
  }

  annotateRepeatedQuestions(all);
  annotateCrossSyllabusCoverage(all);

  all.sort((a, b) => (b.year || 0) - (a.year || 0) || a.examId.localeCompare(b.examId) || (a.questionNumber || 0) - (b.questionNumber || 0));

  const byExam = {};
  const byYear = {};
  const bySubject = {};
  const byUnit = {};
  let repeatedCount = 0;
  for (const q of all) {
    byExam[q.examId] = (byExam[q.examId] || 0) + 1;
    byYear[q.year] = (byYear[q.year] || 0) + 1;
    bySubject[q.subject] = (bySubject[q.subject] || 0) + 1;
    if (q.syllabusUnitId) byUnit[q.syllabusUnitId] = (byUnit[q.syllabusUnitId] || 0) + 1;
    if ((q.repeatedCount || 0) >= 2) repeatedCount++;
  }

  const meta = {
    updatedAt: new Date().toISOString(),
    totalQuestions: all.length,
    repeatedQuestions: repeatedCount,
    yearRange: all.length ? [Math.min(...all.map((q) => q.year)), Math.max(...all.map((q) => q.year))] : [2011, 2026],
    countsByExam: byExam,
    countsByYear: byYear,
    countsBySubject: bySubject,
    countsByUnit: byUnit,
  };

  fs.mkdirSync(path.dirname(OUT_QUESTIONS), { recursive: true });
  fs.writeFileSync(OUT_QUESTIONS, JSON.stringify(all, null, 2));
  fs.writeFileSync(OUT_META, JSON.stringify(meta, null, 2));
  console.log(`[merge] Validated ${all.length} questions (${repeatedCount} repeated across papers/exams) -> data/questions.json`, meta.countsByExam);
}

main();
