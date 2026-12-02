# APPSC Prep Vault

Frontend-only, mobile-first APPSC Previous Year Questions (**2011–2026 coverage** across 10 exam years), 2026 Notification Clause-by-Clause Syllabus (`208` units / `884` clauses), Learning Paths & Cross-Exam Overlaps, **3-Tier References Hierarchy (`Exam → Subject → Topic`)**, Authoritative Sources (Government Portals, Standard Textbooks & Free YouTube/NPTEL/SWAYAM Guides), Exam/Prelims-vs-Mains/Subject/Topic Preparedness Tracking, Personal Google Sheets Sync, and Encrypted GitHub Pages Deployment.

---

## Data & Year Coverage (`4,366` Questions Across `2011–2026`)
Span: **16 calendar years (`2011–2026`)**, covering **`10` distinct exam years**:
- `2011`: 134 | `2016`: 115 | `2018`: 1,490 | `2019`: 407 | `2021`: 575 | `2022`: 629 | `2023`: 383 | `2024`: 456 | `2025`: 130 | `2026`: 47

1. **APPSC Group-I Services (`07/2026`)** — **1,047** (`2011, 2016, 2018, 2022, 2023` Mains Papers I–V descriptive frameworks + `2018, 2022` Prelims P1–P2)
2. **AEE Electrical (`27/2026`, Post Code `05` only)** — **925** (`2018` Screening + CBRT P1/P2/P3, `2019` AEI, `2023` PL EEE, `2024` Electrical Inspector, `2025–2026` Common GSMA; zero Civil/Mechanical)
3. **EO Grade-III Endowments (`23/2026`)** — **772** (`2019` AC Endowments P2–P3, `2021` EO P1–P2 + AC P2–P3, `2026` EO P2 sample)
4. **ASWO / ATWO / BC Welfare Officer (`26/2026`)** — **688** (`2018` BC Welfare GSMA, `2019` ASWO P2 + P3, `2024` ASWO P1/P2/P3)
5. **Industrial Promotion Officers (`24/2026`)** — **498** (`2022` IPO P1–P2 + `2023` overlapping PL Physics/Chem/Math/CS)
6. **APPSC Group-II Services (`37/2026`)** — **436** (`2018` Screening + `2018` Mains P2/P3)

### Validation Status & Known Unparsed Gaps
- **Official Key Validation**: `3,712` MCQs come from APPSC official answer key PDFs (`114` IPO 2022 Paper-I items are from an Initial Key PDF), `74` officially cancelled questions carry `deleted_by_appsc`, and `580` Group-I Mains questions include structured Model Answer Frameworks citing Constitutional Articles/Acts/texts. Batch third-party web validation across all MCQs has not yet been executed.
- **Deferred / Unparsed Archive**: Pre-2011 (`1995–2010`) papers are not yet collected, and some image-scanned/multi-column local PDFs archived in `raw_backup/pdfs/` (e.g., Group-I `2016/2023` Prelims, Group-II `2016/2023`, AEE `2016/2022`, ASWO `2019` P1/P3 remainder, EO `2025/2026` remainder) await OCR/extraction in future updates.

---

## Portal Sections (7 Views)
1. **PYQ Explorer**: Filter by Exam, Subject, Year, Stage, Syllabus Unit, Key Status, Cross-Exam Overlaps, and **Repeated Only** (`Repeated ×N` cross-exam pills), plus Quiz/Study toggle & descriptive frameworks.
2. **Learning Paths**: Priority-ordered **Exam → Subject → Topic** study sequence & High-ROI Cross-Exam Overlap Matrix.
3. **References (`Exam → Subject → Topic` Hierarchy)**: 3-level drill-down mapping verbatim 2026 syllabus clauses to exact PYQ citations, books, government portals, free videos, and topic-level **Prepared ✓** tracking.
4. **Syllabus**: Complete verbatim 2026 notification units (`208` units / `884` clauses) with inline references, sample PYQs, and completion toggles.
5. **Sources**: Curated authoritative portals & textbooks (`16` core packs) with chapter maps, exam recall tips, and direct links.
6. **Preparedness**: Live progress across Exam, Prelims vs Mains stage breakdown, Subject, and Topic readiness + 16-year PYQ distribution & weightage bars.
7. **Admin & Sync**: In-app Question Editor (GitHub REST API commits via browser-local PAT) + **Personal Google Sheets Progress Sync**.

