# PUC Cover Page Generator — Premier University, Chattogram

Free cover page generator for students of **Premier University (PUC), Chattogram**. Creates assignment, lab report, lab index, group project and proposal covers in the university's real format — with teacher/course auto-suggest, live A4 preview, PDF/JPG download, and cover + assignment PDF merge.

🔗 **Live:** https://puc-cover.netlify.app · https://puc-cover.vercel.app
🔗 **API:** https://puc-cover.onrender.com/api/health

> No account and no field is mandatory. Accounts are only for saving covers, drafts and history.
> Unofficial student project — not affiliated with Premier University.

---

## Features

- 5 cover types: Assignment, Lab Report, Lab Index, Group Project, Proposal
- Teacher & course auto-suggest from real PUC data (every field is also free text)
- Download PDF / JPG — identical output on phone and PC
- Attach an assignment PDF and download one merged PDF (max 20 MB)
- Guest mode, saved covers, drafts, history, profile auto-fill
- Admin panel: teachers, courses, broadcasts, student requests, users, stats
- Notification bell in the header — new broadcasts show as notifications with an unread count
- Student requests move through pending → reviewing → solved in the admin panel
- AI features (Google Gemini): "Teacher not listed?" search verifies a teacher on puc.ac.bd and adds them (or sends the admin a request), admin "AI data update" refreshes teacher/course lists, and broadcasts can be drafted with AI — AI only adds/updates, never deletes
- Share-with-class link (course/teacher details only, never personal info), logo watermark on/off, preview zoom, Fill sample / Clear form, FAQ
- Forgot password: email reset link (Brevo) plus admin manual reset from the Users tab (temporary password is emailed to the student automatically and only opens the set-new-password page); soft email verification on signup (account works immediately, verified accounts show an "Email verified ✓" badge); university email recommended, not mandatory
- Login brute-force guard: 10 failed attempts per IP + email in 15 minutes
- Admin duplicate check: finds similar teachers/courses in a department — keep both, remove one, or remove all
- Every cover carries a small credit line with the address of the site it was made on
- Hosted on both Netlify and Vercel — the header shows both addresses

## Data

178 teachers · 437 courses · 11 departments — only data published on **puc.ac.bd**.

| Department | Teachers | Courses |
|---|---:|---:|
| Computer Science & Engineering | 39 | 104 |
| Electrical & Electronic Engineering | 15 | 102 |
| Business Administration | 42 | 81 |
| Economics | 8 | 42 |
| Law | 19 | 25 |
| English Language & Literature | 19 | 40 |
| Social Science & Development | 7 | 43 |
| Architecture | 14 | 0 |
| Fashion Design & Technology | 4 | 0 |
| Mathematics | 7 | 0 |
| Public Health | 4 | 0 |
| **Total** | **178** | **437** |

Architecture, FDT, Mathematics and Public Health publish no course list on the official site, so their courses are empty — the form still accepts free text.

## Tech Stack

| Part | Tech |
|---|---|
| Frontend | React + Vite + Tailwind CSS |
| Backend | Node.js + Express |
| Database | MongoDB Atlas (Mongoose) |
| Auth | bcrypt + JWT, student / admin roles |
| Hosting | Netlify + Vercel (frontend), Render (backend) |

---

## Run Locally — Step by Step

1. Install Node.js 18+ and get a free MongoDB Atlas connection string.
2. Backend:
   ```bash
   cd backend
   cp .env.example .env   # fill in your values (see below)
   npm install
   npm start              # http://localhost:5000
   ```
3. Frontend (new terminal):
   ```bash
   cd frontend
   npm install
   npm run dev            # http://localhost:5173
   ```
4. Open http://localhost:5173 — done.

## Environment Variables (`backend/.env`)

