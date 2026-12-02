/**
 * Canonical exam metadata, status labels, syllabus unit resolvers, and progress storage helpers.
 */

export const EXAMS = [
  { id: 'group1', shortName: 'Group-I', name: 'APPSC Group-I Services' },
  { id: 'group2', shortName: 'Group-II', name: 'APPSC Group-II Services' },
  {
    id: 'aee_electrical',
    shortName: 'AEE Electrical',
    name: 'AEE (Electrical) in A.P. R&B Dept',
  },
  {
    id: 'ipo',
    shortName: 'IPO',
    name: 'Industrial Promotion Officers (IPO)',
  },
  {
    id: 'aswo_bc_welfare',
    shortName: 'Welfare Officers',
    name: 'ASWO / ATWO / BC Welfare Officer',
  },
  {
    id: 'eo_grade3',
    shortName: 'EO Grade-III',
    name: 'Executive Officer Grade-III (Endowments)',
  },
];

export const EXAM_MAP = Object.fromEntries(EXAMS.map((e) => [e.id, e]));

export const KEY_STATUS_META = {
  verified_final_key: {
    label: 'Verified Final Key',
    shortLabel: 'Final Key',
    tone: 'success',
  },
  verified_web_corroborated: {
    label: 'Web Corroborated',
    shortLabel: 'Corroborated',
    tone: 'info',
  },
  deleted_by_appsc: {
    label: 'Deleted by APPSC',
    shortLabel: 'Deleted',
    tone: 'warning',
  },
  descriptive_mains: {
    label: 'Descriptive Mains',
    shortLabel: 'Descriptive',
    tone: 'neutral',
  },
};

export const WEIGHTAGE_META = {
  high: { label: 'High Weightage', shortLabel: 'High Yield', tone: 'high' },
  medium: { label: 'Medium Weightage', shortLabel: 'Medium', tone: 'medium' },
  standard: { label: 'Standard', shortLabel: 'Standard', tone: 'standard' },
};

export function getExamShortName(examId) {
  return EXAM_MAP[examId]?.shortName || examId || 'Unknown';
}

export function getUnitId(unit) {
  return unit?.id || unit?.code || '';
}

/**
 * Resolves all units for a paper, expanding `usesCommonGsma` papers via `syllabus.commonGsmaUnits`.
 */
export function getPaperUnits(paper, commonGsmaUnits = []) {
  if (!paper) return [];
  if (paper.usesCommonGsma && (!paper.units || paper.units.length === 0)) {
    return commonGsmaUnits.map((u) => ({
      ...u,
      id: u.code || u.id,
      isCommonGsma: true,
    }));
  }
  return paper.units || [];
}

/**
 * Builds a flat index of all syllabus units keyed by unitId, plus per-exam unit lists.
 */
export function buildSyllabusIndex(syllabus) {
  const unitById = new Map();
  const unitsByExam = new Map();
  const commonUnits = syllabus?.commonGsmaUnits || [];

  for (const cu of commonUnits) {
    const uid = getUnitId(cu);
    if (uid) {
      unitById.set(uid, {
        ...cu,
        id: uid,
        examId: 'common_gsma',
        examShortName: 'Common GSMA',
        paperName: 'Common 10-Unit General Studies & Mental Ability',
        stage: 'Common Paper-I',
      });
    }
  }

  for (const exam of syllabus?.exams || []) {
    const list = [];
    for (const paper of exam.papers || []) {
      const resolvedUnits = getPaperUnits(paper, commonUnits);
      for (const unit of resolvedUnits) {
        const uid = getUnitId(unit);
        const enriched = {
          ...unit,
          id: uid,
          examId: exam.id,
          examShortName: exam.shortName || getExamShortName(exam.id),
          paperId: paper.id,
          paperName: paper.name,
          stage: paper.stage,
        };
        list.push(enriched);
        // Prefer exam-specific unit entries if not already set; keep commonGsma indexed by code
        if (uid && (!unitById.has(uid) || !unit.isCommonGsma)) {
          unitById.set(uid, enriched);
        }
      }
    }
    unitsByExam.set(exam.id, list);
  }

  return { unitById, unitsByExam };
}

/**
 * Classifies an exam paper or question stage consistently into
 * 'prelims' (Prelims / Screening / Paper-I GSMA / Part-A) vs 'mains' (Mains / Paper-II & III / Part-B).
 */
