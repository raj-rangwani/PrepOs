# PrepOS Implementation Roadmap

| Phase | Description | Status | Key Deliverables |
|---|---|---|---|
| **Phase 0** | Scope, Schema, API Design & Architecture | ✅ Done | ER diagrams, route specs, base documentation |
| **Phase 1** | Backend Setup, PostgreSQL Connection & Migrations | ✅ Done | Express setup, `pg` connection pool, SQL schema migration runner |
| **Phase 2** | Authentication & Authorization (Security First) | ✅ Done | JWT Access + Refresh tokens (`httpOnly`), bcrypt, user ownership middleware, GET /api/me |
| **Phase 2.5** | Core Backend CRUD (Applications + Prep Tracker) | ✅ Done | Full CRUD with ownership, DB CHECK constraints, dynamic filtering, /revise endpoint |
| **Phase 3** | Frontend Setup, Routing & API Client | ✅ Done | Vite + React, React Router, Axios interceptors with silent token refresh |
| **Phase 4** | Application Tracker UI (Kanban) & Prep Tracker UI | ✅ Done | Applications dashboard with stage filters, confidence meter, revision tracker |
| **Phase 5** | Resume Vault & First AI Feature | ✅ Done | Multer file upload, `pdf-parse`, Gemini 3 Flash structured analysis & ATS scoring UI |
| **Phase 6** | AI Mock Interview Engine | ✅ Done | Turn-by-turn stateful interview, SQL transactions, Gemini guardrails & debrief studio |
| **Phase 7** | Analytics & Aggregate Insights | 🔄 Next | Complex SQL joins/aggregates, Recharts visualizations (Funnel & Radar) |
| **Phase 8** | Testing, Drills, Deployment & Demo | ⚪ Pending | Route integration tests, broken-app debugging drills, production deployment |

---

## 📌 Rules & Milestones
- **Concept ➔ Predict ➔ Build ➔ Verify ➔ Check** loop at every single step.
- Raw SQL first (learn queries, indexes, constraints) before any ORM.
- At least one "No-AI" self-written challenge per phase.
- At least one realistic bug-hunting drill planted per phase.

---

## 📋 Completed API Endpoints

### Auth (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create new account |
| POST | `/api/auth/login` | Login → access token + refresh cookie |
| POST | `/api/auth/logout` | Clear refresh token cookie |

### User (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/me` | Current user's profile |

### Application Tracker (Protected + Ownership)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/applications` | Add a job application |
| GET | `/api/applications` | Get all (supports `?status=applied`) |
| GET | `/api/applications/:id` | Get one application |
| PATCH | `/api/applications/:id` | Partial update (e.g. status only) |
| DELETE | `/api/applications/:id` | Delete application |

### Prep Tracker (Protected + Ownership)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/prep-topics` | Add a prep topic |
| GET | `/api/prep-topics` | Get all (supports `?category=DSA&is_completed=false`) |
| GET | `/api/prep-topics/:id` | Get one topic |
| PATCH | `/api/prep-topics/:id` | Partial update |
| PATCH | `/api/prep-topics/:id/revise` | Increment revision count only |
| DELETE | `/api/prep-topics/:id` | Delete topic |

### Resume Vault & AI Analysis (Protected + Ownership)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resumes` | Upload PDF + run Gemini AI ATS analysis |
| POST | `/api/resumes/:id/analyze` | Re-run Gemini AI analysis on resume |
| GET | `/api/resumes` | List all resumes with ATS scores |
| GET | `/api/resumes/:id` | Get full resume details + AI analysis |
| PATCH | `/api/resumes/:id/set-primary` | Set as primary default resume |
| DELETE | `/api/resumes/:id` | Delete resume record & file from disk |

### AI Mock Interview Engine (Protected + Ownership)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/mock-interviews/sessions` | Start session (resume/weak-topic tailored) + generate Q1 |
| GET | `/api/mock-interviews/sessions` | List all sessions with progress & scores |
| GET | `/api/mock-interviews/sessions/:id` | Fetch full session + ordered turn history |
| POST | `/api/mock-interviews/sessions/:id/answer` | Evaluate answer, generate next adaptive Q or debrief |
| POST | `/api/mock-interviews/sessions/:id/complete` | End session early & compile hiring debrief |
| DELETE | `/api/mock-interviews/sessions/:id` | Delete session (cascades questions) |
