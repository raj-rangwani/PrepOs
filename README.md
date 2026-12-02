# PrepOS (Placement Command Center)

An intelligent, full-stack placement preparation platform designed to manage the end-to-end recruitment lifecycle for software engineering candidates. PrepOS combines job application workflow tracking, structured preparation roadmaps, AI-driven resume matching, and dynamic turn-by-turn mock interview simulations.

---

## 🎯 Tech Stack
- **Frontend**: React (Vite), React Router, TailwindCSS / Modular CSS, Recharts
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL (Raw SQL queries via `pg` driver, explicit migrations, constraints, indexes)
- **Authentication**: JWT (Short-lived Access Token in memory/header, Long-lived Refresh Token in secure `httpOnly` cookie), bcrypt password hashing
- **AI Integration**: Google Gemini API (Strict structured output JSON validation, prompt guardrails)
- **Hosting/Deployment**: Free-tier cloud infrastructure (Render/Railway, Neon/Supabase/Local Postgres, Vercel/Netlify)

---

## 🏗️ Architecture & Modules
1. **Application Tracker (Kanban)**: Drag-and-drop or status-driven pipeline (`Applied` ➔ `Online Assessment` ➔ `Interview` ➔ `Offer` / `Rejected`). Stores rejection stages and topics to feed into the analytics engine.
2. **Prep Tracker**: Structured checklist across domains (DSA, React, Node.js, SQL, System Design, Aptitude) with 1–5 confidence ratings, manual time logging, and weak-point detection.
3. **Resume Vault**: PDF text extraction and job-description match analysis using Google Gemini. Detects missing skills and provides actionable improvement advice.
4. **AI Mock Interview Engine**: Conversational interview simulation. Asks questions turn-by-turn, records answers, scores clarity/correctness, and provides structured constructive feedback.
5. **Analytics Dashboard**: Aggregate queries computing funnel conversions and weak prep topics.

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- Node.js (v18+ recommended)
- PostgreSQL installed and running locally on port `5432`
- Git

### Setup Instructions
*(Will be populated step-by-step as we build each phase)*

