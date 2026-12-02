# APPSC Prep Vault

Frontend-only, mobile-first APPSC Previous Year Questions (2011–2026 coverage), 2026 Notification Clause-by-Clause Syllabus, Learning Paths, Cross-Exam Overlaps, Authoritative Sources (Government Portals, Textbooks & Free Web/Video Guides), Exam/Subject/Topic Preparedness Tracking, and Encrypted GitHub Pages Deployment.

## Covered Exams (2026 Notifications + 2011–2026 PYQs)
1. **APPSC Group-I Services** (`07/2026` — Screening Prelims & Mains Descriptive Papers I–V across 2011–2023+ with Model Answer Frameworks)
2. **APPSC Group-II Services** (`37/2026` — Screening Prelims & Mains Papers I–II)
3. **AEE (Electrical) in A.P. R&B Dept** (`27/2026`, Post Code `05` — Electrical Engineering Papers II & III + Common GSMA Paper-I; plus overlapping AE/Electrical Inspector/PL EEE papers; Civil/Mechanical excluded)
4. **Industrial Promotion Officers (IPO)** (`24/2026` — Applied Science, Engineering & Management + Common GSMA + allied Polytechnic Lecturer papers)
5. **ASWO / ATWO / BC Welfare Officer** (`26/2026` + BC Welfare track — AP Social History, Indian Constitution & Weaker Sections Protection Acts + Common GSMA)
6. **Executive Officer Grade-III (Endowments)** (`23/2026` — Hindu Philosophy, Temple Agamas & AP Act 30/1987 + Common GSMA)

## Key Features
- **Zero-Leak Encrypted Lock Screen**: Unauthenticated visitors only see a minimal passphrase lock screen—no syllabus, questions, sources, or account hints are exposed.
- **PYQ Explorer & Repeated Question Pills**: 4,366 questions across 2011–2026 with `Repeated ×N` cross-exam pills showing every exam & year a question appeared in, plus structured Model Descriptive Answer Frameworks for Group-I Mains.
- **Exam → Subject → Topic Learning Paths & Cross-Exam Overlaps**: Priority-ordered study roadmaps highlighting shared GSMA, Constitution, Economy, and technical topics across multiple APPSC exams.
- **Preparedness Tracker (Exam / Prelims vs Mains / Subject / Topic)**: Toggle completed topics inline from Syllabus or Preparedness views, synced to your personal Google Sheet.
- **Personal Google Sheets Progress Sync**: Persist attempted answers, bookmarks, notes, and completed topics globally across desktop & mobile using your own Google Apps Script Web App (`docs/google-apps-script/ProgressSync.gs`), stored only in browser `localStorage`.

## Security Model (Static Hosting + Encrypted Vault)
- Zero credentials or unencrypted answers are stored in `dist/` or `public/vault.enc.json`.
- `scripts/encrypt-vault.mjs` encrypts `data/` into `public/vault.enc.json` using **AES-256-GCM** with a random 256-bit Data Encryption Key wrapped per authorized user via **PBKDF2-SHA256** (250,000 iterations).
- Decryption runs strictly in-browser via Web Crypto (`crypto.subtle`).
- Mobile & Desktop PYQ edits commit straight to `data/questions.json` via the GitHub REST API using a browser-local Fine-Grained Personal Access Token (never committed to git).

## GitHub Pages + Actions Setup
Live URL (no custom domain needed): `https://mahesh-mavuri.github.io/appscprep/`

1. Open your GitHub repository **Settings → Secrets and variables → Actions → New repository secret**:
   - Set **`VAULT_PASSWORD`** (uses username `mahesh` by default, or also set `VAULT_USERNAME`), **OR** set **`VAULT_USERS_JSON`**:
     ```json
     [
       { "username": "mahesh", "password": "<strong-passphrase>", "role": "admin", "displayName": "Mahesh Mavuri" }
     ]
     ```
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.

## Personal Google Sheets Sync Setup
1. Open Google Sheets in your account and create a new spreadsheet (e.g. `APPSC Prep Progress`).
2. Go to **Extensions → Apps Script**, paste the contents of `docs/google-apps-script/ProgressSync.gs`, and set `API_SECRET` inside Script Properties (`Project Settings → Script properties`).
3. Click **Deploy → New deployment → Web app**, set **Execute as: Me**, **Who has access: Anyone** (protected by your `API_SECRET`), and copy the `/exec` Web App URL.
4. Inside the unlocked app, open **Admin & Sync → Personal Google Sheets Sync**, paste your Web App URL + `API_SECRET`, and click **Save & Test Pull**.

## Local Scripts
- `npm run crawl` — Playwright crawl of `portal-psc.ap.gov.in` & `psc.ap.gov.in`
- `npm run encrypt` — Validate `data/questions.json` & encrypt `data/` into `public/vault.enc.json`
- `npm run build` — Build static Vite bundle (`dist/`)
- `node scripts/e2e-verify.mjs` — Desktop & Mobile Playwright verification suite