---

## Detailed Manual Setup Steps (GitHub Pages + Security + Google Sheets)

### Step 1: Repository Visibility (Required for Free GitHub Pages)
- On GitHub Free accounts, **GitHub Pages requires a Public repository** (`Settings → General → Danger Zone → Change repository visibility` if currently Private). Note: Your data stays encrypted (`vault.enc.json` uses AES-256-GCM; GitHub Secrets & local browser tokens are never stored in code). *(On GitHub Pro/Team/Enterprise, Private repositories also support Pages.)*

### Step 2: Add Required GitHub Actions Secrets
1. Open `https://github.com/Mahesh-Mavuri/appscprep/settings/secrets/actions`
2. Click **New repository secret** and add:
   - **`VAULT_PASSWORD`**: Choose a strong passphrase you will enter to unlock the web app.
   - **`VAULT_USERNAME`** *(optional, defaults to `mahesh`)*: e.g. `mahesh`.
   - *(Alternative)* Set **`VAULT_USERS_JSON`** instead for multiple users:
     ```json
     [
       { "username": "mahesh", "password": "<strong-passphrase>", "role": "admin", "displayName": "Mahesh Mavuri" }
     ]
     ```

### Step 3: Enable GitHub Pages (GitHub Actions Source)
1. Open `https://github.com/Mahesh-Mavuri/appscprep/settings/pages`
2. Under **Build and deployment → Source**, select **GitHub Actions** (NOT "Deploy from a branch").

### Step 4: Re-run the Deployment Workflow
1. Open `https://github.com/Mahesh-Mavuri/appscprep/actions`
2. Click the **Encrypt Vault & Deploy APPSC Prep to GitHub Pages** workflow run (which fails until Secrets & Pages Source are configured) and click **Re-run all jobs** (or click **Run workflow → Run workflow** on `main`).
3. Once green (~1 min), open **`https://mahesh-mavuri.github.io/appscprep/`** and unlock using your `VAULT_USERNAME` + `VAULT_PASSWORD`.

### Step 5: Connect Personal Google Sheets Global Progress Sync
1. Create a Google Sheet in your Google account (e.g. `APPSC Prep Progress`).
2. Open **Extensions → Apps Script**, replace the default code with [`docs/google-apps-script/ProgressSync.gs`](docs/google-apps-script/ProgressSync.gs).
3. Go to **Project Settings (gear icon) → Script properties → Add script property**:
   - Property: `API_SECRET` | Value: `<any-long-secret-string>`
4. Click **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(all requests still verify your `API_SECRET`)*
5. Copy the `/exec` Web App URL.
6. Unlock the web app → open **Admin & Sync → GitHub Repo Sync & PAT → Personal Google Sheets Sync** → paste your Web App URL + `API_SECRET` → click **Save & Test Pull**.

### Step 6 (Optional): Enable Mobile/Desktop Question Editing via GitHub PAT
1. On GitHub, create a **Fine-Grained Personal Access Token** (`github.com/settings/personal-access-tokens/new`) scoped ONLY to repository `Mahesh-Mavuri/appscprep` with **Repository permissions → Contents: Read and write**.
2. Paste it under **Admin & Sync → GitHub Repo Sync & PAT** (saved only in your browser `localStorage`).

---

## Local Development Scripts
- `npm run encrypt` — Merge & validate `data/questions.json`, then encrypt `data/` into `public/vault.enc.json`
- `npm run build` — Build static Vite bundle (`dist/`)
- `node scripts/e2e-verify.mjs` — Desktop & Mobile Playwright verification suite
- `npm run crawl` — Playwright crawl of `portal-psc.ap.gov.in` & `psc.ap.gov.in`
