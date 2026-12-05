# PUC Cover Page Generator — Premier University, Chattogram

A free cover page generator for the students of **Premier University (PUC)**,
Chattogram: assignment covers, lab report covers, lab index pages and group
project covers in the university's real cover format, with teacher & course
auto-suggest, live A4 preview, PDF/JPG download and cover + assignment PDF
merge.

- **Frontend:** React 19 + Vite + Tailwind CSS (Netlify)
- **Backend:** Node.js + Express + MongoDB Atlas (Render) — user data lives in
  MongoDB, so redeploys never wipe accounts or saved covers
- **Seed data (from puc.ac.bd):** 11 departments, 170 teachers, 248 courses

## Run locally

```bash
cd backend && cp .env.example .env   # fill in your values
npm install && npm start             # http://localhost:5000
cd ../frontend && npm install && npm run dev
```

## Deploy

- **Backend (Render):** Root Directory `backend`, Build `npm install`,
  Start `npm start`. Env vars: `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`,
  `ADMIN_PASSWORD`.
- **Frontend (Netlify):** Base directory `frontend`, Build `npm run build`,
  Publish `dist`. `frontend/netlify.toml` already proxies `/api` to
  `https://puccover.onrender.com` — name the Render service `puccover`, or
  update that URL to your backend's.

_Student project — not officially affiliated with Premier University.
Developed by Gazi Shaharabi Anwar Tuhin._
# puc-cover
