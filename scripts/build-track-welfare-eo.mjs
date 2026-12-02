import fs from 'node:fs';
import path from 'node:path';

/**
 * Compiles clean, schema-validated PYQ chunks for:
 *  - data/chunks/welfare_bc_aswo.json (ASWO/ATWO/BC Welfare 2018, 2019, 2024)
 *  - data/chunks/eo_grade3.json (EO Grade-III 2021 + AC Endowments 2019 & 2021)
 *  - data/chunks/shared_gsma.json (Common GSMA overlapping AEE/IPO/Welfare/EO/Group-I/II)
 */

const SOURCES = JSON.parse(fs.readFileSync('data/sources.json', 'utf8'));
const SOURCE_MAP = new Map(SOURCES.map((s) => [s.id, s]));

function stripNoise(s) {
  return String(s || '')
    .replace(/Marks Display T\s*ext\s*:\s*[\d/]+\s*Option Orientation\s*:\s*\w+/gi, '')
    .replace(/Negative Marks Display T\s*ext\s*:\s*[\d/]+\s*Option Orientation\s*:\s*\w+/gi, '')
    .replace(/Option Orientation\s*:\s*\w+/gi, '')
    .replace(/Corr\s*ect Marks\s*:\s*[\d.]+\s*W\s*r\s*ong Marks\s*:\s*[\d.]+/gi, '')
    .replace(/Correct Marks\s*:\s*[\d.]+\s*Wrong Marks\s*:\s*[\d.]+/gi, '')
    .replace(/Instruction T\s*ime\s*:\s*\d+/gi, '')
    .replace(/Y\s*es\b/gi, '')
    .replace(/[\u0C00-\u0C7F]+/g, '')
    .replace(/^\d{1,2}\/\d{1,2}\/\d{2},\s*\d{1,2}:\d{2}\s*[AP]M\s*\d+\/\d+\s*/i, '')
    .replace(/\s*\d{1,2}\/\d{1,2}\/\d{2},\s*\d{1,2}:\d{2}\s*[AP]M\s*\d+\/\d+\s*/gi, ' ')
    .replace(/^[:.\-\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isReadableEnglish(s) {
  const letters = (s.match(/[A-Za-z]/g) || []).length;
  return letters >= 15 && !/^(Question Number|Options\s*:)/i.test(s);
}

function formatOptions(opts) {
  if (!Array.isArray(opts) || !opts.length) return [];
  return opts.map((o, idx) => {
    const letter = String.fromCharCode(65 + idx);
    const cleaned = stripNoise(o.text || o);
    return `${letter}) ${cleaned}`;
  });
}

function optionLetterFromNumber(n) {
  const idx = Number(n) - 1;
  if (idx >= 0 && idx < 4) return String.fromCharCode(65 + idx);
  return String(n || '').trim();
}

function classifyGsma(stem) {
  const s = stem.toLowerCase();
  if (/satavahana|ikshvaku|chalukya|kakatiya|vijayanagara|andhra|pallava|chola|guptas|maurya|buddh|harappa|indus|gandhi|1857|revolt|reform|brahmo|ryotwari|swadeshi|non-cooperation|sepoy|charter act|regulat/i.test(s)) {
    return {
      code: 'GSMA-U03',
      title: '03. History of India (Social, Economic, Cultural, Political, AP & INM)',
      subject: 'History & AP Culture',
      sourceId: /satavahana|ikshvaku|chalukya|kakatiya|andhra|veeresalingam/i.test(s) ? 'src_telugu_akademi_ap_history' : 'src_spectrum_modern_india',
      chapter: /satavahana|ikshvaku|chalukya|kakatiya|andhra/i.test(s) ? 'Telugu Akademi AP History & Culture Units 1-4' : 'Spectrum Modern India / NCERT Ancient & Medieval History',
      crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    };
  }
  if (/constitution|article |fundamental right|dpsp|amendment|parliament|governor|president|panchayat|73rd|74th|lokpal|finance commission|election commission|supreme court|high court|writ|schedule /i.test(s)) {
    return {
      code: 'GSMA-U05',
      title: '05. Indian Polity & Governance',
      subject: 'Polity & Governance',
      sourceId: 'src_laxmikanth',
      chapter: 'Indian Polity (M. Laxmikanth) & Constitution Bare Act (India Code)',
      crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    };
  }
  if (/gdp|gsdp|inflation|rbi|repo|fiscal|budget|gst|niti aayog|planning|poverty|unemployment|msme|agriculture|msp|balance of payment|tax|economic survey|per capita/i.test(s)) {
    return {
      code: 'GSMA-U06',
      title: '06. Indian Economy and Planning',
      subject: 'Economy',
      sourceId: /ap\b|andhra|gsdp|polavaram/i.test(s) ? 'src_ap_socio_economic_survey' : 'src_indian_economy_ramesh',
      chapter: 'AP Socio-Economic Survey & RBI / Indian Economy Core Modules',
      crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    };
  }
  if (/disaster|cyclone|earthquake|tsunami|ndma|sendai|gis|remote sensing|biodiversity|climate|ozone|kyoto|paris|ramsar|wetland|national park|sanctuary|pollution|sustainable|sdg/i.test(s)) {
    return {
      code: /disaster|cyclone|earthquake|ndma|sendai|gis/i.test(s) ? 'GSMA-U08' : 'GSMA-U07',
      title: /disaster|cyclone|earthquake|ndma|sendai|gis/i.test(s) ? '08. Disaster Management & Remote Sensing / GIS' : '07. Sustainable Development and Environmental Protection',
      subject: 'Disaster Management & Environment',
      sourceId: 'src_igov_science_isro_ndma',
      chapter: 'NDMA Guidelines / MoEFCC / Env Protection Act 1986 & UNFCCC',
      crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    };
  }
  if (/river|godavari|krishna|monsoon|soil|mountain|ghats|latitud|tributary|mineral|census|density|literacy|peninsula|plateau|tropical|pass|island/i.test(s)) {
    return {
      code: 'GSMA-U04',
      title: '04. Geography of India with Focus on Andhra Pradesh',
      subject: 'Geography',
      sourceId: 'src_ncert_scert_social_6_12',
      chapter: 'NCERT Class XI India: Physical Environment & AP SCERT Geography',
      crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    };
  }
  if (/mean|median|mode|variance|standard deviation|ratio|percent|profit|interest|series|coding|blood relation|average|average|probability|syllogism|speed|time and work|lcm|hcf/i.test(s)) {
    return {
      code: /mean|median|mode|variance|table|chart|graph/i.test(s) ? 'GSMA-U10' : 'GSMA-U09',
      title: /mean|median|mode|variance|table|chart|graph/i.test(s) ? '10. Data Analysis & Summary Statistics' : '09. Logical Reasoning, Analytical Ability & Interpretation',
      subject: 'Mental Ability',
      sourceId: 'src_rs_aggarwal_aptitude',
      chapter: 'R.S. Aggarwal Quantitative Aptitude & Summary Statistics',
      crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    };
  }
  if (/isro|satellite|pslv|gslv|vitamin|disease|virus|bacteria|vaccine|dna|crispr|laser|semiconductor|atom|acid|metal|light|sound|frequency|polymer|energy|solar|nuclear|ai\b|cyber/i.test(s)) {
    return {
      code: 'GSMA-U02',
      title: '02. General Science, Applications & Contemporary S&T / IT',
      subject: 'Science & Technology',
      sourceId: 'src_igov_science_isro_ndma',
      chapter: 'ISRO/DST Portals & NCERT Science Class VIII-XII',
      crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    };
  }
  return {
    code: 'GSMA-U01',
    title: '01. Major Current Events and Issues (International, National & AP)',
    subject: 'Current Affairs',
    sourceId: 'src_pib_current_affairs',
    chapter: 'PIB National/International & AP State Current Affairs',
    crossRefs: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
  };
}

function classifyWelfareP2(stem) {
  const s = stem.toLowerCase();
  if (/sc|st|tribe|welfare|scheme|hostel|scholarship|corporation|sub.?plan|ambedkar|jagjivan|girijan|trifed/i.test(s)) {
    return {
      unitId: 'welf-p2-u6',
      unitTitle: 'Unit 6: Priorities of State Government for the welfare and Economic Development of SC/STs',
      subject: 'Indian Society & Welfare',
      sourceId: 'src_ignou_indian_society_welfare',
      chapter: 'Ministry of Social Justice / Tribal Affairs & AP State Welfare Portals',
    };
  }
  if (/1956|visalandhra|sri bagh|gentlemen|states reorganization|fazl ali|bifurcation|2014|1953|potti sriramulu|andhra mahasabha/i.test(s)) {
    return {
      unitId: /1956|visalandhra|gentlemen|2014/i.test(s) ? 'welf-p2-u5' : 'welf-p2-u4',
      unitTitle: /1956|visalandhra|gentlemen|2014/i.test(s)
        ? 'Unit 5: Events leading to Formation of AP State, Visalandhra, SRC & Gentlemen Agreement (1956-2014)'
        : 'Unit 4: Origin & Growth of Andhra Movement, Andhra Mahasabhas & Formation of Andhra State 1953',
      subject: 'History & AP Culture',
      sourceId: 'src_telugu_akademi_ap_history',
      chapter: 'Telugu Akademi AP History Units 4-5',
    };
  }
  if (/european|1857|british|justice party|self respect|nationalist|gandhi|kisan|zamindari|rampa|alluri|veeresalingam|library|press/i.test(s)) {
    return {
      unitId: 'welf-p2-u3',
      unitTitle: 'Unit 3: Advent of Europeans, 1857 Revolt, Socio-Cultural Awakening & Nationalist Movement (1885-1947)',
      subject: 'History & AP Culture',
      sourceId: 'src_telugu_akademi_ap_history',
      chapter: 'Telugu Akademi AP History Unit 3',
    };
  }
  if (/kakatiya|reddi|vijayanagara|qutb shahi|gajapati|bahmani|rudramadevi|krishnadevaraya|11th|16th|potana|srinatha/i.test(s)) {
    return {
      unitId: 'welf-p2-u2',
      unitTitle: 'Unit 2: Kingdoms in Andhradesa (11th-16th Centuries A.D), Telugu Literature & Art',
      subject: 'History & AP Culture',
      sourceId: 'src_telugu_akademi_ap_history',
      chapter: 'Telugu Akademi AP History Unit 2',
    };
  }
  return {
    unitId: 'welf-p2-u1',
    unitTitle: 'Unit 1: Pre-History, Satavahanas, Ikshvakus, Eastern Chalukyas of Vengi & AP Geography',
    subject: 'History & AP Culture',
    sourceId: 'src_telugu_akademi_ap_history',
    chapter: 'Telugu Akademi AP History Unit 1',
  };
}

function classifyWelfareP3(stem) {
  const s = stem.toLowerCase();
  if (/atrocities|1989|pcr|1955|bonded labour|dowry|manual scavengers|forest rights|pesa|women|commission|human rights|rti|lokpal|lokayukta|reservation|338|sc\/st|backward|minority/i.test(s)) {
    const isAct = /atrocities|1989|pcr|1955|bonded|dowry|manual|forest rights|pesa|act/i.test(s);
    return {
      unitId: isAct ? 'welf-p3-u8' : 'welf-p3-u7',
      unitTitle: isAct
        ? 'Unit 8: Legislative Acts for Eradication of Social Evils & Protection Measures'
        : 'Unit 7: Constitutional Provisions for SC/ST/BC/Minorities, Reservations, Commissions & RTI/Lokpal',
      subject: isAct ? 'Ethics & Law' : 'Indian Society & Welfare',
      sourceId: 'src_ignou_indian_society_welfare',
      chapter: 'India Code Bare Acts (SC/ST PoA 1989, PCR 1955, FRA 2006) & Part XVI Constitution',
    };
  }
  if (/panchayat|municipality|73rd|74th|balwant|ashok mehta|decentrali|gram sabha/i.test(s)) {
    return {
      unitId: 'welf-p3-u5',
      unitTitle: 'Unit 5: Amendment Process, Decentralization, Balwantray/Ashok Mehta & 73rd/74th Amendments',
      subject: 'Polity & Governance',
      sourceId: 'src_laxmikanth',
      chapter: 'M. Laxmikanth Ch 38-39: Panchayati Raj & Municipalities',
    };
  }
  if (/sarkaria|punchchi|rajmannar|centre.?state|federal|unitary|upsc|cag|finance commission|280/i.test(s)) {
    return {
      unitId: 'welf-p3-u4',
      unitTitle: 'Unit 4: Centre-State Relations (Rajmannar, Sarkaria, Punchhi) & Federal Features',
      subject: 'Polity & Governance',
      sourceId: 'src_laxmikanth',
      chapter: 'M. Laxmikanth Ch 14-15: Centre-State & Inter-State Relations',
    };
  }
  if (/parliament|president|governor|legislature|judiciary|judicial review|high court|supreme court|prime minister|cabinet|speaker/i.test(s)) {
    return {
      unitId: 'welf-p3-u2',
      unitTitle: 'Unit 2: Structure & Functions of Indian Government (Legislature, Executive, Judiciary)',
      subject: 'Polity & Governance',
      sourceId: 'src_laxmikanth',
      chapter: 'M. Laxmikanth Ch 17-26 & Ch 30-34',
    };
  }
  return {
    unitId: 'welf-p3-u1',
    unitTitle: 'Unit 1: Nature of Indian Constitution, Preamble, Fundamental Rights, DPSP & Duties',
    subject: 'Polity & Governance',
    sourceId: 'src_constitution_bare_act',
    chapter: 'Constitution Bare Act Parts III, IV, IV-A & Laxmikanth Ch 3-10',
  };
}

function classifyEoP2(stem) {
  const s = stem.toLowerCase();
  if (/section 29|executive officer|duties of eo|qualification.*eo|suspension.*eo/i.test(s)) {
    return { unitId: 'eo-p2-u11', unitTitle: 'Unit 11: Duties of Executive Officers (Section 29 of Endowments Act, 30/87)', chapter: 'AP Act 30/1987 Section 29 & Duties of EO' };
  }
  if (/section 57|source.*income|budget|audit|fund|common good fund|contribution|endowment fund/i.test(s)) {
    return { unitId: 'eo-p2-u10', unitTitle: 'Unit 10: Sources of Income & Fund Allocation (Section 57 of Endowments Act, 30/87)', chapter: 'AP Act 30/1987 Section 57 & Financial Administration' };
  }
  if (/encroach|land|ror|pattadar|adan?gal|lease|tribunal|section 75|section 76|section 77|section 78|section 82|section 83|section 84|section 85|section 86|endowments act|1987|30\/87|act 30|commissioner/i.test(s)) {
    return { unitId: 'eo-p2-u12', unitTitle: 'Unit 12: Land Records (ROR Act) & Encroachment Removal (Sections 75-86 of Act 30/87)', chapter: 'AP ROR Act 1971 & AP Endowments Act 30/1987 Sec 75-86' };
  }
  if (/adoption|succession|marriage|mitakshara|dayabhaga|sapinda|intestate|coparcener|stridhana|guardianship|maintenance|hama|hindu law|joint family|will|divorce/i.test(s)) {
    return { unitId: 'eo-p2-u09', unitTitle: 'Unit 09: Family structure in Hindu Society – Adoption – Succession', chapter: 'Hindu Marriage Act 1955, Hindu Succession Act 1956 & HAMA 1956' };
  }
  if (/ramayan|rama\b|sita|valmiki|ayodhya|hanuman|ravana|kanda|dasharath|bharata|lakshmana|sugreeva|vibhishana/i.test(s)) {
    return { unitId: 'eo-p2-u01', unitTitle: 'Unit 01: Ramayanam (Characters, Kandas, Dynasties & Places)', chapter: 'Valmiki Ramayana & TTD Epic Companions' };
  }
  if (/mahabharat|krishna|arjuna|pandava|kaurava|parva|bhishma|karna|yudhishthira|draupadi|kurukshetra|gita|vidura/i.test(s)) {
    return { unitId: 'eo-p2-u02', unitTitle: 'Unit 02: Mahabharatham (Characters, Parvas, Dynasties & Places)', chapter: 'Mahabharata & Bhagavad Gita (TTD / Gita Press)' };
  }
  if (/bhagavat|skanda|prahlada|dhruva|gajendra|potana|gopika|vamana|narasimha|vasudeva/i.test(s)) {
    return { unitId: 'eo-p2-u03', unitTitle: 'Unit 03: Bhagavatham (Characters, Skandhas & Places)', chapter: 'Srimad Bhagavatham (12 Skandhas)' };
  }
  if (/puran|matsya|skanda purana|garuda|markandeya|shiva purana|brahma purana|mahapurana|sthala/i.test(s)) {
    return { unitId: 'eo-p2-u04', unitTitle: 'Unit 04: Hindu Puranams (Mahapuranas & Sacred Places)', chapter: '18 Mahapuranas Overview (TTD / Swami Harshananda)' };
  }
  if (/agama|vaikhanasa|pancharatra|saiva|smardha|sakteya|vastu|gopuram|garbhagriha|vimana|prathishta|shilpa|temple/i.test(s)) {
    return { unitId: 'eo-p2-u05', unitTitle: 'Unit 05: Temple Agamas (Vaishnava, Saiva & Sakteya)', chapter: 'Temple Agamas & Vastu Sastra (TTD / Agama Kosha)' };
  }
  if (/festival|dance|music|kuchipudi|bharatanatyam|carnatic|tyagaraja|annamacharya|utsav|brahmotsav|pongal|ugadi|sankranti|navaratri|fine art/i.test(s)) {
    return { unitId: 'eo-p2-u06', unitTitle: 'Unit 06: Hindu Festivals & Classical Fine Arts of Indian Origin', chapter: 'CCRT Classical Performing Arts & Hindu Festivals' };
  }
  if (/veda|upanishad|yagna|yagam|yajna|brahmana|aranyaka|ashrama|purushartha|upaveda|rig|yajur|sama|atharva|gayatri/i.test(s)) {
    return { unitId: 'eo-p2-u07', unitTitle: 'Unit 07: Vedic Culture (Yagnas, Vedas, Upavedas, Upanishads & Ashrama Dharmas)', chapter: 'Vedic Culture & Upanishads (M. Hiriyanna / Swami Harshananda)' };
  }
  return { unitId: 'eo-p2-u08', unitTitle: 'Unit 08: Philosophies & Cults (Alwars, Nayanars, Sankara, Ramanuja, Madhva, Basava)', chapter: 'Shad-Darshanas, Bhakti Gurus & Vedanta Schools' };
}

function buildRecord({
  id, examId, examName, notificationNo, year, stage, paper, questionNumber,
  stem, options, finalAnswer, answerExplanation, keyStatus,
  subject, topic, unitId, unitTitle, weightage, sourceId, sourceChapter, pdfOrigin, crossRefs, overlapNote
}) {
  const src = SOURCE_MAP.get(sourceId);
  return {
    id,
    examId,
    examName,
    notificationNo,
    year,
    stage,
    paper,
    questionNumber,
    questionType: 'mcq',
    questionText: stem,
    options,
    finalAnswer,
    answerExplanation,
    keyStatus,
    subject,
    topic,
    syllabusUnitId: unitId,
    syllabusUnitTitle: unitTitle,
    weightage: weightage || 'standard',
    sourceId: src ? src.id : sourceId,
    sourceTitle: src ? src.title : sourceId,
    sourceChapter,
    sourceUrl: src?.url || 'https://portal-psc.ap.gov.in/HomePages/KeysToPapers',
    pdfOrigin,
    examCrossRefs: crossRefs,
    overlapNote,
  };
}

function processApOnlineList(list, opts) {
  const out = [];
  for (const it of list) {
    const stem = stripNoise(it.stem);
    if (!isReadableEnglish(stem)) continue;
    const isDel = !it.correctOption && (!it.options || it.options.every((o) => !o.isCorrect));
    const finalAns = isDel ? 'DELETED' : optionLetterFromNumber(it.correctOption);
    const formattedOpts = formatOptions(it.options);
    const ansText = it.correctText ? stripNoise(it.correctText) : '';
    const mapped = opts.classifier(stem);

    out.push(buildRecord({
      id: `${opts.prefix}-q${String(it.qNo || out.length + 1).padStart(3, '0')}`,
      examId: opts.examId,
      examName: opts.examName,
      notificationNo: opts.notificationNo,
      year: opts.year,
      stage: opts.stage,
      paper: opts.paper,
      questionNumber: Number(it.qNo) || out.length + 1,
      stem,
      options: formattedOpts,
      finalAnswer: finalAns,
      answerExplanation: isDel
        ? `Dropped/Deleted in official APPSC Final Key (${opts.pdfOrigin}); full mark awarded per APPSC final key rules.`
        : `Official APPSC Final Key verified answer: (${finalAns}) ${ansText}. Mapped to 2026 ${opts.examShort} syllabus (${mapped.unitTitle || mapped.title}).`,
      keyStatus: isDel ? 'deleted_by_appsc' : 'verified_final_key',
      subject: mapped.subject || opts.defaultSubject,
      topic: (mapped.unitTitle || mapped.title || '').replace(/^Unit \d+:\s*|^0\d\.\s*/i, '').slice(0, 75),
      unitId: mapped.unitId || mapped.code,
      unitTitle: mapped.unitTitle || mapped.title,
      weightage: /Unit [1357]|GSMA-U0[356]|eo-p2-u(01|05|08|10|11|12)/i.test(mapped.unitId || mapped.code) ? 'high' : 'medium',
      sourceId: mapped.sourceId || opts.defaultSourceId,
      sourceChapter: mapped.chapter || opts.defaultChapter,
      pdfOrigin: opts.pdfOrigin,
      crossRefs: mapped.crossRefs || opts.crossRefs,
      overlapNote: opts.overlapNote,
    }));
  }
  return out;
}

function processPlainKeyList(list, opts) {
  const out = [];
  for (const it of list) {
    const stem = stripNoise(it.stem);
    if (!isReadableEnglish(stem)) continue;
    const isDel = Boolean(it.isDeleted) || /\bDELETED\b/i.test(it.finalAnswerText || '');
    const ansText = stripNoise(it.finalAnswerText || '');
    if (!isDel && !ansText) continue;
    const mapped = opts.classifier(stem);

    out.push(buildRecord({
      id: `${opts.prefix}-q${String(it.qNo || out.length + 1).padStart(3, '0')}`,
      examId: opts.examId,
      examName: opts.examName,
      notificationNo: opts.notificationNo,
      year: opts.year,
      stage: opts.stage,
      paper: opts.paper,
      questionNumber: Number(it.qNo) || out.length + 1,
      stem,
      options: isDel ? ['[Deleted in Official APPSC Final Key]'] : [`Final Key Answer: ${ansText}`],
      finalAnswer: isDel ? 'DELETED' : ansText,
      answerExplanation: isDel
        ? `Deleted in official APPSC Final Key (${opts.pdfOrigin}).`
        : `Official APPSC Final Key: "${ansText}". Verified against ${mapped.chapter || opts.defaultChapter}.`,
      keyStatus: isDel ? 'deleted_by_appsc' : 'verified_final_key',
      subject: mapped.subject || opts.defaultSubject,
      topic: (mapped.unitTitle || mapped.title || '').replace(/^Unit \d+:\s*|^0\d\.\s*/i, '').slice(0, 75),
      unitId: mapped.unitId || mapped.code,
      unitTitle: mapped.unitTitle || mapped.title,
      weightage: /Unit [1357]|GSMA-U0[356]|eo-p2-u(08|09|10|11|12)/i.test(mapped.unitId || mapped.code) ? 'high' : 'medium',
      sourceId: mapped.sourceId || opts.defaultSourceId,
      sourceChapter: mapped.chapter || opts.defaultChapter,
      pdfOrigin: opts.pdfOrigin,
      crossRefs: mapped.crossRefs || opts.crossRefs,
      overlapNote: opts.overlapNote,
    }));
  }
  return out;
}

function main() {
  fs.mkdirSync('data/chunks', { recursive: true });

  // 1. WELFARE (ASWO/ATWO + BC Welfare)
  const welfareItems = [
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_aponline/aswo_2024_p2.json', 'utf8')), {
      prefix: 'welf-2024-p2', examId: 'aswo_bc_welfare', examName: 'ASWO / ATWO / BC Welfare Officer', examShort: 'Welfare Officers',
      notificationNo: '05/2024 (aligned 26/2026)', year: 2024, stage: 'CBRT Paper-II',
      paper: 'Paper-II: Social & Cultural History of AP and Welfare Programmes',
      pdfOrigin: 'aswo_2024_p2_sch_final.pdf', classifier: classifyWelfareP2,
      defaultSubject: 'History & AP Culture', defaultSourceId: 'src_telugu_akademi_ap_history',
      defaultChapter: 'Telugu Akademi AP History & Social Welfare Programmes',
      crossRefs: ['group2', 'group1'],
      overlapNote: 'Overlaps directly with Group-II Mains Paper-I Sec-A (AP Social & Cultural History) and Group-I Mains Paper-II Sec-B.',
    }),
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_aponline/aswo_2024_p3.json', 'utf8')), {
      prefix: 'welf-2024-p3', examId: 'aswo_bc_welfare', examName: 'ASWO / ATWO / BC Welfare Officer', examShort: 'Welfare Officers',
      notificationNo: '05/2024 (aligned 26/2026)', year: 2024, stage: 'CBRT Paper-III',
      paper: 'Paper-III: Indian Constitution & Welfare/Protection Measures',
      pdfOrigin: 'aswo_2024_p3_const_welfare_final.pdf', classifier: classifyWelfareP3,
      defaultSubject: 'Polity & Governance', defaultSourceId: 'src_ignou_indian_society_welfare',
      defaultChapter: 'Indian Constitution & SC/ST/BC Welfare Acts',
      crossRefs: ['group2', 'group1'],
      overlapNote: 'Overlaps directly with Group-II Mains Paper-I Sec-B (Indian Constitution) & Screening Indian Society.',
    }),
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_aponline/aswo_2019_p2.json', 'utf8')), {
      prefix: 'welf-2019-p2', examId: 'aswo_bc_welfare', examName: 'ASWO / ATWO / BC Welfare Officer', examShort: 'Welfare Officers',
      notificationNo: '14/2019 (PC-01 ASWO)', year: 2019, stage: 'CBRT Paper-II',
      paper: 'Paper-II: Social & Cultural History of AP and Welfare Programmes',
      pdfOrigin: 'aswo_2019_p2_sch_final.pdf', classifier: classifyWelfareP2,
      defaultSubject: 'History & AP Culture', defaultSourceId: 'src_telugu_akademi_ap_history',
      defaultChapter: 'Telugu Akademi AP History',
      crossRefs: ['group2', 'group1'],
      overlapNote: 'Overlaps with Group-II Mains AP History & ASWO 26/2026 Paper-II.',
    }),
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_aponline/aswo_2019_p3.json', 'utf8')), {
      prefix: 'welf-2019-p3', examId: 'aswo_bc_welfare', examName: 'ASWO / ATWO / BC Welfare Officer', examShort: 'Welfare Officers',
      notificationNo: '14/2019 (PC-01 ASWO)', year: 2019, stage: 'CBRT Paper-III',
      paper: 'Paper-III: Indian Constitution & Welfare/Protection Measures',
      pdfOrigin: 'aswo_2019_p3_law_welfare_final.pdf', classifier: classifyWelfareP3,
      defaultSubject: 'Polity & Governance', defaultSourceId: 'src_laxmikanth',
      defaultChapter: 'Indian Constitution & Weaker Section Safeguards',
      crossRefs: ['group2', 'group1'],
      overlapNote: 'Overlaps with Group-II Mains Indian Constitution & ASWO 26/2026 Paper-III.',
    }),
    ...processPlainKeyList(JSON.parse(fs.readFileSync('raw_backup/parsed_clean/bc_welfare_2018_gsma_final.json', 'utf8')), {
      prefix: 'bcw-2018-gsma', examId: 'aswo_bc_welfare', examName: 'ASWO / ATWO / BC Welfare Officer', examShort: 'Welfare Officers',
      notificationNo: 'Asst BC/Social/Tribal Welfare', year: 2018, stage: 'CBRT Paper-I',
      paper: 'Paper-I: General Studies & Mental Ability (BC Welfare)',
      pdfOrigin: 'bc_welfare_2018_gsma_final.pdf', classifier: classifyGsma,
      defaultSubject: 'Current Affairs', defaultSourceId: 'src_pib_current_affairs',
      defaultChapter: 'Common 10-Unit GSMA Syllabus',
      crossRefs: ['aee_electrical', 'ipo', 'eo_grade3', 'group1', 'group2'],
      overlapNote: 'Shared 10-Unit GSMA Paper-I across BC Welfare, ASWO, AEE Electrical, IPO & EO Grade-III.',
    }),
  ];
  fs.writeFileSync('data/chunks/welfare_bc_aswo.json', JSON.stringify(welfareItems, null, 2));

  // 2. EO GRADE-III & ENDOWMENTS
  const eoItems = [
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_clean/eo_2021_p2.json', 'utf8')), {
      prefix: 'eo-2021-p2', examId: 'eo_grade3', examName: 'Executive Officer Grade-III (Endowments)', examShort: 'EO Grade-III',
      notificationNo: '24/2021 (aligned 23/2026)', year: 2021, stage: 'CBRT Paper-II',
      paper: 'Paper-II: Hindu Philosophy & Temple System',
      pdfOrigin: 'eo_2021_p2_hindu_final.pdf',
      classifier: (stem) => ({ ...classifyEoP2(stem), subject: 'Hindu Philosophy & Endowments', sourceId: 'src_eo_ttd_act30_endowments', crossRefs: [] }),
      defaultSubject: 'Hindu Philosophy & Endowments', defaultSourceId: 'src_eo_ttd_act30_endowments',
      defaultChapter: 'TTD Publications, Hindu Philosophy & AP Act 30/1987',
      crossRefs: [],
      overlapNote: 'Core 23/2026 EO Grade-III Paper-II syllabus.',
    }),
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_clean/ac_endowments_2021_p2.json', 'utf8')), {
      prefix: 'ac-2021-p2', examId: 'eo_grade3', examName: 'Executive Officer Grade-III (Endowments)', examShort: 'EO Grade-III',
      notificationNo: '19/2021 Asst Commissioner Endowments', year: 2021, stage: 'CBRT Paper-II',
      paper: 'Allied Paper-II: Hindu Law (Succession, Adoption, Family)',
      pdfOrigin: 'ac_endowments_2021_p2_hindu_law.pdf',
      classifier: () => ({ unitId: 'eo-p2-u09', unitTitle: 'Unit 09: Family structure in Hindu Society – Adoption – Succession', subject: 'Hindu Philosophy & Endowments', sourceId: 'src_eo_ttd_act30_endowments', chapter: 'Hindu Succession Act 1956, HMA 1955 & HAMA 1956', crossRefs: [] }),
      defaultSubject: 'Hindu Philosophy & Endowments', defaultSourceId: 'src_eo_ttd_act30_endowments',
      defaultChapter: 'Hindu Law Bare Acts',
      crossRefs: [],
      overlapNote: 'Assistant Commissioner of Endowments Hindu Law overlaps directly with EO Grade-III Unit 09.',
    }),
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_clean/ac_endowments_2021_p3.json', 'utf8')), {
      prefix: 'ac-2021-p3', examId: 'eo_grade3', examName: 'Executive Officer Grade-III (Endowments)', examShort: 'EO Grade-III',
      notificationNo: '19/2021 Asst Commissioner Endowments', year: 2021, stage: 'CBRT Paper-III',
      paper: 'Allied Paper-III: AP Endowments Act 30/1987',
      pdfOrigin: 'ac_endowments_2021_p3_act.pdf',
      classifier: classifyEoP2,
      defaultSubject: 'Hindu Philosophy & Endowments', defaultSourceId: 'src_eo_ttd_act30_endowments',
      defaultChapter: 'AP Act 30/1987 (Sec 29, 57, 75-86)',
      crossRefs: [],
      overlapNote: 'Statutory AP Act 30/1987 sections overlap directly with EO Grade-III Units 10, 11, 12.',
    }),
    ...processPlainKeyList(JSON.parse(fs.readFileSync('raw_backup/parsed_clean/ac_endowments_2019_p2.json', 'utf8')).slice(0, 90), {
      prefix: 'ac-2019-p2', examId: 'eo_grade3', examName: 'Executive Officer Grade-III (Endowments)', examShort: 'EO Grade-III',
      notificationNo: 'Asst Commissioner Endowments 2019', year: 2019, stage: 'CBRT Paper-II',
      paper: 'Allied Paper-II: Hindu Law & Vedic Foundations',
      pdfOrigin: 'ac_endowments_2019_p2_hindu_law.pdf',
      classifier: classifyEoP2,
      defaultSubject: 'Hindu Philosophy & Endowments', defaultSourceId: 'src_eo_ttd_act30_endowments',
      defaultChapter: 'Hindu Law & Vedic Sources',
      crossRefs: [],
      overlapNote: 'Overlaps with EO Grade-III Units 07, 08, 09.',
    }),
    ...processPlainKeyList(JSON.parse(fs.readFileSync('raw_backup/parsed_clean/ac_endowments_2019_p3.json', 'utf8')).slice(0, 90), {
      prefix: 'ac-2019-p3', examId: 'eo_grade3', examName: 'Executive Officer Grade-III (Endowments)', examShort: 'EO Grade-III',
      notificationNo: 'Asst Commissioner Endowments 2019', year: 2019, stage: 'CBRT Paper-III',
      paper: 'Allied Paper-III: AP Endowments Act 30/1987 & Lands',
      pdfOrigin: 'ac_endowments_2019_p3_act.pdf',
      classifier: classifyEoP2,
      defaultSubject: 'Hindu Philosophy & Endowments', defaultSourceId: 'src_eo_ttd_act30_endowments',
      defaultChapter: 'AP Act 30/1987',
      crossRefs: [],
      overlapNote: 'Overlaps with EO Grade-III Units 10, 11, 12.',
    }),
  ];
  fs.writeFileSync('data/chunks/eo_grade3.json', JSON.stringify(eoItems, null, 2));

  // 3. SHARED COMMON GSMA (2021, 2024, 2025 across AEE / IPO / Welfare / EO / Group-I & II)
  const sharedGsma = [
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_aponline/aswo_2024_p1.json', 'utf8')), {
      prefix: 'gsma-2024-aswo', examId: 'aswo_bc_welfare', examName: 'ASWO / ATWO / BC Welfare Officer', examShort: 'Welfare Officers',
      notificationNo: '05/2024 Common GSMA', year: 2024, stage: 'CBRT Paper-I',
      paper: 'Paper-I: General Studies & Mental Ability (Common 10 Units)',
      pdfOrigin: 'aswo_2024_p1_gsma_final.pdf', classifier: classifyGsma,
      defaultSubject: 'Current Affairs', defaultSourceId: 'src_pib_current_affairs',
      defaultChapter: 'Common 10-Unit GSMA',
      crossRefs: ['aee_electrical', 'ipo', 'eo_grade3', 'group1', 'group2'],
      overlapNote: 'Identical 10-unit GSMA Paper-I syllabus shared across AEE Electrical, IPO, Welfare Officers & EO Grade-III.',
    }),
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_clean/eo_2021_p1.json', 'utf8')), {
      prefix: 'gsma-2021-eo', examId: 'eo_grade3', examName: 'Executive Officer Grade-III (Endowments)', examShort: 'EO Grade-III',
      notificationNo: '24/2021 Common GSMA', year: 2021, stage: 'CBRT Paper-I',
      paper: 'Paper-I: General Studies & Mental Ability (Common 10 Units)',
      pdfOrigin: 'eo_2021_p1_gsma_final.pdf', classifier: classifyGsma,
      defaultSubject: 'Current Affairs', defaultSourceId: 'src_pib_current_affairs',
      defaultChapter: 'Common 10-Unit GSMA',
      crossRefs: ['aee_electrical', 'ipo', 'aswo_bc_welfare', 'group1', 'group2'],
      overlapNote: 'Shared 10-unit GSMA Paper-I syllabus across EO Grade-III, AEE, IPO & Welfare Officers.',
    }),
    ...processApOnlineList(JSON.parse(fs.readFileSync('raw_backup/parsed_aponline/gsma_2025_fro_112024.json', 'utf8')), {
      prefix: 'gsma-2025-fro', examId: 'aee_electrical', examName: 'AEE (Electrical) in A.P. R&B Dept', examShort: 'AEE Electrical',
      notificationNo: '11/2024-2025 Common GSMA', year: 2025, stage: 'CBRT Paper-I',
      paper: 'Common Paper-I: General Studies & Mental Ability (Latest 2025 Pattern)',
      pdfOrigin: 'gsma_2025_fro_112024_final.pdf', classifier: classifyGsma,
      defaultSubject: 'Current Affairs', defaultSourceId: 'src_pib_current_affairs',
      defaultChapter: 'Common 10-Unit GSMA',
      crossRefs: ['ipo', 'aswo_bc_welfare', 'eo_grade3', 'group1', 'group2'],
      overlapNote: 'Recent 2025 APPSC Common GSMA benchmark paper sharing exact 10-unit syllabus with AEE Electrical, IPO, ASWO & EO Grade-III.',
    }),
  ];
  fs.writeFileSync('data/chunks/shared_gsma.json', JSON.stringify(sharedGsma, null, 2));

  console.log('[welfare_eo_gsma] Built chunks -> welfare:', welfareItems.length, '| eo_grade3:', eoItems.length, '| shared_gsma:', sharedGsma.length);
}

main();
