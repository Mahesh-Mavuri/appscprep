import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderOpen,
  GraduationCap,
  Layers,
} from 'lucide-react';
import {
  EXAMS,
  resolveReferenceUrls,
} from '../lib/constants';
import { getBookPlanForSubject } from '../data/subjectBookPlans';

/**
 * Step 0 Domain Prerequisites & Foundation Concepts per Subject.
 * Ensures foundational mental models, formulas, timelines, and statutory basics
 * are mastered before diving into specialized APPSC syllabus clauses and PYQs.
 */
const BASICS_MODULES = [
  {
    id: 'BASIC-EEE-FOUNDATIONS',
    examIds: ['aee_electrical'],
    subject: 'Electrical Engineering',
    title: 'AEE Electrical Prerequisites (Before Machines, Power Systems & Control)',
    badge: 'Core Technical Prerequisite',
    sourceId: 'src_nptel_eee_aee',
    paperbackGuide: 'NCERT Cl-12 Physics Pt-1 Ch 1–7 -> then B.L. Theraja Vol I & Sadiku Ch 1–6',
    prerequisites: [
      'Complex Phasor Algebra (j-operator, rectangular <-> polar conversion, complex power S = P + jQ, power factor cos φ)',
      'DC & AC Circuit Laws: KVL, KCL, Nodal/Mesh equations, Star–Delta transformation, Thevenin/Norton/Maximum Power Transfer',
      'Per-Unit (pu) System scaling & Base Impedance change formula before solving Power System Faults/Load Flow',
      "Faraday's Law (e = -N dΦ/dt), Lenz's Law, MMF = NI, Reluctance = l/(μA), Magnetic–Electric circuit analogy",
      'Symmetrical Components operator a = 1∠120° (1 + a + a² = 0) & Balanced 3-Phase Line vs Phase relations (V_L = √3 V_ph)',
      'Laplace Transform pairs (step, ramp, exponential, derivative sF(s), final/initial value theorems) for Control Systems',
    ],
    formulaQuickCheck: 'Z_pu,new = Z_pu,old × (kV_old / kV_new)² × (MVA_new / MVA_old) | 3φ Power P = √3 V_L I_L cos φ',
  },
  {
    id: 'BASIC-IPO-FOUNDATIONS',
    examIds: ['ipo'],
    subject: 'Applied Science & Engg (IPO)',
    title: 'IPO Diploma Science, Quantitative & CS Prerequisites',
    badge: 'Applied Science & Tech Prerequisite',
    sourceId: 'src_ipo_nptel_management_ncert',
    paperbackGuide: 'NCERT Cl-11 Physics Pt-1, Cl-11/12 Chemistry, Cl-12 Business Studies Ch 1–4 & Cl-12 CS -> then O.P. Khanna',
    prerequisites: [
      'SI Units, Dimensions & Scalars vs Vectors, Newton Laws & Normal Reaction before Friction/Kinematics',
      'Mole Concept, Molarity/Normality, pH scale, Faraday Electrolysis Laws & Galvanic Corrosion basics before Applied Chemistry',
      'Ratios, Logarithms, Quadratic Equations, Basic Trigonometry & Matrices before Engineering Math',
      'Fixed vs Variable Cost, Contribution Margin & Break-Even Point (BEP = FC / (P - VC)) before Work Study & SQC',
      'Binary/Hex conversions, Logic Gates (AND/OR/NAND/NOR/XOR), OSI 7-layer model & Primary/Foreign Keys before DBMS/SQL',
    ],
    formulaQuickCheck: 'EOQ = √(2DS / H) | Efficiency = Output / Input | pH = -log[H⁺]',
  },
  {
    id: 'BASIC-POLITY-CONSTITUTION',
    examIds: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    subject: 'Polity & Governance',
    title: 'Constitution Structural Map (Before Articles, Amendments & Commissions)',
    badge: 'Shared GSMA & Mains Prerequisite',
    sourceId: 'src_laxmikanth',
    paperbackGuide: 'NCERT Cl-11 "Indian Constitution at Work" (All 10 Ch) -> then M. Laxmikanth Parts I–V',
    prerequisites: [
      'Separation of Powers: Executive (Union/State) vs Legislature (Lok Sabha/Rajya Sabha & Vidhan Sabha/Parishad) vs Integrated Judiciary',
      'Constitutional vs Statutory vs Executive bodies distinction (Art-backed vs Act-backed vs Cabinet-resolution)',
      'The 3 Types of Majorities in Parliament (Simple, Absolute, Effective, Special under Art 368 vs Art 249/61)',
      'Parallel Article Mapping: Union Parliament (Art 79–122) vs State Legislature (Art 168–212); President (Art 52–78) vs Governor (Art 153–167)',
      'Schedules I–XII one-line anchors (esp. V Tribal, VI NE Tribal, VII 3 Lists, VIII 22 Languages, X Anti-Defection, XI Panchayats, XII ULBs)',
    ],
    formulaQuickCheck: 'Art 12-35 FRs -> Art 36-51 DPSP -> Art 51A Duties -> Art 32/226 Writs -> Art 368 Amendment',
  },
  {
    id: 'BASIC-ECONOMY-MACRO',
    examIds: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    subject: 'Economy',
    title: 'Macroeconomics & Public Finance Fundamentals (Before Surveys & Budgets)',
    badge: 'Economy Foundation',
    sourceId: 'src_indian_economy_ramesh',
    paperbackGuide: 'NCERT Cl-11 "Indian Economic Development" + Cl-12 "Introductory Macroeconomics" Ch 2–5 -> then Surveys',
    prerequisites: [
      'National Income Identities: GDP vs GNP (Net Factor Income from Abroad), Market Price vs Factor Cost (Indirect Taxes - Subsidies), Nominal vs Real',
      'Inflation Mechanics: WPI vs CPI (Headline vs Core), Demand-Pull vs Cost-Push, Phillips Curve trade-off',
      'RBI Monetary Tools: Quantitative (Repo, Reverse Repo, SDF, MSF, CRR, SLR, OMO) vs Qualitative (Moral Suasion, LTV)',
      'Budget Deficit Hierarchy: Revenue Deficit vs Effective Revenue Deficit vs Fiscal Deficit vs Primary Deficit (Fiscal - Interest)',
      'Balance of Payments: Current Account (Trade + Invisibles/Remittances) vs Capital Account (FDI, FPI, ECB)',
    ],
    formulaQuickCheck: 'GNP = GDP + NFIA | Primary Deficit = Fiscal Deficit - Interest Payments | GDP Deflator = (Nominal/Real)×100',
  },
  {
    id: 'BASIC-HISTORY-TIMELINE',
    examIds: ['group1', 'group2', 'aswo_bc_welfare', 'aee_electrical', 'ipo', 'eo_grade3'],
    subject: 'History & AP Culture',
    title: 'Chronological Spine & Epigraphy Basics (India + Andhra Pradesh)',
    badge: 'History Timeline Anchor',
    sourceId: 'src_telugu_akademi_ap_history',
    paperbackGuide: 'NCERT Cl-6 Exploring Society + Romila Thapar Early India + APSCHE "AP History" -> then Spectrum Modern India',
    prerequisites: [
      'Ancient-to-Modern Chronological Spine: IVC (2600 BCE) -> Vedic -> Mahajanapadas (600 BCE) -> Mauryas -> Satavahanas -> Ikshvakus -> Guptas/Vishnukundins -> Kanauj/Tripartite -> Eastern Chalukyas -> Kakatiyas -> Vijayanagara -> Mughals/Qutb Shahis -> 1857 -> 1885–1947',
      'Source Terminology: Prasasti (eulogy), Copper-plate charters (Tamra-sasana), Rock/Pillar Edicts, Stupa/Chaitya/Vihara Buddhist terms',
      'British Revenue Systems Anchor: Permanent Settlement (Cornwallis 1793, Bengal/Coastal Northern Circars), Ryotwari (Munro, Rayalaseema/Madras), Mahalwari',
      'INC & Andhra Movement Anchors: Vandemataram (1905) -> Andhra Mahasabha (1913 Bapatla) -> Sri Bagh Pact (1937) -> Andhra State (1 Oct 1953) -> AP (1 Nov 1956)',
    ],
    formulaQuickCheck: 'Dyna -> Capital -> Founder -> Key Inscription -> Court Poet (Master Sheet Format)',
  },
  {
    id: 'BASIC-EO-HINDU-ACT',
    examIds: ['eo_grade3'],
    subject: 'Hindu Philosophy & Endowments',
    title: 'EO Grade-III Scripture Structure & Legal Terminology Basics',
    badge: 'EO Core Prerequisite',
    sourceId: 'src_eo_ttd_act30_endowments',
    paperbackGuide: 'CCRT Heritage Archive + India Code AP Endowments Act 30/1987 Bare Act (Sections 1–2 definitions first)',
    prerequisites: [
      '4-Fold Vedic Text Structure: Rig, Yajur, Sama, Atharva — each split into Samhita, Brahmana, Aranyaka, Upanishad (Vedanta)',
      '6 Shadanga (Vedangas): Siksha, Chandas, Vyakarana, Nirukta, Jyotisha, Kalpa',
      '6 Orthodox Darshanas (Nyaya, Vaisheshika, Sankhya, Yoga, Purva Mimamsa, Uttara Mimamsa/Advaita-Visishtadvaita-Dvaita) vs 3 Nastika (Charvaka, Jain, Buddhist)',
      'Itihasa & Purana Counts: Ramayana (7 Kandas, 24k slokas), Mahabharata (18 Parvas), Bhagavata Purana (12 Skandhas), 18 Mahapuranas',
      'Temple Anatomy & Agama Distinction: Nagara vs Dravida vs Vesara (Garbhagriha, Antarala, Mandapa, Vimana, Gopuram) + Vaikhanasa vs Pancharatra vs Shaiva',
      'AP Act 30/1987 Section 2 Core Definitions: Charitable Institution, Religious Institution, Hereditary Trustee, Math, Dharmadayam, Executive Officer',
    ],
    formulaQuickCheck: 'Vedas(4) -> Upanishads/Darshanas(6) -> Kandas(7)/Parvas(18)/Mahapuranas(18) -> Act 30/1987 Sec 2 & 29',
  },
  {
    id: 'BASIC-WELFARE-SOCIETY',
    examIds: ['group1', 'group2', 'aswo_bc_welfare'],
    subject: 'Indian Society & Welfare',
    title: 'Sociology Terms & Constitutional Safeguard Framework',
    badge: 'ASWO / Group-II Society Prerequisite',
    sourceId: 'src_ignou_indian_society_welfare',
    paperbackGuide: 'NCERT Cl-12 "Indian Society" & "Social Change and Development" + Indian Society Notes.pdf -> then Bare Acts',
    prerequisites: [
      'Core Sociological Definitions: Caste (Varna vs Jati, Sanskritization, Dominant Caste), Kinship (Agnate/Cognate), Endogamy vs Exogamy, Secularism vs Communalism',
      'Constitutional Articles Cluster for Weaker Sections: Art 15(4)(5)(6), Art 16(4)(4A)(4B), Art 17 (Untouchability), Art 46 (SC/ST/Weaker educational/economic care), Art 330–342A (Reserved seats & NCSC/NCST/NCBC)',
      'Distinction between Constitutional Commissions (NCSC 338, NCST 338A, NCBC 338B) vs Statutory Commissions (NCW, NHRC, NCPCR)',
      'Act Enactment Timeline: Untouchability/PCR Act (1955) -> Dowry Prohibition (1961) -> SC/ST PoA Act (1989, rules 1995, amended 2015/2018) -> PESA (1996) -> Forest Rights Act (2006)',
    ],
    formulaQuickCheck: 'Art 17 -> PCR 1955 | Art 46/338 -> NCSC 338 / NCST 338A (89th Am) / NCBC 338B (102nd Am)',
  },
  {
    id: 'BASIC-SCI-GEO-APT',
    examIds: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    subject: 'Science, Geography & Data/Aptitude',
    title: 'GIS/Orbits, Disaster Cycle, Ecology & Fast Calculation Foundations',
    badge: 'Prelims Paper-II & GSMA Prerequisite',
    sourceId: 'src_igov_science_isro_ndma',
    paperbackGuide: 'NCERT Cl-10 Science + Cl-11 India Physical Environment + R.S. Aggarwal (First 6 Chapters)',
    prerequisites: [
      'Earth Grid & Climate Basics: 82°30′E IST meridian, Tropic of Cancer (8 States), SW vs NE Monsoon winds, El-Nino / La-Nina / IOD',
      'Sendai Framework & Disaster Cycle: Mitigation/Preparedness (Pre) -> Response (During) -> Relief/Rehab/Recovery (Post); NDMA chaired by PM, SDMA by CM',
      'ISRO Orbit Primer: LEO/Sun-Synchronous (Remote Sensing IRS/Cartosat via PSLV) vs GTO/GEO (Communication INSAT/GSAT via GSLV/LVM3)',
      'Biotech & Ecology Basics: DNA vs RNA, CRISPR-Cas9 gene editing, Food Web Trophic Levels (10% energy rule), National Park vs Sanctuary vs Biosphere Reserve',
      'Quantitative Speed Base: Fraction-to-% table (1/2 = 50% down to 1/16 = 6.25%), Squares (1–30), Cubes (1–15), Mean/Median/Mode/Variance',
    ],
    formulaQuickCheck: 'Mean x̄ = Σx/n | Variance = Σx²/n - (x̄)² | 10% Trophic Energy Law | PSLV (LEO/SSO) vs LVM3 (GTO/GEO)',
  },
];

