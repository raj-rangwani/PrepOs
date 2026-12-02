# PrepOS: Placement Command Center

A full-stack placement preparation platform for software engineering candidates. PrepOS brings job application tracking, structured prep tracking, AI resume analysis and AI mock interviews into one dashboard.

> **Status:** Phases 0 to 6 are complete. Analytics (Phase 7) and testing, hardening and deployment (Phase 8) are in progress. See the [Roadmap](#roadmap).

<!-- Add a live demo link here once deployed -->
<!-- Add screenshots: ![Dashboard](docs/screenshots/dashboard.png) -->

---

## Features

### Application Tracker
- Tracks every application through `bookmarked`, `applied`, `oa`, `interview`, `offer`, `rejected` and `withdrawn`.
- Filter by stage and update status in one click.

### Prep Tracker
- Topics are grouped into DSA, System Design, Behavioural, Core CS, Language and Other.
- 1 to 5 confidence rating per topic, an atomic revision counter and a completion toggle.

### Resume Vault with AI analysis
- PDF upload (5 MB limit, UUID filenames) with server-side text extraction.
- Gemini-powered ATS score (0 to 100) with skills found, gaps and action items.
- Set a primary resume, re-analyze or delete.

### AI Mock Interview Engine
- Configurable sessions: role presets, company style, six interview tracks and difficulty.
- Personalised using your primary resume and your weakest prep topics.
- Live interview room with a turn stepper, per-question timer and voice dictation (Web Speech API).
- Live three-axis rubric coach panel and an end-of-session hiring debrief.
- One-click "+ Prep" to save weak areas from the debrief into the Prep Tracker.

### Analytics (in progress)
- Application funnel, prep mastery radar and mock interview score progression.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6, Axios, Recharts (Phase 7) |
| Backend | Node.js, Express 5 (CommonJS) |
| Database | PostgreSQL with raw SQL via `pg` (no ORM) |
| Auth | JWT access token and `httpOnly` refresh-token cookie, bcrypt |
| AI | Google Gemini (`@google/generative-ai`) |
| File handling | Multer, pdf-parse |

---

## Engineering Highlights

- **Raw SQL only.** Every query is parameterized (`$1, $2, ...`). Integrity is enforced in the database with `CHECK`, `FOREIGN KEY ... ON DELETE CASCADE/SET NULL`, `UNIQUE` constraints and indexes.
- **Numbered, idempotent migrations** (`001_*.sql` to `005_*.sql`), run in order with `npm run migrate`.
- **Strict ownership rule.** Every protected query filters by `WHERE user_id = $n`, using the user id set by the `verifyToken` middleware.
- **Two-token auth.** A short-lived access token is sent as a Bearer header and a long-lived refresh token lives in an `httpOnly` cookie. Passwords are hashed with bcrypt (12 salt rounds).
- **AI guardrails.**
  - Prompts wrap user content in delimiter tags (`<candidate_answer>`, `<resume_context>`) to resist prompt injection.
  - Gemini is asked for JSON output, with regex fallback parsing and score clamping.
  - Automatic model fallback if a model is unavailable.
- **No DB transactions held across AI calls.** The flow is load context, call Gemini, then open a short transaction only for the atomic writes, so slow network calls never hold a pool connection.
- **Testable app structure.** `app.js` (Express setup and routes) is separate from `server.js` (`listen`), so integration tests can import the app without opening a port.

---

## Project Structure

```
PrepOs/
├── backend/
│   ├── scripts/migrations/      # Numbered SQL migrations
│   └── src/
│       ├── app.js               # Express app, middleware, routes
│       ├── server.js            # app.listen entry point
│       ├── config/              # db.js (pg Pool), multerConfig.js
│       ├── middlewares/         # verifyToken.js
│       ├── services/            # geminiService.js
│       ├── controllers/         # auth, user, application, prepTopic, resume, mockInterview
│       └── routes/              # /api/* route modules
├── frontend/
│   └── src/
│       ├── api/                 # Axios instance
│       ├── context/             # AuthContext
│       ├── components/          # Navbar, ProtectedRoute
│       └── pages/               # Login, Register, Dashboard, Applications,
│                                # PrepTracker, ResumeVault, MockInterview
├── ROADMAP.md
├── LEARNING_LOG.md
└── README.md
```

---

## Database Schema

| Migration | Tables |
|---|---|
| `001_create_users.sql` | `users` |
| `002_create_applications.sql` | `applications` |
| `003_create_prep_topics.sql` | `prep_topics` |
| `004_create_resume_uploads.sql` | `resume_uploads` |
| `005_create_mock_interviews.sql` | `mock_sessions`, `mock_questions` |

---

## Getting Started

### Prerequisites
- Node.js 18 or newer
- PostgreSQL running locally on port `5432`
- A Google Gemini API key
- Git

### 1. Clone

```bash
git clone https://github.com/raj-rangwani/PrepOs.git
cd PrepOs
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env     # on Windows PowerShell: copy .env.example .env
```

Fill in the values in `backend/.env`. Use the variable names listed in `.env.example` (database URL, JWT secrets, Gemini API key and so on). Never commit this file.

Create a local PostgreSQL database, then run the migrations and start the server:

```bash
npm run migrate
npm run dev              # node --watch src/server.js, serves http://localhost:5000
```

Check that it works at `http://localhost:5000/api/health`.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

The frontend talks to the API at `http://localhost:5000/api`.

> **Windows PowerShell:** `&&` does not work in older versions. Use `;` or run the commands separately.

---

## API Overview

All routes are under `/api`. Everything except health and auth requires `Authorization: Bearer <access_token>`.

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` |
| User | `GET /api/me` |
| Applications | CRUD and status updates under `/api/applications` |
| Prep topics | CRUD, `/revise` counter and completion toggle under the prep topics route |
| Resumes | Upload, analyze, set primary and delete under `/api/resumes` |
| Mock interviews | Create session, answer, finish and debrief under `/api/mockInterviews` |

See `ROADMAP.md` for the full, current endpoint list.

---

## Roadmap

- [x] **Phase 0 to 1:** Project setup, PostgreSQL pool, migration runner, health check
- [x] **Phase 2:** JWT and refresh-cookie authentication
- [x] **Phase 3:** React Router guards, Axios interceptors, UI design system
- [x] **Phase 4:** Application Tracker and Prep Tracker
- [x] **Phase 5:** Resume Vault with AI analysis
- [x] **Phase 6:** AI Mock Interview Engine
- [ ] **Phase 7:** Analytics dashboard (SQL aggregations and Recharts)
- [ ] **Phase 8:** Jest and Supertest integration tests, silent token refresh, rate limiting, `helmet`, and free-tier deployment

### Planned upgrades
- Drag-and-drop Kanban board with rejection tagging
- Job description vs resume tailoring scanner
- Spaced-repetition "due today" queue and study streaks
- Company-specific prep packs and interview countdown
- AI-generated follow-up and referral messages

---

## What I Learned

Concepts, trade-offs and interview Q&As for each phase are recorded in [`LEARNING_LOG.md`](./LEARNING_LOG.md).

---

## Author

**Raj Rangwani**
[GitHub](https://github.com/raj-rangwani) · rajrangwani135@gmail.com
