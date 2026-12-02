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

const SOURCE_DRIVE_RULES = {
  src_laxmikanth: {
    folder: '03_Polity_Bare_Acts',
    preferred: ['keps2', 'constitution_of_india_official.pdf', 'ap_reorganisation_act_2014.pdf', 'rti_act_2005_official.pdf', 'keps1', 'iess4'],
  },
  src_constitution_bare_act: {
    folder: '03_Polity_Bare_Acts',
    preferred: ['constitution_of_india_official.pdf', 'ap_reorganisation_act_2014.pdf', 'rti_act_2005_official.pdf', 'keps2'],
  },
  src_spectrum_modern_india: {
    folder: '01_NCERT_Books',
    preferred: ['lehs3', 'hess2', 'modern'],
  },
  src_thapar_ncert_ancient: {
    folder: '01_NCERT_Books',
    preferred: ['ancient indian history by romila thapar.pdf', 'lehs1', 'gess1', 'lehs2', 'fees1'],
  },
  src_telugu_akademi_ap_history: {
    folder: '02_AP_History_Culture',
    preferred: ['history_of_modern_andhra_p_raghunadha_rao.pdf', 'ap history.pdf', 'history sem i.pdf', 'ii sem history.pdf', 'iii sem history.pdf'],
  },
  src_ncert_scert_social_6_12: {
    folder: '01_NCERT_Books',
    preferred: ['kegy1', 'kegy2', 'legy2', 'fees1', 'gess1', 'hess2'],
  },
  src_ap_socio_economic_survey: {
    folder: '04_Economy_Surveys',
    preferred: ['ap_socio_economic_survey_2024_25.pdf', 'ap_budget_26-27_volume-vi.pdf', 'ap_frbm_frbm_be_2026-27_bookfinal.pdf', 'union_economic_survey_full.pdf', 'keec1', 'leec1'],
  },
  src_indian_economy_ramesh: {
    folder: '04_Economy_Surveys',
    preferred: ['leec1', 'keec1', 'leec2', 'ap_budget_26-27_volume-vi.pdf', 'union_economic_survey_full.pdf'],
  },
  src_ignou_indian_society_welfare: {
    folder: '07_ASWO_Welfare_Acts',
    preferred: ['indian society notes.pdf', 'lesy1', 'lesy2', 'sc_st_prevention_of_atrocities_act_1989.pdf', 'rpwd_act_2016.pdf'],
  },
  src_igov_science_isro_ndma: {
    folder: '09_Science_ISRO_NDMA',
    preferred: ['ndma_national_disaster_management_plan_2019.pdf', 'lebo1', 'jesc1'],
  },
  src_pib_current_affairs: {
    folder: '00_APPSC_Notifications_And_PYQs',
    preferred: ['gsma', 'group_i', 'group_ii'],
  },
  src_rs_aggarwal_aptitude: {
    folder: '10_Mental_Ability_Ethics',
    preferred: ['rs agarwal book.pdf', 'kemh1'],
  },
  src_nptel_eee_aee: {
    folder: '05_AEE_Electrical',
    preferred: ['network_theory_ee_k-notes.pdf', 'electrical_machine_k-notes.pdf', 'power_systems_k-notes.pdf', 'control_systems_k-notes.pdf', 'aee_', 'leph1', 'leph2'],
  },
  src_ipo_nptel_management_ncert: {
    folder: '06_IPO_Management',
    preferred: ['lebs1', 'lebs2', 'lecs1', 'keph1', 'keph2', 'kech1', 'lech1', 'jesc1'],
  },
  src_eo_ttd_act30_endowments: {
    folder: '08_EO_Endowments_Act30',
    preferred: ['ap_endowments_act_30_1987.pdf', 'act', 'endowments', 'eo_'],
  },
  src_ethics_arc_law: {
    folder: '10_Mental_Ability_Ethics',
    preferred: ['g1_2023_mains_p3_polity_ethics.pdf', 'arc'],
  },
};

