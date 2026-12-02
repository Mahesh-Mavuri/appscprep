import fs from 'node:fs';
import path from 'node:path';
import { G1_2022_MAINS_P2_P5 } from './data-curated-g1-g2-mains2022.mjs';

const SOURCES = JSON.parse(fs.readFileSync('data/sources.json', 'utf8'));
const SOURCE_MAP = new Map(SOURCES.map((s) => [s.id, s]));

function stripTelugu(s) {
  return String(s || '')
    .replace(/[\u0C00-\u0C7F]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasHighAscii(s) {
  const asc = (s.match(/[A-Za-z]/g) || []).length;
  return asc >= 18 && !/^\(?[a-b]\)?\s*[\d.]*$/i.test(s.trim());
}

/**
 * Clean bilingual Mains Descriptive extractor: strips English/Telugu translation blocks cleanly.
 */
function parseMainsDescriptiveTxt(txt, paperTag) {
  const rawLines = txt.replace(/--- PAGE \d+ ---/g, '\n').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const items = [];
  let section = 'Section I';
  let cur = null;
  let inTeluguBlock = false;
  let lastQNo = 0;

  for (const ln of rawLines) {
    if (/^(P\.T\.O\.?|SAE[-/]?\d+|No\. of Printed|Time:|Instructions|\(i+\)|Enough space|The candidate|Highlighting|Candidates must|Though the|Paper in )/i.test(ln)) continue;
    const te = (ln.match(/[\u0C00-\u0C7F]/g) || []).length;
    const asc = (ln.match(/[A-Za-z]/g) || []).length;

    if (/^SECTION\s*[I|V|X|1-3]+/i.test(ln)) {
      section = ln.split(/\s+-\s+|\s+—\s+/)[0].trim();
      inTeluguBlock = false;
      continue;
    }

    if (te > 4 && asc < te) {
      inTeluguBlock = true;
      continue;
    }

    // Essay formats: "a). Topic" or "1. Topic"
    if (paperTag === 'p1') {
      const mEssay = ln.match(/^(?:\(?([a-c])\)?[.)]|\b([1-3])\.)\s+(.{18,})$/i);
      if (mEssay) {
        if (cur) items.push(cur);
        cur = { qNo: items.length + 1, sub: mEssay[1] || mEssay[2], section, lines: [mEssay[3]] };
        inTeluguBlock = false;
        continue;
      }
      if (!inTeluguBlock && cur && asc > 6 && !/^SECTION/i.test(ln)) {
        cur.lines.push(ln);
      }
      continue;
    }

    if (/^OR$/i.test(ln)) {
      inTeluguBlock = false;
      continue;
    }

    // Numbered + sub: "1. (a) Text..." or "1 (a) Text..." or "(b) Text..."
    const mMain = ln.match(/^(\d{1,2})\s*[.)]?\s*\(([a-b])\)\s*(.+)$/i);
    const mSub = !mMain && ln.match(/^\(([a-b])\)\s+([A-Z“"‘].+)$/);
    const mPlain = !mMain && !mSub && ln.match(/^(\d{1,2})\s*[.)]\s+([A-Z“"‘].+)$/);

    if (mMain) {
      if (cur) items.push(cur);
      lastQNo = Number(mMain[1]);
      cur = { qNo: lastQNo, sub: mMain[2].toLowerCase(), section, lines: [mMain[3]] };
      inTeluguBlock = false;
      continue;
    }
    if (mSub) {
      if (cur) items.push(cur);
      cur = { qNo: lastQNo || items.length + 1, sub: mSub[1].toLowerCase(), section, lines: [mSub[2]] };
      inTeluguBlock = false;
      continue;
    }
    if (mPlain && Number(mPlain[1]) <= 20) {
      if (cur) items.push(cur);
      lastQNo = Number(mPlain[1]);
      cur = { qNo: lastQNo, sub: '', section, lines: [mPlain[2]] };
      inTeluguBlock = false;
      continue;
    }

    if (!inTeluguBlock && cur && asc > 4) {
      cur.lines.push(ln);
    }
  }
  if (cur) items.push(cur);

  return items
    .map((it) => {
      const cleanStem = stripTelugu(it.lines.join(' '))
        .replace(/\s+\b10\b\.?$/, '')
        .replace(/\s+\b50\b\.?$/, '')
        .replace(/^\.\s*/, '')
        .trim();
      return { ...it, stem: cleanStem };
    })
    .filter((it) => hasHighAscii(it.stem) && !/marks\s*$/i.test(it.stem.slice(0, 12)));
}

/**
 * Clean bilingual direct-key parser for Group-I Prelims (2018, 2022) & Group-II (2018 Screening / Mains).
 */
function parseCleanBilingualDirectKey(txt) {
  const lines = txt.replace(/--- PAGE \d+ ---/g, '\n').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const items = [];
  let cur = null;
  let ignoreTelugu = false;

  for (const ln of lines) {
    if (/^(FINAL KEY|GS\/\w+\/|GROUP-|PAPER-|INSTRUCTIONS)/i.test(ln)) continue;
    const te = (ln.match(/[\u0C00-\u0C7F]/g) || []).length;
    const asc = (ln.match(/[A-Za-z]/g) || []).length;
    if (te > 2 && te > asc * 0.25) {
      ignoreTelugu = true;
      continue;
    }

    const m = ln.match(/^(?:Q\s*)?(\d{1,3})\s*(?:[:.]|\s)\s*(.+)$/i);
    if (m) {
      const num = Number(m[1]);
      const rest = m[2].trim();
      const expectedNext = cur ? cur.qNo + 1 : 1;
      const looksLikeQ = /^[A-Z“"‘('0-9]/.test(rest) && !/^(th|st|nd|rd|%|crore|lakh)\b/i.test(rest);
      if (
        looksLikeQ &&
        num >= 1 &&
        num <= 150 &&
        (!cur || num === expectedNext || (num > cur.qNo && num - cur.qNo <= 4) || (ignoreTelugu && num < cur.qNo && (expectedNext === 76 || expectedNext === 87 || expectedNext === 135)))
      ) {
        if (cur) items.push(cur);
        const qNo = ignoreTelugu && num < (cur?.qNo || 0) ? expectedNext : num;
        cur = { qNo, lines: [rest] };
        ignoreTelugu = false;
        continue;
      }
    }
    if (!ignoreTelugu && cur) {
      cur.lines.push(ln);
    }
  }
  if (cur) items.push(cur);

  return items
    .map((it) => {
      const cleanLines = it.lines.map(stripTelugu).filter(Boolean);
      const ans = cleanLines.length > 1 ? cleanLines[cleanLines.length - 1] : '';
      const stem = cleanLines.length > 1 ? cleanLines.slice(0, -1).join(' ') : (cleanLines[0] || '');
      return {
        qNo: it.qNo,
        stem: stem.replace(/\s+/g, ' ').trim(),
        finalAnswerText: ans.replace(/\s+/g, ' ').trim(),
        isDeleted: /\bDELETED\b/i.test(ans),
      };
    })
    .filter((it) => hasHighAscii(it.stem) && (it.isDeleted || it.finalAnswerText.length >= 1));
}

function mapG1MainsUnitAndAnswer(paper, section, stem) {
  const s = stem.toLowerCase();
  if (paper === 'p1') {
    const secNum = /III/i.test(section) ? 3 : /II/i.test(section) ? 2 : 1;
    const unitId = `g1-m1-s${secNum}`;
    const unitTitle = secNum === 1
      ? 'Section I: Current Affairs (Contemporary Regional, National & International Themes)'
      : secNum === 2
      ? 'Section II: Socio-Political, Socio-Economic & Socio-Environmental Issues'
      : 'Section III: Cultural/Historical, Civic Awareness & Reflective Topics';
    return {
      subject: 'General Essay',
      unitId,
      unitTitle,
      sourceId: 'src_pib_current_affairs',
      sourceChapter: 'PIB Compilations, Economic Survey, 2nd ARC & Constitutional Perspectives (~800 words)',
      crossRefs: ['group2'],
      modelAnswer: `Essay Blueprint (50M, ~800 words): (1) Hook & Definition — open with constitutional context or contemporary India/AP milestone tied to "${stem.slice(0, 85)}"; (2) Multi-Dimensional Analysis — cover historical roots, socio-economic impact, governance/institutional mechanism, and technological/ethical lens; (3) Balanced Counter-Arguments & Way Forward — cite statutory provisions, Sustainable Development Goals (SDGs), and AP state initiatives where relevant.`,
    };
  }

  if (paper === 'p2') {
    if (/andhra|satavahana|ikshvaku|chalukya|kakatiya|reddi|vijayanagara|qutb|alluri|veeresalingam|gurajada|gidugu|potti|bifurcation|2014|ramappa|amaravati|visalandhra|brown|cotton|munro/i.test(s)) {
      const isMod = /british|brown|cotton|munro|veeresalingam|gurajada|gidugu|alluri|rampa|potti|andhra movement|1953|1956|bifurcation|2014/i.test(s);
      return {
        subject: 'History & AP Culture',
        unitId: isMod ? 'g1-m2-ap-u8' : 'g1-m2-ap-u6',
        unitTitle: isMod
          ? 'Unit 8-10: Modern AP, Social Reform, Nationalist Movement & 2014 Bifurcation'
          : 'Unit 6-7: Ancient & Medieval History and Culture of Andhra Pradesh',
        sourceId: 'src_telugu_akademi_ap_history',
        sourceChapter: 'Telugu Akademi AP History & B.S.L. Hanumantha Rao + AP Reorganisation Act 2014',
        crossRefs: ['group2', 'aswo_bc_welfare'],
        modelAnswer: `Model Answer Framework (10M, 150-200 words): (1) Introduction — anchor dynasty/event timeline & geographic core in Andhradesa; (2) Primary Evidence & Key Pillars — cite contemporary inscriptions/copper plates, literary works, social reforms, or exact Sections/Schedules of AP Reorganisation Act 2014; (3) Socio-Cultural Impact & Conclusion — evaluate legacy on Telugu language, polity, or post-2014 state development.`,
      };
    }
    if (/climate|soil|monsoon|river|forest|biodiversity|drought|cyclone|port|sagarmala|demographic|settlement|geography|minerals|eia|wetland|coast/i.test(s)) {
      return {
        subject: 'Geography',
        unitId: 'g1-m2-geo-u11',
        unitTitle: 'Unit 11-15: Physical, Economic, Social & Environmental Geography of India and AP',
        sourceId: 'src_ncert_scert_social_6_12',
        sourceChapter: 'NCERT Class XI-XII Physical/Human Geography & AP Environmental/Resource Atlas',
        crossRefs: ['group2'],
        modelAnswer: `Model Answer Framework (10M): (1) Concept & Spatial Distribution — define the geographical phenomenon with India & Andhra Pradesh schematic examples; (2) Driving Factors & Impacts — analyze monsoon/topographic/anthropogenic controls + socio-economic linkages (e.g. ports, irrigation, soils); (3) Sustainable Management — cite EIA norms, CAMPA, coastal/watershed strategies & AP climate action.`,
      };
    }
    return {
      subject: 'History & Culture',
      unitId: /1857|gandhi|peasant|communal|british|east india|revenue|reform|national/i.test(s) ? 'g1-m2-ind-u4' : 'g1-m2-ind-u1',
      unitTitle: /1857|gandhi|peasant|communal|british|revenue|reform/i.test(s)
        ? 'Unit 4-5: British Rule, Land Revenue, Socio-Religious Reforms & Freedom Struggle'
        : 'Unit 1-3: Ancient & Medieval History and Culture of India',
      sourceId: /1857|gandhi|peasant|communal|british|revenue|reform/i.test(s) ? 'src_spectrum_modern_india' : 'src_thapar_ncert_ancient',
      sourceChapter: /1857|gandhi|peasant|british/i.test(s) ? 'Spectrum Modern India & Bipan Chandra' : 'Romila Thapar Early India & NCERT Ancient/Medieval History',
      crossRefs: ['group2', 'eo_grade3'],
      modelAnswer: `Model Answer Framework (10M): (1) Historical Context — state chronological period & primary textual/archaeological sources (edicts, foreign accounts, chronicles); (2) Analytical Core — break into administrative, socio-religious, economic & art/architectural dimensions directly answering the directive verb; (3) Critical Synthesis — conclude with historical continuity and contemporary relevance.`,
    };
  }

  if (paper === 'p3') {
    if (/ethics|integrity|attitude|persuasion|values|vinoba|accountability|naitik|international ethics|law\b|substantive|procedural|cyber|tax/i.test(s) || /III/i.test(section)) {
      return {
        subject: 'Ethics & Law',
        unitId: /law|substantive|procedural|cyber|tax/i.test(s) ? 'g1-m3-eth-u15' : 'g1-m3-eth-u11',
        unitTitle: /law|substantive|procedural|cyber|tax/i.test(s)
          ? 'Unit 15: Basic Knowledge of Laws in India (Civil, Criminal, Labour, Cyber & Tax Laws)'
          : 'Unit 11-14: Ethics, Human Values, Attitude, Emotional Intelligence & Probity in Governance',
        sourceId: 'src_ethics_arc_law',
        sourceChapter: '2nd ARC 4th Report (Ethics in Governance) & e-PG Pathshala Law Modules',
        crossRefs: ['aswo_bc_welfare'],
        modelAnswer: `Model Answer Framework (10M): (1) Definition & Core Principle — anchor using 2nd ARC 4th Report / Nolan Committee Seven Principles of Public Life or statutory code definitions; (2) Administrative Application & Challenges — examine conflict of interest, transparency, persuasion or substantive vs procedural safeguards with real public-service illustrations; (3) Institutional Remedies & Ethical Way Forward.`,
      };
    }
    return {
      subject: 'Polity & Governance',
      unitId: /II/i.test(section) || /rti|ngo|charter|karmayogi|tribunal|kautilya|civil service|governance/i.test(s) ? 'g1-m3-pub-u6' : 'g1-m3-pol-u1',
      unitTitle: /II/i.test(section) ? 'Unit 6-10: Public Administration, Good Governance, RTI, Citizen Charter & Accountability' : 'Unit 1-5: Indian Polity, Federalism, Local Bodies, Parliament & Judiciary',
      sourceId: /II/i.test(section) ? 'src_ethics_arc_law' : 'src_laxmikanth',
      sourceChapter: 'M. Laxmikanth Indian Polity / Sarkaria & Punchhi Commissions / 2nd ARC Citizen-Centric Administration',
      crossRefs: ['group2', 'aswo_bc_welfare'],
      modelAnswer: `Model Answer Framework (10M): (1) Constitutional/Statutory Anchor — cite exact Articles (e.g., Art 19, 163, 243, 263, 280), Supreme Court landmarks, or Act provisions; (2) Balanced Evaluation — present structural strengths, federal/legislative friction points, or implementation bottlenecks (Sarkaria/Punchhi/2nd ARC recommendations); (3) Actionable Governance Reforms.`,
    };
  }

  if (paper === 'p4') {
    const isAp = /andhra|ap\b|bifurcation|apiiatp|vcicdp|navodayam|restart|rythu|rbk|polavaram|export.*ap|fishermen/i.test(s);
    return {
      subject: 'Economy',
      unitId: isAp ? 'g1-m4-u3' : 'g1-m4-u1',
      unitTitle: isAp ? 'Unit 3, 5, 8, 10, 12: Andhra Pradesh Economy, Budgeting, Agriculture, Industry & Infrastructure' : 'Unit 1-2, 4, 6-7, 9, 11: Indian Economy, Monetary/Fiscal Policy, GST & Inclusive Growth',
      sourceId: isAp ? 'src_ap_socio_economic_survey' : 'src_indian_economy_ramesh',
      sourceChapter: isAp ? 'AP Socio-Economic Survey & AP Reorganisation Act Fiscal Provisions' : 'Union Economic Survey, RBI Monetary Policy Reports & Finance Commission',
      crossRefs: ['group2'],
      modelAnswer: `Model Answer Framework (10M): (1) Economic Baseline & Concept — define metric/policy backed by Union/AP Socio-Economic Survey data, RBI/GST/15th-16th Finance Commission figures; (2) Structural Drivers & Bottlenecks — analyze sectoral transmission, bifurcation revenue gaps, fiscal deficit or MSME/agri supply-chain challenges; (3) Policy Interventions & Sustainable Growth Way Forward.`,
    };
  }

  // Paper V: Science, Tech & Environment (plus DI in 2011/2016)
  if (/triangle|profit|sold|ratio|percent|equation|average|data|chart|table|probability/i.test(s)) {
    return {
      subject: 'Mental Ability',
      unitId: 'g1-p2-ma-u15',
      unitTitle: 'Data Interpretation, Data Analysis & Quantitative Problem Solving',
      sourceId: 'src_rs_aggarwal_aptitude',
      sourceChapter: 'R.S. Aggarwal Quantitative Aptitude & Data Interpretation',
      crossRefs: ['group2'],
      modelAnswer: `Step-by-Step Solution Blueprint: (1) Identify given parameters and variables cleanly; (2) Set up exact algebraic/percentage ratio or geometric identity; (3) Compute systematically checking units and edge conditions.`,
    };
  }
  return {
    subject: /climate|waste|biodiversity|gene sanctuar|mining|pollution|erosion|deforest|paris|cop|eia|e-waste|disaster/i.test(s) ? 'Disaster Management & Environment' : 'Science & Technology',
    unitId: /climate|waste|biodiversity|mining|pollution|erosion|deforest|e-waste/i.test(s) ? 'g1-m5-u5' : 'g1-m5-u1',
    unitTitle: /climate|waste|biodiversity|mining|pollution|erosion|deforest|e-waste/i.test(s)
      ? 'Unit 5-6: Development vs Environment, Climate Change, Waste Management & Environmental Legislation'
      : 'Unit 1-4, 7-9: STI Policy, ICT/AI, Space/ISRO, Energy, Biotech, Health & IPR',
    sourceId: 'src_igov_science_isro_ndma',
    sourceChapter: 'ISRO/DST/MoEFCC/NDMA Portals, EPA 1986 & UNFCCC COP Frameworks',
    crossRefs: ['group2'],
    modelAnswer: `Model Answer Framework (10M): (1) Scientific/Policy Context — define core technology, mission (e.g., ISRO NETRA/NISAR, IndiaAI, Green Energy Corridor) or environmental treaty/rule (E-Waste Rules 2022, Paris NDC); (2) Applications, Risks & Bottlenecks — weigh translational/ecological benefits against regulatory/ethical/cost challenges in India & AP; (3) Forward Roadmap.`,
  };
}

function classifyPrelimsSubject(stem, defaultExam = 'group1') {
  const s = stem.toLowerCase();
  if (/satavahana|ikshvaku|chalukya|kakatiya|vijayanagara|qutb|andhra|veeresalingam|alluri|harappa|indus|buddh|maurya|gupta|chola|mughal|gandhi|1857|congress|revolt|reform|sultanate|maratha/i.test(s)) {
    return {
      subject: /satavahana|ikshvaku|chalukya|kakatiya|andhra|veeresalingam|alluri/i.test(s) ? 'History & AP Culture' : 'History & Culture',
      unitId: defaultExam === 'group2' ? 'g2-p-hist' : 'g1-p1-hist-u1',
      unitTitle: defaultExam === 'group2' ? '1. Indian History (30M): Ancient, Medieval & Modern History' : 'A. History and Culture (India & AP)',
      sourceId: /satavahana|ikshvaku|chalukya|kakatiya|andhra/i.test(s) ? 'src_telugu_akademi_ap_history' : 'src_spectrum_modern_india',
      chapter: 'NCERT History / Spectrum Modern India / Telugu Akademi AP History',
    };
  }
  if (/constitution|article|parliament|governor|president|panchayat|fundamental right|dpsp|amendment|lokpal|judiciar|writ|election|federal|sarkaria|commission/i.test(s)) {
    return {
      subject: 'Polity & Governance',
      unitId: defaultExam === 'group2' ? 'g2-m1-con-u6' : 'g1-p1-pol-u1',
      unitTitle: defaultExam === 'group2' ? 'Section B: General Overview of Indian Constitution' : 'B. Constitution, Polity, Social Justice & IR',
      sourceId: 'src_laxmikanth',
      chapter: 'M. Laxmikanth Indian Polity & Constitution Bare Act',
    };
  }
  if (/gdp|gsdp|rbi|inflation|fiscal|budget|gst|niti aayog|poverty|unemploy|agri|msp|bank|balance of payment|tax|finance commission|bifurcation/i.test(s)) {
    return {
      subject: 'Economy',
      unitId: defaultExam === 'group2' ? 'g2-m2-eco-u1' : 'g1-p1-eco-u1',
      unitTitle: defaultExam === 'group2' ? 'Section A: Indian and AP Economy' : 'C. Indian & AP Economy and Planning',
      sourceId: /ap\b|andhra|gsdp|bifurcation/i.test(s) ? 'src_ap_socio_economic_survey' : 'src_indian_economy_ramesh',
      chapter: 'Economic Survey, RBI & AP Socio-Economic Survey',
    };
  }
  if (/caste|tribe|family|kinship|marriage|women|child|sc\/st|atrocities|welfare|minorities|disability|social issue/i.test(s)) {
    return {
      subject: 'Indian Society & Welfare',
      unitId: 'g2-p-soc',
      unitTitle: '3. Indian Society (30M): Structure, Social Issues & Welfare Mechanism',
      sourceId: 'src_ignou_indian_society_welfare',
      chapter: 'IGNOU eGyanKosh / Ram Ahuja / Ministry of Social Justice',
    };
  }
  if (/river|monsoon|soil|mountain|ghats|cyclone|disaster|ndma|biodiversity|climate|ozone|national park|biosphere|mineral|census|island|plateau/i.test(s)) {
    return {
      subject: /disaster|cyclone|ndma|climate|biodiversity|ozone/i.test(s) ? 'Disaster Management & Environment' : 'Geography',
      unitId: defaultExam === 'group2' ? 'g2-p-geo' : 'g1-p1-geo-u1',
      unitTitle: defaultExam === 'group2' ? '2. Geography (30M): Physical, Economic & Human Geography' : 'D. Geography of World, India & AP',
      sourceId: 'src_ncert_scert_social_6_12',
      chapter: 'NCERT Class XI-XII Geography & NDMA',
    };
  }
  if (/ratio|percent|interest|profit|train|speed|work|series|coding|clock|calendar|triangle|area|volume|average|probability|mean|median|age|odd one/i.test(s)) {
    return {
      subject: 'Mental Ability',
      unitId: defaultExam === 'group2' ? 'g2-p-ma' : 'g1-p2-ma-u1',
      unitTitle: defaultExam === 'group2' ? '5. Mental Ability (30M): Reasoning & Numeracy' : 'A. General Mental & Psychological Abilities',
      sourceId: 'src_rs_aggarwal_aptitude',
      chapter: 'R.S. Aggarwal Quantitative Aptitude & Reasoning',
    };
  }
  if (/isro|satellite|missile|drdo|dna|virus|vaccine|vitamin|laser|nuclear|solar|biotech|nanotech|ict|cyber|insulin|enzyme/i.test(s)) {
    return {
      subject: 'Science & Technology',
      unitId: defaultExam === 'group2' ? 'g2-m2-st-u1' : 'g1-p2-st-u18',
      unitTitle: defaultExam === 'group2' ? 'Section B: Science and Technology' : 'B(i). Science and Technology',
      sourceId: 'src_igov_science_isro_ndma',
      chapter: 'ISRO/DST Portals & NCERT Science',
    };
  }
  return {
    subject: 'Current Affairs',
    unitId: defaultExam === 'group2' ? 'g2-p-ca' : 'g1-p2-ca',
    unitTitle: defaultExam === 'group2' ? '4. Current Affairs (30M)' : 'B(ii). Current Events of Regional, National & International Importance',
    sourceId: 'src_pib_current_affairs',
    chapter: 'PIB National/International & AP State Current Events',
  };
}

function makeRecord(fields) {
  const src = SOURCE_MAP.get(fields.sourceId);
  return {
    id: fields.id,
    examId: fields.examId,
    examName: fields.examName,
    notificationNo: fields.notificationNo,
    year: fields.year,
    stage: fields.stage,
    paper: fields.paper,
    questionNumber: fields.questionNumber,
    questionType: fields.questionType || 'mcq',
    questionText: fields.questionText,
    options: fields.options || [],
    finalAnswer: fields.finalAnswer,
    answerExplanation: fields.answerExplanation,
    keyStatus: fields.keyStatus,
    subject: fields.subject,
    topic: fields.topic,
    syllabusUnitId: fields.syllabusUnitId,
    syllabusUnitTitle: fields.syllabusUnitTitle,
    weightage: fields.weightage || 'medium',
    sourceId: src ? src.id : fields.sourceId,
    sourceTitle: src ? src.title : fields.sourceId,
    sourceChapter: fields.sourceChapter,
    sourceUrl: src?.url || 'https://portal-psc.ap.gov.in/',
    pdfOrigin: fields.pdfOrigin,
    examCrossRefs: fields.examCrossRefs || [],
    overlapNote: fields.overlapNote || '',
  };
}

function main() {
  fs.mkdirSync('data/chunks', { recursive: true });

  // 1. GROUP-I MAINS DESCRIPTIVE (2011, 2016, 2018/2020, 2022, 2023)
  const g1Mains = [];
  const mainsJobs = [
    { year: 2011, notif: '15/2011 & 18/2011', paper: 'p1', file: 'g1_2011_mains_p1_essay.txt', label: 'Mains Paper-I: General Essay' },
    { year: 2011, notif: '15/2011 & 18/2011', paper: 'p2', file: 'g1_2011_mains_p2_hist_const.txt', label: 'Mains Paper-II: History & Constitution' },
    { year: 2011, notif: '15/2011 & 18/2011', paper: 'p3', file: 'g1_2011_mains_p3_economy.txt', label: 'Mains Paper-III: Indian & AP Economy' },
    { year: 2011, notif: '15/2011 & 18/2011', paper: 'p4', file: 'g1_2011_mains_p4_st.txt', label: 'Mains Paper-IV: Science & Technology' },
    { year: 2011, notif: '15/2011 & 18/2011', paper: 'p5', file: 'g1_2011_mains_p5_di.txt', label: 'Mains Paper-V: Data Appreciation & Interpretation' },
    { year: 2016, notif: '36/2016', paper: 'p1', file: 'g1_2016_mains_p1_essay.txt', label: 'Mains Paper-I: General Essay (SAE-102)' },
    { year: 2016, notif: '36/2016', paper: 'p2', file: 'g1_2016_mains_p2.txt', label: 'Mains Paper-II: History & Constitution (SAE-103)' },
    { year: 2016, notif: '36/2016', paper: 'p3', file: 'g1_2016_mains_p3.txt', label: 'Mains Paper-III: Indian & AP Economy (SAE-104)' },
    { year: 2016, notif: '36/2016', paper: 'p4', file: 'g1_2016_mains_p4.txt', label: 'Mains Paper-IV: Science & Technology (SAE-105)' },
    { year: 2016, notif: '36/2016', paper: 'p5', file: 'g1_2016_mains_p5.txt', label: 'Mains Paper-V: Data Interpretation (SAE-106)' },
    { year: 2018, notif: '27/2018', paper: 'p1', file: 'g1_2018_mains_p1_essay.txt', label: 'Mains Paper-I: General Essay (SAE/104)' },
    { year: 2018, notif: '27/2018', paper: 'p2', file: 'g1_2018_mains_p2_hist_geo.txt', label: 'Mains Paper-II: History, Culture & Geography' },
    { year: 2018, notif: '27/2018', paper: 'p3', file: 'g1_2018_mains_p3_polity_ethics.txt', label: 'Mains Paper-III: Polity, Governance, Law & Ethics' },
    { year: 2018, notif: '27/2018', paper: 'p4', file: 'g1_2018_mains_p4_economy.txt', label: 'Mains Paper-IV: Economy & Development of India & AP' },
    { year: 2018, notif: '27/2018', paper: 'p5', file: 'g1_2018_mains_p5_st_env.txt', label: 'Mains Paper-V: Science, Technology & Environment' },
    { year: 2022, notif: '28/2022', paper: 'p1', file: 'g1_2022_mains_p1_essay.txt', label: 'Mains Paper-I: General Essay' },
    { year: 2023, notif: '12/2023', paper: 'p1', file: 'g1_2023_mains_p1_essay.txt', label: 'Mains Paper-I: General Essay' },
    { year: 2023, notif: '12/2023', paper: 'p2', file: 'g1_2023_mains_p2_hist_geo.txt', label: 'Mains Paper-II: History, Culture & Geography (SAE-105)' },
    { year: 2023, notif: '12/2023', paper: 'p3', file: 'g1_2023_mains_p3_polity_ethics.txt', label: 'Mains Paper-III: Polity, Governance, Law & Ethics' },
    { year: 2023, notif: '12/2023', paper: 'p4', file: 'g1_2023_mains_p4_economy.txt', label: 'Mains Paper-IV: Economy & Development' },
    { year: 2023, notif: '12/2023', paper: 'p5', file: 'g1_2023_mains_p5_st_env.txt', label: 'Mains Paper-V: Science, Tech & Environmental Issues' },
  ];

  for (const job of mainsJobs) {
    const txt = fs.readFileSync(path.join('raw_backup/extracted_text/group1', job.file), 'utf8');
    const parsed = parseMainsDescriptiveTxt(txt, job.paper);
    for (let i = 0; i < parsed.length; i++) {
      const it = parsed[i];
      const mapped = mapG1MainsUnitAndAnswer(job.paper, it.section, it.stem);
      g1Mains.push(makeRecord({
        id: `g1-${job.year}-${job.paper}-q${it.qNo}${it.sub || ''}-${i}`,
        examId: 'group1',
        examName: 'APPSC Group-I Services',
        notificationNo: job.notif,
        year: job.year,
        stage: 'Mains',
        paper: job.label,
        questionNumber: it.qNo,
        questionType: 'descriptive',
        questionText: it.stem,
        options: [],
        finalAnswer: `Descriptive (${job.paper === 'p1' ? '50 Marks, ~800 words' : '10 Marks, 150-200 words'})`,
        answerExplanation: mapped.modelAnswer,
        keyStatus: 'descriptive_mains',
        subject: mapped.subject,
        topic: `${it.section} · ${mapped.subject}`,
        syllabusUnitId: mapped.unitId,
        syllabusUnitTitle: mapped.unitTitle,
        weightage: job.year >= 2022 ? 'high' : 'medium',
        sourceId: mapped.sourceId,
        sourceChapter: mapped.sourceChapter,
        pdfOrigin: job.file.replace('.txt', '.pdf'),
        examCrossRefs: mapped.crossRefs,
        overlapNote: `Group-I Mains ${job.year} descriptive theme mapped to 2026 Syllabus (${mapped.unitId}).`,
      }));
    }
  }

  // Add curated crisp 2022 Mains P2-P5 items
  const paperNames2022 = {
    p2: 'Mains Paper-II: History, Culture & Geography',
    p3: 'Mains Paper-III: Polity, Governance, Law & Ethics',
    p4: 'Mains Paper-IV: Economy & Development of India & AP',
    p5: 'Mains Paper-V: Science, Technology & Environmental Issues',
  };
  for (let i = 0; i < G1_2022_MAINS_P2_P5.length; i++) {
    const it = G1_2022_MAINS_P2_P5[i];
    const mapped = mapG1MainsUnitAndAnswer(it.paper, it.section, it.stem);
    g1Mains.push(makeRecord({
      id: `g1-2022-${it.paper}-q${it.qNo}${it.sub || ''}`,
      examId: 'group1',
      examName: 'APPSC Group-I Services',
      notificationNo: '28/2022',
      year: 2022,
      stage: 'Mains',
      paper: paperNames2022[it.paper],
      questionNumber: it.qNo,
      questionType: 'descriptive',
      questionText: it.stem,
      options: [],
      finalAnswer: 'Descriptive (10 Marks, 150-200 words)',
      answerExplanation: mapped.modelAnswer,
      keyStatus: 'descriptive_mains',
      subject: mapped.subject,
      topic: `${it.section} · ${mapped.subject}`,
      syllabusUnitId: mapped.unitId,
      syllabusUnitTitle: mapped.unitTitle,
      weightage: 'high',
      sourceId: mapped.sourceId,
      sourceChapter: mapped.sourceChapter,
      pdfOrigin: `g1_2022_mains_${it.paper}.pdf`,
      examCrossRefs: mapped.crossRefs,
      overlapNote: `Group-I Mains 2022 descriptive question mapped to 2026 Syllabus (${mapped.unitId}).`,
    }));
  }
  fs.writeFileSync('data/chunks/group1_mains.json', JSON.stringify(g1Mains, null, 2));

  // 2. GROUP-I PRELIMS (2018 & 2022 Final Keys)
  const g1Prelims = [];
  const g1PrelimJobs = [
    { file: 'g1_2018_prelims_p1_final.txt', year: 2018, notif: '27/2018', paper: 'Prelims Paper-I: General Studies', prefix: 'g1-2018-pr1' },
    { file: 'g1_2018_prelims_p2_final.txt', year: 2018, notif: '27/2018', paper: 'Prelims Paper-II: General Aptitude, S&T & CA', prefix: 'g1-2018-pr2' },
    { file: 'g1_2022_prelims_p1_final.txt', year: 2022, notif: '28/2022', paper: 'Prelims Paper-I: General Studies', prefix: 'g1-2022-pr1' },
    { file: 'g1_2022_prelims_p2_final.txt', year: 2022, notif: '28/2022', paper: 'Prelims Paper-II: General Aptitude, S&T & CA', prefix: 'g1-2022-pr2' },
  ];
  for (const job of g1PrelimJobs) {
    const txt = fs.readFileSync(path.join('raw_backup/extracted_text/group1', job.file), 'utf8');
    const parsed = parseCleanBilingualDirectKey(txt);
    for (const it of parsed) {
      const m = classifyPrelimsSubject(it.stem, 'group1');
      g1Prelims.push(makeRecord({
        id: `${job.prefix}-q${String(it.qNo).padStart(3, '0')}`,
        examId: 'group1',
        examName: 'APPSC Group-I Services',
        notificationNo: job.notif,
        year: job.year,
        stage: 'Prelims',
        paper: job.paper,
        questionNumber: it.qNo,
        questionType: 'mcq',
        questionText: it.stem,
        options: it.isDeleted ? ['[Deleted in Official Final Key]'] : [`Final Key Answer: ${it.finalAnswerText}`],
        finalAnswer: it.isDeleted ? 'DELETED' : it.finalAnswerText,
        answerExplanation: it.isDeleted ? `Deleted in APPSC Final Key (${job.file}).` : `Official Final Key: "${it.finalAnswerText}". Reference: ${m.chapter}.`,
        keyStatus: it.isDeleted ? 'deleted_by_appsc' : 'verified_final_key',
        subject: m.subject,
        topic: m.unitTitle,
        syllabusUnitId: m.unitId,
        syllabusUnitTitle: m.unitTitle,
        weightage: job.year >= 2022 ? 'high' : 'medium',
        sourceId: m.sourceId,
        sourceChapter: m.chapter,
        pdfOrigin: job.file.replace('.txt', '.pdf'),
        examCrossRefs: ['group2', 'aswo_bc_welfare'],
        overlapNote: 'Overlaps with Group-II Screening/Mains & Common GSMA.',
      }));
    }
  }
  fs.writeFileSync('data/chunks/group1_prelims.json', JSON.stringify(g1Prelims, null, 2));

  // 3. GROUP-II SCREENING & MAINS (2018 Screening + 2018 Mains P2 AP History/Const & P3 Economy)
  const g2All = [];
  const g2Jobs = [
    { file: 'g2_2018_screening_final.txt', stage: 'Prelims', paper: 'Screening Test: General Studies & Mental Ability', prefix: 'g2-2018-scr', cross: ['group1', 'aswo_bc_welfare'] },
    { file: 'g2_2018_mains_p2_qa.txt', stage: 'Mains', paper: 'Mains Paper-I/II: AP Social History & Indian Constitution', prefix: 'g2-2018-m2', cross: ['group1', 'aswo_bc_welfare'] },
    { file: 'g2_2018_mains_p3_qa.txt', stage: 'Mains', paper: 'Mains Paper-II/III: Planning in India & Indian/AP Economy', prefix: 'g2-2018-m3', cross: ['group1'] },
  ];
  for (const job of g2Jobs) {
    const txt = fs.readFileSync(path.join('raw_backup/extracted_text/group2', job.file), 'utf8');
    const parsed = parseCleanBilingualDirectKey(txt);
    for (const it of parsed) {
      const m = classifyPrelimsSubject(it.stem, 'group2');
      g2All.push(makeRecord({
        id: `${job.prefix}-q${String(it.qNo).padStart(3, '0')}`,
        examId: 'group2',
        examName: 'APPSC Group-II Services',
        notificationNo: '25/2018 (aligned 37/2026)',
        year: 2018,
        stage: job.stage,
        paper: job.paper,
        questionNumber: it.qNo,
        questionType: 'mcq',
        questionText: it.stem,
        options: it.isDeleted ? ['[Deleted in Official Final Key]'] : [`Final Key Answer: ${it.finalAnswerText}`],
        finalAnswer: it.isDeleted ? 'DELETED' : it.finalAnswerText,
        answerExplanation: it.isDeleted ? `Deleted in APPSC Final Key (${job.file}).` : `Official Group-II Final Key: "${it.finalAnswerText}". Reference: ${m.chapter}.`,
        keyStatus: it.isDeleted ? 'deleted_by_appsc' : 'verified_final_key',
        subject: m.subject,
        topic: m.unitTitle,
        syllabusUnitId: m.unitId,
        syllabusUnitTitle: m.unitTitle,
        weightage: job.stage === 'Mains' ? 'high' : 'medium',
        sourceId: m.sourceId,
        sourceChapter: m.chapter,
        pdfOrigin: job.file.replace('.txt', '.pdf'),
        examCrossRefs: job.cross,
        overlapNote: 'Overlaps directly with Group-I Mains/Prelims & ASWO Paper-II/III.',
      }));
    }
  }
  fs.writeFileSync('data/chunks/group2_all.json', JSON.stringify(g2All, null, 2));

  console.log('[g1_g2] Built chunks -> group1_mains:', g1Mains.length, '| group1_prelims:', g1Prelims.length, '| group2_all:', g2All.length);
}

main();