| Variable | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | Atlas connection string, database name `puc-cover` |
| `JWT_SECRET` | Token secret — generate: `openssl rand -hex 32` |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password (strong) |
| `GEMINI_API_KEY` | Optional — Google Gemini key for the AI features |
| `GEMINI_MODEL` | Optional — default `gemini-3.5-flash-lite` |
| `EXA_API_KEY` | Optional — Exa key (exa.ai) for AI official-site search |
| `BREVO_API_KEY` | Optional — Brevo key for password-reset email (needs Transactional email = All permission; deactivate Brevo IP blocking, Render IPs change) |
| `BREVO_SENDER_EMAIL` | Optional — verified Brevo sender email |
| `SITE_URL` | Optional — site address used in reset links (default https://puc-cover.vercel.app) |

Admin login works only with these values. Never commit `.env`.

**Turn on the AI features (optional):**
1. Get a free Gemini key from Google AI Studio and a free Exa key from exa.ai
2. On Render: service → Environment → add `GEMINI_API_KEY` and `EXA_API_KEY` (locally: put them in `backend/.env`)
3. Restart/redeploy the backend — without the key, AI buttons just reply "AI is not configured yet"

---

## Deploy — Step by Step

**Backend (Render)**
1. New Web Service from this repo → Root Directory: `backend`
2. Build: `npm install` · Start: `npm start`
3. Add the env variables above (`GEMINI_API_KEY` optional) → Deploy

**Frontend (Netlify)**
1. Import the repo → Base directory: `frontend`
2. Build: `npm run build` · Publish: `dist` (`netlify.toml` is already set)

**Frontend (Vercel)**
1. Import the repo → Root Directory: `frontend`
2. Framework: Vite (auto) → Deploy (`vercel.json` is already set)

**Database (Atlas)**
1. Create a free cluster + database user
2. Allow network access `0.0.0.0/0`
3. Put the connection string in `MONGODB_URI`

## Update Teacher / Course Data — Step by Step

1. Edit `backend/data/teachers.json` or `courses.json` (keep the same copy in `frontend/src/data/`)
2. Push to GitHub
3. In Atlas, drop the `teachers` and `courses` collections of the `puc-cover` database only — never `users`, `covers` or `requests`
4. Render → Manual Deploy → Deploy latest commit
5. Check https://puc-cover.onrender.com/api/health — counts should match the JSON files

New entries in the JSON are also added automatically on every backend restart; the drop is only needed to remove old ones.

---

## API (base: `/api`)

| Endpoint | What |
|---|---|
| `GET /health` · `/stats` | Status, counts |
| `GET /departments` · `/teachers` · `/courses` | Public lists (`?department=` filter) |
| `POST /auth/register` · `/auth/login` | Account |
| `GET/PUT /auth/me` · `/auth/profile` | Profile |
| `GET/POST /covers` · `DELETE /covers/:id` | Saved covers |
| `POST /requests` | Student suggestion / request (incl. add-teacher / add-course) |
| `POST /ai/find-teacher` | AI teacher search (guest OK, rate-limited) |
| `GET/POST/PUT/DELETE /admin/*` | Admin: stats, users, teachers, courses, departments, requests, broadcasts |
| `PUT /admin/requests/:id` | Set request status: pending / reviewing / solved |
| `POST /admin/ai/refresh` · `/admin/ai/notification` | AI data refresh · AI broadcast draft |
| `POST /auth/forgot-password` · `/auth/reset-password` | Password reset by email link (1-hour, single-use token) |
| `POST /auth/verify-email` · `/auth/resend-verification` | Soft email verification (24-hour link) |
| `POST /admin/users/:id/reset-password` | Admin sets a temporary password for a student |
| `POST /admin/duplicates` | Likely duplicate teachers/courses, grouped for admin review |

## Notes

- Storage is text-only: covers are stored as data, never as files. The assignment PDF is merged in the browser and never uploaded.
- Downloads work with an empty form and no login — by design.

## Author

**Gazi Shaharabi Anwar Tuhin** — https://www.stuhin.tech · GitHub: ShaharabiTuhin · LinkedIn: /in/shaharabi
