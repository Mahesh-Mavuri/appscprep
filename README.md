# APPSC Prep Vault

Frontend-only, mobile-first APPSC Previous Year Questions (**2011–2026 coverage** across 10 exam years + Indian exam scope related PYQs), 2026 Notification Clause-by-Clause Syllabus (`208` units / `884` clauses), Cross-Syllabus Overlap Linking (`relatedUnitIds` + `examCrossRefs`), **3-Tier References Hierarchy (`Exam → Subject → Topic`)**, Authoritative Sources (Verified Live Gov Portals, Standard Textbooks, Free Video/NPTEL Guides & Google Drive Backup Folder), Exam/Prelims-vs-Mains/Subject/Topic Preparedness Tracking, Personal Google Sheets Sync, Multi-User AES-256-GCM Vault, and GitHub Pages Deployment.

---

## Data & Year Coverage (`4,385` Questions Across `2011–2026` + Cross-Exam Syllabus Linking)
Span: **16 calendar years (`2011–2026`)**, covering **`10` distinct exam years**:
- `2011`: 134 | `2015`: 1 (UPSC ref) | `2016`: 115 | `2018`: 1,490 | `2019`: 408 | `2020`: 3 (UPSC/CDS ref) | `2021`: 580 | `2022`: 634 | `2023`: 385 | `2024`: 456 | `2025`: 130 | `2026`: 47
- Plus **`17` curated web-corroborated Indian Exam Scope PYQs** (UPSC CSE, CDS, NDA, CAPF, SSC CGL) covering shared common-syllabus areas (`Satavahanas`, `Kanauj / Tripartite Struggle`, `Delhi Sultanate`, `Vijayanagara`, `1857 Revolt`, `Gandhian Era`, `Constitutional Authorities & NCBC Art 338B`, `Political Parties Sec 29A RPA`, `Centre-State Relations / Sarkaria`, `Foreign Policy / NAM / BIMSTEC`, `106th Women's Reservation Amendment`, `RBI Monetary Policy / Five-Year Plans / MSP`, and `Physics Friction`), AND cross-syllabus `relatedUnitIds` linking questions across **every matching exam unit** (`0` empty units in Group-II, AEE Electrical, IPO, ASWO, EO Grade-III; `92/95` units covered in Group-I).

1. **APPSC Group-I Services (`07/2026`)** — **1,058** (`2011, 2016, 2018, 2022, 2023` Mains Papers I–V descriptive frameworks + `2018, 2022` Prelims + Indian exam scope PYQs)
2. **AEE Electrical – Post Code `05` (`27/2026`)** — **925** (`2018` Screening + CBRT P1/P2/P3, `2019` AEI, `2023` PL EEE, `2024` Electrical Inspector, `2025–2026` Common GSMA; zero Civil/Mechanical)
3. **EO Grade-III Endowments (`23/2026`)** — **772** (`2019` AC Endowments P2–P3, `2021` EO P1–P2 + AC P2–P3, `2026` EO P2 sample)
4. **ASWO / ATWO / BC Welfare Officer (`26/2026`)** — **690** (`2018` BC Welfare GSMA, `2019` ASWO P2 + P3 + Centre-State/Political Parties scope, `2024` ASWO P1/P2/P3)
5. **Industrial Promotion Officers (`24/2026`)** — **500** (`2022` IPO P1–P2 + `2023` overlapping PL Physics/Chem/Math/CS + Friction Physics scope)
6. **APPSC Group-II Services (`37/2026`)** — **440** (`2018` Screening + `2018` Mains P2/P3 + AP History/Economy Indian scope PYQs)

### Validation Status & Official Link Reliability
- **Official Keys & Corroboration**: `3,712` MCQs come from APPSC official keys (`114` IPO 2022 Paper-I items came from an Initial Key PDF), `17` carry `verified_web_corroborated` across UPSC/CDS/NDA/SSC scope, `74` officially cancelled items carry `deleted_by_appsc`, and `580` Group-I Mains questions include Model Answer Frameworks. Batch external verification across all remaining APPSC Final Key MCQs has not yet been executed.
- **Verified Official Portal Links + Google Drive Fallback**: Replaced broken legacy URLs (`endowments.ap.gov.in` → `aptemples.ap.gov.in`, `scert.ap.gov.in` → `cse.ap.gov.in/loadacademictextbookpublicview`, `epathshala.nic.in` → `diksha.gov.in`). You can also link your own **Google Drive Reference Folder** inside `Admin & Sync` so **Drive Backup / Drive PDF** links appear directly on every card in **Sources** and **References**.
- **Deferred Local Archive**: Pre-2011 (`1995–2010`) papers and image-scanned/unparsed local PDFs in `raw_backup/pdfs/` (e.g., Group-I `2016/2023` Prelims, Group-II `2016/2023`, AEE `2016/2022`, ASWO `2019` P1/P3 remainder, EO `2025/2026` remainder) await OCR/extraction in future updates.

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