function extractChapterCode(text = '') {
  const m = String(text).match(/\b(?:ch(?:apter)?\.?\s*|unit\s*[-:#]?\s*)(\d{1,2})\b/i);
  if (!m) return null;
  const num = Number(m[1]);
  if (num < 1 || num > 30) return null;
  return String(num).padStart(2, '0');
}

function summarizeChapterHint(chapterHint = '') {
  const s = String(chapterHint || '').trim();
  if (!s) return '';
  return s.length > 44 ? `${s.slice(0, 41)}...` : s;
}

/**
 * Finds the best matching subfolder in `driveConfig.folders` for a source or hint.
 */
export function findDriveFolderForSource(src, driveConfig = {}) {
  const folders = Array.isArray(driveConfig?.folders) ? driveConfig.folders : [];
  if (folders.length === 0) return null;
  const rule = src?.id ? SOURCE_DRIVE_RULES[src.id] : null;
  if (rule?.folder) {
    const exact = folders.find(
      (fl) =>
        (fl.name || '').toLowerCase() === rule.folder.toLowerCase() ||
        (fl.path || '').toLowerCase().startsWith(rule.folder.toLowerCase())
    );
    if (exact) return exact;
  }
  const hay = `${src?.id || ''} ${src?.title || ''} ${src?.subject || ''}`.toLowerCase();
  return (
    folders.find((fl) => {
      const words = (fl.name || '')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3);
      return words.some((w) => hay.includes(w));
    }) || null
  );
}

/**
 * Matches a source item + optional chapter hint against explicit Drive mapping or synced Drive PDFs.
 * Skips `.zip` archives so exact `.pdf` chapter/bare-act files are selected instead of containers.
 */
export function findDriveFileForSource(src, driveOrFiles = {}, chapterHint = '') {
  const driveFiles = Array.isArray(driveOrFiles) ? driveOrFiles : (driveOrFiles?.files || []);
  const explicitMap = !Array.isArray(driveOrFiles) ? (driveOrFiles?.sourceMappings || {}) : {};
  const combinedHint = `${src?.id || ''} ${src?.title || ''} ${src?.subject || ''} ${src?.localRef || ''} ${chapterHint || ''}`.toLowerCase();
  const pdfFiles = Array.isArray(driveFiles)
    ? driveFiles.filter((f) => !(f.name || '').toLowerCase().endsWith('.zip'))
    : [];

  if (pdfFiles.length > 0) {
    const rule = src?.id ? SOURCE_DRIVE_RULES[src.id] : null;
    const chapTwo = extractChapterCode(`${src?.title || ''} ${chapterHint || ''}`);

    // Direct keyword-to-filename shortcuts for unambiguous high-frequency bare acts / books
    const directNeedles = [];
    if (/reorganisation|2014|bifurcation/i.test(combinedHint)) directNeedles.push('ap_reorganisation_act_2014');
    if (/atrocity|atrocities|sc\/st|poa/i.test(combinedHint)) directNeedles.push('sc_st_prevention_of_atrocities_act_1989');
    if (/rpwd|disabilit/i.test(combinedHint)) directNeedles.push('rpwd_act_2016');
    if (/frbm|budget in brief/i.test(combinedHint)) directNeedles.push('ap_budget_26-27_volume-vi', 'ap_frbm_frbm_be_2026-27_bookfinal');
    if (/\brti\b|right to information/i.test(combinedHint)) directNeedles.push('rti_act_2005');
    if (/constitution|art\.?\s*\d+|fundamental|dpsp|president|governor|parliament/i.test(combinedHint)) {
      directNeedles.push('constitution_of_india');
    }
    if (/ndma|disaster|sendai/i.test(combinedHint)) directNeedles.push('ndma_national_disaster');
    if (/union economic survey/i.test(combinedHint)) directNeedles.push('union_economic_survey');
    if (/macroeconom/i.test(combinedHint)) directNeedles.push('leec1');
    if (/indian economic development/i.test(combinedHint)) directNeedles.push('keec1');
    if (/physical environment|\bkegy1\b/i.test(combinedHint)) directNeedles.push('kegy1');
    if (/physical geography|\bkegy2\b/i.test(combinedHint)) directNeedles.push('kegy2');
    if (/people and economy|\blegy2\b/i.test(combinedHint)) directNeedles.push('legy2');
    if (/constitution at work|\bkeps2\b/i.test(combinedHint)) directNeedles.push('keps2');
    if (/political theory|\bkeps1\b/i.test(combinedHint)) directNeedles.push('keps1');
    if (/democratic politics|\biess4\b|\bjess4\b/i.test(combinedHint)) directNeedles.push('jess4', 'iess4');
    if (/indian society|\blesy1\b/i.test(combinedHint)) directNeedles.push('lesy1');
    if (/biotech|ecology|biology|\blebo1\b/i.test(combinedHint)) directNeedles.push('lebo1');
    if (/class 10 science|\bjesc1\b/i.test(combinedHint)) directNeedles.push('jesc1');
    if (/our pasts.*ii\b|\bgess1\b/i.test(combinedHint)) directNeedles.push('gess1');
    if (/our pasts.*iii|\bhess2\b/i.test(combinedHint)) directNeedles.push('hess2');
    if (/physics.*pt\.?\s*2|thermodynamic|fluid|\bkeph2\b/i.test(combinedHint)) directNeedles.push('keph2');
    if (/physics.*pt\.?\s*1|\bkeph1\b/i.test(combinedHint)) directNeedles.push('keph1');
    if (/chemistry|\bkech1\b|\blech1\b/i.test(combinedHint)) directNeedles.push('lech1', 'kech1');
    if (/business studies|\blebs[12]\b/i.test(combinedHint)) directNeedles.push('lebs1', 'lebs2');
    if (/computer science|sql|python|\blecs1\b/i.test(combinedHint)) directNeedles.push('lecs1');
    if (/themes.*part.*1|indus|harappa|vedic|\blehs1\b/i.test(combinedHint)) directNeedles.push('lehs1');
    if (/themes.*part.*2|bhakti|sufi|vijayanagara|mughal|\blehs2\b/i.test(combinedHint)) directNeedles.push('lehs2');
    if (/themes.*part.*3|1857|gandhi|nationalism|\blehs3\b/i.test(combinedHint)) directNeedles.push('lehs3');
    if (/agarwal|aptitude|percentage|ratio|syllogism|permutation/i.test(combinedHint)) {
      directNeedles.push('rs agarwal book', 'kemh1');
    }
    if (/endowment|act 30|ttd|hindu/i.test(combinedHint)) {
      directNeedles.push('endowments', 'act_30', 'eo_2025_p2', 'eo_2021_p2');
    }
    const directCount = directNeedles.length;
    if (rule?.preferred) directNeedles.push(...rule.preferred);

    let best = null;
    let bestScore = 0;

    for (const f of pdfFiles) {
      const fName = (f.name || '').toLowerCase();
      const fPath = `${f.folderPath || ''}/${fName}`.toLowerCase();
      let score = 0;

      if (rule?.folder && fPath.includes(rule.folder.toLowerCase())) score += 4;

      for (let i = 0; i < directNeedles.length; i++) {
        const nd = directNeedles[i];
        if (fName.includes(nd) || fPath.includes(nd)) {
          score += i < directCount ? 14 - Math.min(i, 4) : 6 - Math.min(i - directCount, 4);
        }
      }

      // Match 2-digit NCERT chapter number inside filename (e.g., leec102.pdf for Ch 2)
      if (chapTwo && new RegExp(`${chapTwo}\\.pdf$`).test(fName)) {
        score += 10;
      }

      const cleanTokens = fPath.replace(/\.[a-z0-9]+$/i, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
      for (const tok of cleanTokens) {
        if (combinedHint.includes(tok)) score += 1;
      }

      if (score > bestScore) {
        bestScore = score;
        best = f;
      }
    }
    if (best && bestScore >= 4) return best;
  }

  if (src?.id && explicitMap[src.id]) {
    return { name: src.title || src.id, url: explicitMap[src.id], explicit: true };
  }
  return null;
}

/**
 * Resolves display URLs for any Source or PYQ Citation, honoring `driveOnlyMode`
 * and linking directly to the exact Drive PDF file (or exact matching subfolder) plus chapter text.
 */
export function resolveReferenceUrls(
  src,
  driveConfig = {},
  fallbackExternalUrl = '',
  chapterHint = ''
) {
  const dFile = findDriveFileForSource(src, driveConfig, chapterHint);
  const dFolder = !dFile ? findDriveFolderForSource(src, driveConfig) : null;
  const driveUrl = dFile?.url || dFolder?.url || driveConfig?.folderUrl || '';
  const hasDrive = Boolean(driveUrl);
  const driveOnly = Boolean(driveConfig?.driveOnlyMode && hasDrive);
  const extPrimary = src?.url || fallbackExternalUrl || '';
  const extComp = src?.officialComplementUrl || '';
  const chapNote = summarizeChapterHint(chapterHint);

  if (driveOnly) {
    let label = 'Open My Drive Folder';
    if (dFile) {
      label = `Drive PDF: ${dFile.name}${chapNote ? ` · ${chapNote}` : ''}`;
    } else if (dFolder) {
      label = `Drive Folder: ${dFolder.name}${chapNote ? ` · ${chapNote}` : ''}`;
    } else if (chapNote) {
      label = `My Drive · ${chapNote}`;
    }
    return {
      driveOnly: true,
      primaryUrl: driveUrl,
      primaryLabel: label,
      isDrivePrimary: true,
      complementUrl: '',
      driveFallbackUrl: '',
      matchedDriveFile: dFile,
      matchedDriveFolder: dFolder,
    };
  }

  return {
    driveOnly: false,
    primaryUrl: extPrimary,
    primaryLabel: chapNote ? `Official Portal · ${chapNote}` : 'Official Portal',
    isDrivePrimary: false,
    complementUrl: extComp,
    driveFallbackUrl: driveUrl,
    matchedDriveFile: dFile,
    matchedDriveFolder: dFolder,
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
 * Builds an explicit multi-exam & exact-year hover tooltip for PYQ metadata/repeat pills.
 */
export function formatQuestionAppearanceTooltip(q = {}) {
  const apps = Array.isArray(q.repeatedAppearances) ? q.repeatedAppearances : [];
  if (apps.length > 0) {
    const lines = apps.map((a) => {
      const name = a.shortName || getExamShortName(a.examId) || a.label || '';
      const yr = a.year || '';
      const st = a.stage || '';
      const pap = a.paper || '';
      const head = a.label || `${name}${yr ? ` (${yr})` : ''}`;
      const detail = [st, pap].filter(Boolean).join(' · ');
      return `• ${head}${detail ? ` — ${detail}` : ''}`;
    });
    return `Appeared in ${apps.length} exam${apps.length > 1 ? 's' : ''}/year${apps.length > 1 ? 's' : ''}:\n${lines.join('\n')}`;
  }
  const primary = `${getExamShortName(q.examId)} (${q.year || 'N/A'})`;
  const detail = [q.stage, getCanonicalPaperLabel(q), q.questionNumber ? `Q#${q.questionNumber}` : '']
    .filter(Boolean)
    .join(' · ');
  return `Appeared in: ${primary}${detail ? ` — ${detail}` : ''}${q.notificationNo ? ` [Notif ${q.notificationNo}]` : ''}`;
}

/**
 * Returns true only when a PYQ has >= 2 selectable MCQ options (excludes descriptive prompts
 * and APPSC official key-only items whose single element is "Final Key Answer: ...").
 */
export function hasSelectableMcqOptions(q) {
  return (
    Array.isArray(q?.options) &&
    q.options.length >= 2 &&
    !/^Final Key Answer:/i.test(String(q.options[0] || '').trim())
  );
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

export const SRS_INTERVAL_DAYS = {
  again: 1,
  hard: 3,
  good: 7,
  mastered: 15,
};

export function computeNextSrsEntry(rating = 'good', now = Date.now()) {
  const days = SRS_INTERVAL_DAYS[rating] || 7;
  const boxMap = { again: 1, hard: 2, good: 3, mastered: 4 };
  return {
    box: boxMap[rating] || 3,
    rating,
    intervalDays: days,
    lastAt: now,
    nextAt: now + days * 24 * 60 * 60 * 1000,
  };
}

export function loadUserProgress(username) {
  const empty = {
    bookmarks: [],
    revised: [],
    completedUnits: [],
    attempts: {},
    wrongResetAt: 0,
    notes: {},
    revisedAt: {},
    srs: {},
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
      wrongResetAt: Number(parsed.wrongResetAt) || 0,
      notes:
        parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      revisedAt:
        parsed.revisedAt && typeof parsed.revisedAt === 'object'
          ? parsed.revisedAt
          : {},
      srs:
        parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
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