export default function BasicsView({
  sources = [],
  progress = { completedUnits: [] },
  driveConfig = {},
  onToggleUnitCompleted,
  onExploreSubject,
}) {
  const [selectedExam, setSelectedExam] = useState('all');

  const completedSet = useMemo(
    () => new Set(progress?.completedUnits || []),
    [progress?.completedUnits]
  );

  const sourceById = useMemo(
    () => new Map((sources || []).map((s) => [s.id, s])),
    [sources]
  );

  const visibleModules = useMemo(() => {
    if (selectedExam === 'all') return BASICS_MODULES;
    return BASICS_MODULES.filter((m) => m.examIds.includes(selectedExam));
  }, [selectedExam]);

  const doneCount = useMemo(
    () => visibleModules.filter((m) => completedSet.has(m.id)).length,
    [visibleModules, completedSet]
  );

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">
            Step 0 &mdash; Subject Basics &amp; Prerequisites
          </h2>
          <p className="section-subtitle">
            Build foundational concepts, formulas, timelines, and statutory definitions BEFORE diving into granular syllabus clauses, specialized textbooks, or PYQs.
          </p>
        </div>

        <div
          className="card card-pad"
          style={{ minWidth: 210, padding: '10px 14px' }}
        >
          <div className="xs muted" style={{ fontWeight: 700, textTransform: 'uppercase' }}>
            Foundation Readiness
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
            <strong style={{ fontSize: '1.15rem', color: 'var(--primary)' }}>
              {visibleModules.length ? Math.round((doneCount / visibleModules.length) * 100) : 0}%
            </strong>
            <span className="xs muted">
              {doneCount} / {visibleModules.length} core baselines ready
            </span>
          </div>
        </div>
      </div>

      {/* Exam Filter Pills */}
      <div className="tabs-scroll" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`tab-btn ${selectedExam === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedExam('all')}
        >
          All Exams ({BASICS_MODULES.length} Modules)
        </button>
        {EXAMS.map((ex) => (
          <button
            key={ex.id}
            type="button"
            className={`tab-btn ${selectedExam === ex.id ? 'active' : ''}`}
            onClick={() => setSelectedExam(ex.id)}
          >
            {ex.shortName}
          </button>
        ))}
      </div>

      {/* Prerequisite Module Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {visibleModules.map((mod) => {
          const isReady = completedSet.has(mod.id);
          const src = sourceById.get(mod.sourceId);
          const resolved = src ? resolveReferenceUrls(src, driveConfig) : null;
          const bookPlan = getBookPlanForSubject(mod.subject);
          const freeResList = Array.isArray(src?.freeLearningResources) ? src.freeLearningResources : [];
          const chapterLinks = Array.isArray(src?.chapterLinks) ? src.chapterLinks : [];

          return (
            <article
              key={mod.id}
              className="card card-pad"
              style={{
                borderColor: isReady ? 'var(--success)' : undefined,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 10,
                }}
              >
                <div style={{ flex: '1 1 280px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                    <span className="badge badge-primary">
                      <GraduationCap size={11} />
                      {mod.badge}
                    </span>
                    <span className="badge">{mod.subject}</span>
                    {bookPlan?.driveFolder && (
                      <span className="badge badge-success">
                        <FolderOpen size={11} />
                        Drive: {bookPlan.driveFolder}
                      </span>
                    )}
                  </div>
                  <h3 style={{ margin: '2px 0', fontSize: '1.04rem' }}>
                    <button
                      type="button"
                      onClick={() => onExploreSubject?.(mod.examIds[0], mod.subject)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        margin: 0,
                        font: 'inherit',
                        fontWeight: 700,
                        color: 'var(--primary)',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      title="Click heading to explore matching PYQs for this subject"
                    >
                      {mod.title} &rarr;
                    </button>
                  </h3>
                  <div className="xs muted" style={{ marginTop: 2 }}>
                    <strong>Study Sequence (Paperback / NCERT):</strong> {mod.paperbackGuide}
                  </div>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${isReady ? 'btn-primary' : ''}`}
                  style={
                    isReady
                      ? { background: 'var(--success)', borderColor: 'var(--success)' }
                      : undefined
                  }
                  onClick={() => onToggleUnitCompleted?.(mod.id)}
                >
                  {isReady ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                  {isReady ? 'Baseline Ready ✓' : 'Mark Baseline Ready'}
                </button>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="xs muted" style={{ fontWeight: 700, marginBottom: 5 }}>
                  Must-Learn Prerequisites Before Jumping to Domain Syllabus:
                </div>
                <ul className="unit-points" style={{ margin: 0 }}>
                  {mod.prerequisites.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>

              {/* Where to Study These Basics: Drive PDFs + Free Online Courses/Portals */}
              {(bookPlan || freeResList.length > 0 || chapterLinks.length > 0) && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px dashed var(--info)',
                    background: 'var(--bg-card)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div className="xs" style={{ fontWeight: 700, color: 'var(--info)', textTransform: 'uppercase' }}>
                    Where to Study These Basics (Free Drive PDFs, NCERTs &amp; Courses)
                  </div>
                  {bookPlan?.coveredInDrive?.length > 0 && (
                    <div className="xs" style={{ lineHeight: 1.5 }}>
                      <strong>In Your Drive / Complete Study Pack ZIP:</strong>{' '}
                      {bookPlan.coveredInDrive.slice(0, 2).join(' | ')}
                    </div>
                  )}
                  {(freeResList.length > 0 || chapterLinks.length > 0) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                      {chapterLinks.slice(0, 3).map((cl, idx) => {
                        const cRes = resolveReferenceUrls(
                          { ...(src || {}), id: src?.id || mod.sourceId, title: cl.label, localRef: cl.driveHint || src?.localRef, url: cl.url },
                          driveConfig,
                          cl.url,
                          cl.label
                        );
                        if (!cRes.primaryUrl) return null;
                        return (
                          <a
                            key={`ch-${idx}`}
                            href={cRes.primaryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm"
                            style={{
                              textDecoration: 'none',
                              fontSize: '0.75rem',
                              padding: '4px 9px',
                              ...(cRes.isDrivePrimary
                                ? { borderColor: 'var(--success)', color: 'var(--success)' }
                                : {}),
                            }}
                          >
                            <BookOpen size={11} />
                            {cRes.isDrivePrimary && cRes.matchedDriveFile?.name
                              ? `${cl.label} (${cRes.matchedDriveFile.name})`
                              : cl.label}
                            <ExternalLink size={11} />
                          </a>
                        );
                      })}
                      {freeResList.map((fr, idx) => (
                        <a
                          key={`fr-${idx}`}
                          href={fr.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm"
                          style={{ textDecoration: 'none', fontSize: '0.75rem', padding: '4px 9px' }}
                          title="Free online video/course portal (external)"
                        >
                          <GraduationCap size={11} />
                          {fr.label}
                          <ExternalLink size={11} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {mod.formulaQuickCheck && (
                <div
                  className="xs mono"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--primary-soft)',
                    color: 'var(--text)',
                  }}
                >
                  <strong>Anchor Cheat Line:</strong> {mod.formulaQuickCheck}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  paddingTop: 8,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {resolved?.primaryUrl && (
                    <a
                      href={resolved.primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm"
                      style={{
                        textDecoration: 'none',
                        ...(resolved.isDrivePrimary
                          ? { borderColor: 'var(--success)', color: 'var(--success)' }
                          : {}),
                      }}
                    >
                      {resolved.isDrivePrimary ? <FolderOpen size={13} /> : <BookOpen size={13} />}
                      {resolved.isDrivePrimary ? resolved.primaryLabel : 'Open Prerequisite Book / Portal'}
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onExploreSubject?.(mod.examIds[0], mod.subject)}
                >
                  <Layers size={13} />
                  Now Go to Domain PYQs
                  <ArrowRight size={13} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