### Step 2: Configure Single or Multiple Vault Logins (GitHub Secrets)
1. Open `https://github.com/Mahesh-Mavuri/appscprep/settings/secrets/actions`
2. **Option A (Single User):** Set **`VAULT_PASSWORD`** (and optionally **`VAULT_USERNAME`**, default `mahesh`).
3. **Option B (Multiple Logins — `admin` + `viewer` roles):** Use the built-in **Multiple Logins & Vault Encryption Secret Builder** inside **Admin & Sync → GitHub Repo Sync & PAT** (or write JSON manually) to generate **`VAULT_USERS_JSON`**:
   ```json
   [
     { "username": "mahesh", "password": "<admin-passphrase>", "role": "admin", "displayName": "Mahesh Mavuri" },
     { "username": "study1", "password": "<partner-passphrase>", "role": "viewer", "displayName": "Study Partner" }
   ]
   ```
   - `admin` users get all 7 tabs including **Admin & Sync**.
   - `viewer` users get PYQ Explorer, Learning Paths, References, Syllabus, Sources & Preparedness, and maintain separate progress in `localStorage` and Google Sheets (`userKey`).
   - Whenever you update `VAULT_USERS_JSON`, re-run the GitHub Actions workflow so `public/vault.enc.json` mints the updated encrypted key slots.

### Step 3: Enable GitHub Pages (GitHub Actions Source)
1. Open `https://github.com/Mahesh-Mavuri/appscprep/settings/pages`
2. Under **Build and deployment → Source**, select **GitHub Actions** (NOT "Deploy from a branch").

### Step 4: Run Deployment Workflow
1. Open `https://github.com/Mahesh-Mavuri/appscprep/actions`
2. Select **Encrypt Vault & Deploy APPSC Prep to GitHub Pages** → **Re-run all jobs** (or push to `main`).
3. Visit **`https://mahesh-mavuri.github.io/appscprep/`** and sign in.

### Step 5: Personal Google Sheets Sync + Google Drive Reference Folder Backup
1. Create a Google Sheet in your Google account (e.g. `APPSC Prep Progress`).
2. Open **Extensions → Apps Script**, delete existing code, and paste [`docs/google-apps-script/ProgressSync.gs`](docs/google-apps-script/ProgressSync.gs).
3. Go to **Project Settings (gear icon) → Script properties → Add script property**:
   - Property: **`SYNC_KEY`** *(also supports `API_SECRET`)* | Value: `<any-random-secret-key>`
   - Optional Property: **`DRIVE_FOLDER_ID`** | Value: `<id-from-your-drive-folder-url>`
4. Click **Deploy → New deployment → Web app** (or if updating an existing deployment: **Deploy → Manage deployments → Edit → Version: New version → Deploy**):
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(every call requires your `SYNC_KEY`; the client uses JSONP + `no-cors` fallback to avoid Chrome `script.googleusercontent.com` redirect CORS errors)*
5. Copy the Web App URL ending in **`/exec`** (NOT `/dev`).
6. Unlock the app → open **Admin & Sync → GitHub Repo Sync & PAT**:
   - Paste Web App `/exec` URL + `SYNC_KEY` → click **Save & Merge Sync Now**.
   - Paste your Google Drive Reference Folder URL (`https://drive.google.com/drive/folders/...`) under **Google Drive Reference Folder** → click **Save Folder Backup URL** and **Scan Drive PDFs via Apps Script** so direct **Drive PDF / Drive Backup** buttons appear on every Source & Topic Reference card.

### Step 6 (Optional): Enable Mobile/Desktop Question Editing via GitHub PAT
1. On GitHub, create a **Fine-Grained Personal Access Token** (`github.com/settings/personal-access-tokens/new`) scoped ONLY to repository `Mahesh-Mavuri/appscprep` with **Repository permissions → Contents: Read and write**.
2. Paste it under **Admin & Sync → GitHub Repo Sync & PAT** (saved only in your browser `localStorage`).

---

## Local Development Scripts
- `npm run encrypt` — Merge & validate `data/questions.json`, then encrypt `data/` into `public/vault.enc.json`
- `npm run build` — Build static Vite bundle (`dist/`)
- `node scripts/e2e-verify.mjs` — Desktop & Mobile Playwright verification suite
- `npm run crawl` — Playwright crawl of `portal-psc.ap.gov.in` & `psc.ap.gov.in`