export function getStageBucket(stageStr = '', paperStr = '') {
  const s = `${stageStr || ''} ${paperStr || ''}`.toLowerCase();
  if (s.includes('prelim')) return 'prelims';
  if (s.includes('screen') && !s.includes('part-b')) return 'prelims';
  if ((s.includes('paper-i') || s.includes('paper i')) && !s.includes('paper-ii') && !s.includes('paper-iii') && !s.includes('mains')) {
    return 'prelims';
  }
  if (s.includes('part-a') || s.includes('common 10')) return 'prelims';
  return 'mains';
}

/**
 * Normalizes a question's `paper` (falling back to `stage`) into a clean canonical paper label
 * so Group-I Prelims Paper-I and Paper-II remain distinct instead of collapsing to "Prelims".
 */
export function getCanonicalPaperLabel(q) {
  const rawPaper = (q?.paper || '').trim();
  const rawStage = (q?.stage || '').trim();
  if (!rawPaper) return rawStage;
  if (/^prelims\s*paper[- ]?i\b/i.test(rawPaper)) {
    return 'Prelims Paper-I: General Studies';
  }
  if (/^prelims\s*paper[- ]?ii\b/i.test(rawPaper)) {
    return 'Prelims Paper-II: General Aptitude, S&T & CA';
  }
  return rawPaper;
}

/**
 * Matches a question against an explicit unitId (or array of unitIds), optionally including
 * overlapping syllabus units in `relatedUnitIds`.
 */
export function matchesUnit(question, unitIdOrList, includeOverlap = true) {
  const list = Array.isArray(unitIdOrList)
    ? unitIdOrList
    : !unitIdOrList || unitIdOrList === 'all'
    ? []
    : [unitIdOrList];
  if (list.length === 0) return true;
  if (list.includes(question.syllabusUnitId)) return true;
  if (includeOverlap && Array.isArray(question.relatedUnitIds)) {
    return question.relatedUnitIds.some((rid) => list.includes(rid));
  }
  return false;
}

/**
 * Returns all syllabus unit IDs covered by a question (primary + cross-syllabus related).
 */
export function getQuestionUnitIds(question, includeOverlap = true) {
  const set = new Set();
  if (question?.syllabusUnitId) set.add(question.syllabusUnitId);
  if (includeOverlap && Array.isArray(question?.relatedUnitIds)) {
    for (const rid of question.relatedUnitIds) {
      if (rid) set.add(rid);
    }
  }
  return Array.from(set);
}

/**
 * Matches a source item against explicit Drive mapping or synced Google Drive reference files.
 */
