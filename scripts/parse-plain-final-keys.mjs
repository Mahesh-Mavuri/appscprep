import fs from 'node:fs';
import path from 'node:path';

/**
 * Parses clean APPSC text-mode Final Key PDFs (Q + Direct Final Answer underneath, plus Mains Descriptive Qs)
 * into raw_backup/parsed_plain/<name>.json so extraction agents can classify, enrich, and web-confirm fast.
 */

function parseDirectAnswerPaper(txt) {
  // Split at "--- PAGE X ---" and strip booklet headers
  const cleaned = txt
    .replace(/--- PAGE \d+ ---/g, '\n')
    .replace(/Page \d+ of \d+/gi, '')
    .replace(/FINAL KEY/gi, '')
    .replace(/GS\/\w+\/\d+\s*\(\s*\d+\s*\)\s*[A-D]?/g, '')
    .replace(/GSW\/\d+\s*\(\s*\d+\s*\)\s*[A-D]?/g, '');

  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  const items = [];
  let cur = null;

  for (const ln of lines) {
    // Stop English/Telugu duplicated line if mostly Telugu Unicode (\u0C00-\u0C7F)
    const teluguChars = (ln.match(/[\u0C00-\u0C7F]/g) || []).length;
    const asciiChars = (ln.match(/[A-Za-z]/g) || []).length;
    if (teluguChars > asciiChars && teluguChars > 5) continue;

    const m = ln.match(/^(\d{1,3})\.\s+(.+)$/);
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= 200) {
      // Avoid list roman numerals/items if cur exists and number jumps wildly; APPSC questions are 1..150
      const qNo = Number(m[1]);
      if (!cur || qNo === cur.qNo + 1 || (qNo > cur.qNo && qNo - cur.qNo <= 10)) {
        if (cur) items.push(cur);
        cur = { qNo, rawLines: [m[2]] };
        continue;
      }
    }
    if (cur) cur.rawLines.push(ln);
  }
  if (cur) items.push(cur);

  // Last non-empty line in each block is typically the Official Final Answer (or DELETED)
  return items.map((it) => {
    const raw = it.rawLines;
    const answerLine = raw.length > 1 ? raw[raw.length - 1] : '';
    const stem = raw.length > 1 ? raw.slice(0, -1).join(' ') : raw[0];
    return {
      qNo: it.qNo,
      stem: stem.replace(/\s+/g, ' ').trim(),
      finalAnswerText: answerLine.replace(/\s+/g, ' ').trim(),
      isDeleted: /\bDELETED\b/i.test(answerLine),
    };
  });
}

function parseGroup1Mains(txt) {
  const cleaned = txt.replace(/--- PAGE \d+ ---/g, '\n');
  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  const items = [];
  let section = 'General';
  let cur = null;

  for (const ln of lines) {
    const teluguChars = (ln.match(/[\u0C00-\u0C7F]/g) || []).length;
    const asciiChars = (ln.match(/[A-Za-z]/g) || []).length;
    if (teluguChars > 4 && teluguChars > asciiChars) continue;
    if (/^SECTION\s+[I|V|X|A-C1-3]+/i.test(ln)) {
      section = ln;
      continue;
    }
    const m = ln.match(/^(\d{1,2})\s*\.\s*(?:\(([a-b])\))?\s*(.+)$/i) || ln.match(/^\(([a-b])\)\s+(.+)$/i);
    if (m) {
      if (cur) items.push(cur);
      if (m.length === 4) {
        cur = { qNo: Number(m[1]), sub: m[2] || '', section, lines: [m[3]] };
      } else {
        cur = { qNo: items.length + 1, sub: m[1], section, lines: [m[2]] };
      }
      continue;
    }
    if (/^OR$/i.test(ln) || /^P\.T\.O\.|^SAE-|^No\. of Printed/i.test(ln)) continue;
    if (cur) cur.lines.push(ln);
  }
  if (cur) items.push(cur);
  return items.map((it) => ({
    qNo: it.qNo,
    sub: it.sub,
    section: it.section,
    stem: it.lines.join(' ').replace(/\s+/g, ' ').trim(),
  }));
}

const DIRECT_FILES = [
  'raw_backup/extracted_text/group1/g1_2018_prelims_p1_final.txt',
  'raw_backup/extracted_text/group1/g1_2018_prelims_p2_final.txt',
  'raw_backup/extracted_text/group1/g1_2022_prelims_p1_final.txt',
  'raw_backup/extracted_text/group1/g1_2022_prelims_p2_final.txt',
  'raw_backup/extracted_text/group2/g2_2018_screening_final.txt',
  'raw_backup/extracted_text/aee/aee_2016_elect_final.txt',
  'raw_backup/extracted_text/aee/aee_2018_elect_p2_final.txt',
  'raw_backup/extracted_text/aee/aee_2018_elect_p3_final.txt',
  'raw_backup/extracted_text/aee/aee_2018_gsma_final.txt',
  'raw_backup/extracted_text/welfare/bc_welfare_2018_gsma_final.txt',
  'raw_backup/extracted_text/eo/ac_endowments_2019_p2_hindu_law.txt',
  'raw_backup/extracted_text/eo/ac_endowments_2019_p3_act.txt',
  'raw_backup/extracted_text/gsma/gsma_2019_eo_apro_final.txt',
  'raw_backup/extracted_text/gsma/gsma_2019_fro_final.txt',
];

const MAINS_FILES = fs
  .readdirSync('raw_backup/extracted_text/group1')
  .filter((f) => f.includes('mains'))
  .map((f) => `raw_backup/extracted_text/group1/${f}`);

fs.mkdirSync('raw_backup/parsed_plain', { recursive: true });
for (const f of DIRECT_FILES) {
  if (!fs.existsSync(f)) continue;
  const txt = fs.readFileSync(f, 'utf8');
  const parsed = parseDirectAnswerPaper(txt);
  const out = `raw_backup/parsed_plain/${path.basename(f, '.txt')}.json`;
  fs.writeFileSync(out, JSON.stringify(parsed, null, 2));
  console.log(`[PLAIN] ${path.basename(f)} => ${parsed.length} items`);
}
for (const f of MAINS_FILES) {
  const txt = fs.readFileSync(f, 'utf8');
  const parsed = parseGroup1Mains(txt);
  const out = `raw_backup/parsed_plain/${path.basename(f, '.txt')}.json`;
  fs.writeFileSync(out, JSON.stringify(parsed, null, 2));
  console.log(`[MAINS] ${path.basename(f)} => ${parsed.length} items`);
}