export function findDriveFileForSource(src, driveOrFiles = {}) {
  const driveFiles = Array.isArray(driveOrFiles) ? driveOrFiles : (driveOrFiles?.files || []);
  const explicitMap = !Array.isArray(driveOrFiles) ? (driveOrFiles?.sourceMappings || {}) : {};
  if (src?.id && explicitMap[src.id]) {
    return { name: src.title || src.id, url: explicitMap[src.id], explicit: true };
  }
  if (!src || !Array.isArray(driveFiles) || driveFiles.length === 0) return null;
  const hay = [src.title, src.subject, src.localRef, src.id, ...(src.chapters || [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const f of driveFiles) {
    const cleanName = `${f.folderPath || ''} ${f.name || ''}`
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/i, '');
    const words = cleanName.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
    let score = 0;
    for (const w of words) {
      if (hay.includes(w)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return bestScore >= 1 ? best : null;
}

/**
 * Resolves display URLs for any Source or PYQ Citation, honoring `driveOnlyMode`
 * so post-mapping every reference link points exclusively to the user's Google Drive.
 */
export function resolveReferenceUrls(src, driveConfig = {}, fallbackExternalUrl = '') {
  const dFile = findDriveFileForSource(src, driveConfig);
  const driveUrl = dFile?.url || driveConfig?.folderUrl || '';
  const hasDrive = Boolean(driveUrl);
  const driveOnly = Boolean(driveConfig?.driveOnlyMode && hasDrive);
  const extPrimary = src?.url || fallbackExternalUrl || '';
  const extComp = src?.officialComplementUrl || '';

  if (driveOnly) {
    return {
      driveOnly: true,
      primaryUrl: driveUrl,
      primaryLabel: dFile ? `My Drive: ${dFile.name}` : 'Open My Drive Folder',
      isDrivePrimary: true,
      complementUrl: '',
      driveFallbackUrl: '',
      matchedDriveFile: dFile,
    };
  }

  return {
    driveOnly: false,
    primaryUrl: extPrimary,
    primaryLabel: 'Official Portal',
    isDrivePrimary: false,
    complementUrl: extComp,
    driveFallbackUrl: driveUrl,
    matchedDriveFile: dFile,
  };
}

/**
 * Matches authoritative sources from `sources.json` for a syllabus unit & exam.
 */
export function matchSourcesForUnit(unit, examId, sources = []) {
  const sub = (unit?.subject || '').toLowerCase();
  const title = (unit?.title || '').toLowerCase();
  return (sources || []).filter((src) => {
    const examMatch =
      !examId ||
      examId === 'common_gsma' ||
      (Array.isArray(src.exams) && src.exams.includes(examId));
    const srcSub = (src.subject || '').toLowerCase();
    const subMatch =
      srcSub === sub ||
      (sub.includes('history') && srcSub.includes('history')) ||
      (sub.includes('society') && (srcSub.includes('society') || srcSub.includes('welfare'))) ||
      (sub.includes('welfare') && srcSub.includes('welfare')) ||
      (sub.includes('constitution') && srcSub.includes('polity')) ||
      (sub.includes('governance') && srcSub.includes('polity')) ||
      (sub.includes('ethics') && (srcSub.includes('polity') || srcSub.includes('endowment'))) ||
      (sub.includes('science') && (srcSub.includes('science') || srcSub.includes('isro'))) ||
      (sub.includes('environment') && (srcSub.includes('science') || srcSub.includes('geography'))) ||
      (sub.includes('disaster') && (srcSub.includes('science') || srcSub.includes('isro') || srcSub.includes('geography'))) ||
      (sub.includes('data') && (srcSub.includes('mental') || srcSub.includes('economy'))) ||
      (sub.includes('management') && srcSub.includes('ipo')) ||
      (sub.includes('engineering') && (srcSub.includes('electrical') || srcSub.includes('ipo'))) ||
      (sub.includes('electrical') && srcSub.includes('electrical')) ||
      (sub.includes('machine') && srcSub.includes('electrical')) ||
      (sub.includes('power') && srcSub.includes('electrical')) ||
      (sub.includes('control') && srcSub.includes('electrical')) ||
      (sub.includes('circuit') && srcSub.includes('electrical')) ||
      (sub.includes('hindu') && srcSub.includes('endowment')) ||
      (sub.includes('endowment') && srcSub.includes('endowment')) ||
      (title.includes('endowment') && srcSub.includes('endowment')) ||
      (sub.includes('essay') && (srcSub.includes('polity') || srcSub.includes('economy') || srcSub.includes('pib')));
    return examMatch && subMatch;
  });
}

/**
 * Checks whether a question belongs to one or more examIds directly or via `examCrossRefs`.
 */
export function matchesExam(question, examIdOrList, includeOverlap = false) {
  const list = Array.isArray(examIdOrList)
    ? examIdOrList
    : !examIdOrList || examIdOrList === 'all'
    ? []
    : [examIdOrList];
  if (list.length === 0) return true;
  if (list.includes(question.examId)) return true;
  if (includeOverlap && Array.isArray(question.examCrossRefs)) {
    return question.examCrossRefs.some((id) => list.includes(id));
  }
  return false;
}

/**
 * Normalizes option letter (e.g. "A) Text" -> "A") for comparison with `finalAnswer`.
 */
export function getOptionLetter(optionText, index) {
  if (typeof optionText === 'string') {
    const match = optionText.trim().match(/^([A-Ea-e])[).:\-\s]/);
    if (match) return match[1].toUpperCase();
  }
  return String.fromCharCode(65 + index);
}

export function loadUserProgress(username) {
  const empty = {
    bookmarks: [],
    revised: [],
    completedUnits: [],
    attempts: {},
    notes: {},
    revisedAt: {},
    mockHistory: [],
    lastSession: null,
  };
  if (!username) return empty;
  try {
    const raw = localStorage.getItem(
      `appscprep_progress_${username.trim().toLowerCase()}`
    );
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      revised: Array.isArray(parsed.revised) ? parsed.revised : [],
      completedUnits: Array.isArray(parsed.completedUnits) ? parsed.completedUnits : [],
      attempts:
        parsed.attempts && typeof parsed.attempts === 'object'
          ? parsed.attempts
          : {},
      notes:
        parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      revisedAt:
        parsed.revisedAt && typeof parsed.revisedAt === 'object'
          ? parsed.revisedAt
          : {},
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
      lastSession:
        parsed.lastSession && typeof parsed.lastSession === 'object'
          ? parsed.lastSession
          : null,
    };
  } catch {
    return empty;
  }
}

export function saveUserProgress(username, progress) {
  if (!username) return;
  try {
    localStorage.setItem(
      `appscprep_progress_${username.trim().toLowerCase()}`,
      JSON.stringify(progress)
    );
  } catch {
    // ignore storage errors
  }
}

export const YEAR_MIN = 2011;
export const YEAR_MAX = 2026;
