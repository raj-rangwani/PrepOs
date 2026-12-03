# PrepOS Learning Log & Interview Defense

Keep this file updated after every milestone. It serves as your revision notebook for SDE placement interviews.

---

## 📅 Phase 0: System Architecture & Relational Design

### 💡 Core Concepts Mastered
1. **Relational vs NoSQL Thinking**:
   - In MongoDB, documents are loosely structured and often embed child records.
   - In PostgreSQL, tables have strict schemas with data types (`VARCHAR`, `INTEGER`, `TIMESTAMPTZ`, `BOOLEAN`, `TEXT`).
   - Instead of creating separate tables for each status (`applied_companies`, `rejected_companies`), we use a single `applications` table with a `status` column to avoid unnecessary row deletions and movements.
2. **Primary Key (PK) & Foreign Key (FK)**:
   - Primary Key (`PK`): Unique identifier for a record in a table (e.g. `users.id`).
   - Foreign Key (`FK`): Column in a child table pointing to the primary key of another table (e.g. `applications.user_id` -> `users.id`). Ensures referential integrity.
   - `ON DELETE CASCADE`: Deleting a parent row automatically purges linked child rows to prevent orphaned records.
3. **Multi-level Relational Modeling**:
   - `users` (1) ➔ `mock_sessions` (Many) ➔ `mock_questions` (Many).
   - Linking `mock_questions` directly to `mock_sessions.id` preserves the session context of every individual question.

### ❓ Placement & Interview Counter-Questions
- **Q1: Why did you choose PostgreSQL over MongoDB for PrepOS?**
  - *Answer*: Placement prep data is inherently relational (users own applications, applications have status changes, sessions own questions, analytics require multi-table aggregations). Relational databases provide ACID guarantees, strict schema constraints (preventing invalid ratings or corrupt data), and powerful SQL aggregations needed for the placement funnel.
- **Q2: Why store hashed passwords instead of plain text, and what hashing algorithm is used?**
  - *Answer*: Storing plain text passwords exposes user credentials in the event of a database breach. We use `bcrypt` with a salt round (e.g. 10), which is a slow, computationally expensive hashing algorithm resistant to brute-force and rainbow table attacks.
- **Q3: What does `ON DELETE CASCADE` do and when would you avoid using it?**
  - *Answer*: It automatically deletes child records when the referenced parent record is deleted. It should be avoided when preserving historical records is required for auditing (e.g. financial ledgers or invoices, where soft-deletes or `ON DELETE RESTRICT` / `SET NULL` are preferred).
- **Q4: Why validate data at the Database level (e.g., CHECK constraints) when Frontend already validates inputs? (Defense-in-Depth)**
  - *Answer*: Frontend validation is strictly for User Experience (UX), providing immediate feedback. Any client can bypass frontend validation (using Postman, curl, or browser dev tools) and send malformed payloads. DB constraints are the final line of defense ensuring data integrity and preventing data corruption.
- **Q5: Difference between HTTP PUT and PATCH methods?**
  - *Answer*: 
    - `PUT`: Full replacement of the target resource. All fields must be supplied; omitted fields may be overwritten with null or defaults.
    - `PATCH`: Partial update. Only the modified fields are sent (e.g., updating only `status` from 'Applied' to 'Interview' during Kanban drag-and-drop).
- **Q6: Why separate backend and frontend folders with independent package.json files?**
  - *Answer*: Separation of concerns and independent deployment boundaries. Backend packages (`pg`, `bcrypt`, server environments) should not bleed into frontend bundles, reducing attack surface and bundle size.
- **Q7: What is the difference between `pg.Client` and `pg.Pool` in PostgreSQL Node.js driver?**
  - *Answer*: `Client` represents a single persistent connection to the database (sequential queries, high handshake overhead per request). `Pool` maintains a cache of reusable database connections that can handle multiple concurrent requests without dropping or continuously re-opening connections, which is essential for web servers.
- **Q8: How do you handle transitive vulnerabilities in dev dependencies (e.g., nodemon)?**
  - *Answer*: Trace the dependency tree using `npm audit`. Many legacy dev tools pull deep transitive dependencies with vulnerabilities. In modern Node.js (v18+), native flags like `node --watch` replace bloated dev packages like nodemon entirely with zero third-party dependencies and zero attack surface.
- **Q9: Why is `credentials: true` required in CORS configuration when using JWT cookies?**
  - *Answer*: By default, browsers block sending and setting cookies in cross-origin requests (e.g. frontend at localhost:5173 requesting backend at localhost:5000). Enabling `credentials: true` on both the backend CORS policy and the frontend client (via `withCredentials: true`) explicitly instructs the browser to allow transmitting and storing `httpOnly` authentication cookies across origins.
- **Q10: Why separate `app.js` (Express configuration) and `server.js` (server.listen)?**
  - *Answer*: Separation of concerns for testability. `app.js` exports the configured Express application without binding to a physical network port. In integration tests (e.g. Supertest), tests can invoke routes directly in memory without starting a live HTTP server, preventing 'EADDRINUSE' port collisions.
- **Q11: What happens if `express.json()` is placed after routes, or omitted?**
  - *Answer*: Express cannot parse incoming JSON payloads into JavaScript objects natively. If omitted or placed after routes, `req.body` evaluates to `undefined` inside route handlers, causing POST/PATCH requests to fail.
- **Q12: Why commit `.env.example` but gitignore `.env`?**
  - *Answer*: `.env` contains real credentials (passwords, private API keys) and must never be exposed publicly. `.env.example` acts as a safe documentation template showing which environment variable keys are required to run the project.
- **Q13: What is SQL Injection (SQLi) and how do Parameterized Queries prevent it?**
  - *Answer*: SQL Injection occurs when untrusted user input is directly concatenated into a raw SQL query string (e.g. `SELECT * FROM users WHERE email = '${email}'`). Attackers can inject malicious SQL clauses (like `' OR '1'='1`). Parameterized queries (using placeholders like `$1`, `$2`) separate query structure from user data. The database driver compiles the SQL statement first and treats user parameters strictly as literal values, completely neutralizing injection vectors.

---

## 📅 Phase 3: Frontend Architecture, Auth Client & Routing

### 💡 Core Concepts Mastered
1. **Axios Interceptors & withCredentials**:
   - `withCredentials: true`: Tells the browser to include cross-origin cookies (our `refreshToken`) during API calls.
   - Request Interceptor: Automatically injects `Authorization: Bearer <token>` into outgoing HTTP headers before any request leaves the client, eliminating redundant manual header attachments in every component.
   - Response Interceptor: Listens globally for HTTP responses. If a 401 Unauthorized occurs on protected routes, it immediately purges invalid sessions from local state.
2. **React Context for Authentication State**:
   - Centralizes authentication logic (`user`, `token`, `login`, `register`, `logout`) in a single provider (`AuthContext`).
   - Any component can consume session state via `useAuth()` without prop-drilling across the component hierarchy.
3. **Client-side Route Guards (`ProtectedRoute` & `PublicOnlyRoute`)**:
   - `ProtectedRoute`: Evaluates session validity before rendering nested `<Outlet />`. Unauthenticated visitors are automatically routed to `/login`.
   - `PublicOnlyRoute`: Prevents logged-in users from seeing redundant login/registration screens, redirecting them directly to `/dashboard`.
4. **Vite vs Webpack / Create-React-App**:
   - Vite leverages native ES modules (ESM) in the browser, eliminating the need to bundle the entire codebase upfront during local development. Result: sub-second server startup and instant Hot Module Replacement (HMR).

### ❓ Placement & Interview Counter-Questions
- **Q14: Why do we store the JWT Access Token in memory/localStorage while storing the Refresh Token in an httpOnly cookie?**
  - *Answer*: Defense-in-depth against XSS and CSRF:
    - If an attacker injects malicious JavaScript (XSS), they cannot read or steal an `httpOnly` cookie via `document.cookie`.
    - Short-lived Access Tokens (e.g., 15 minutes) limit the attack window if captured.
    - Long-lived Refresh Tokens (e.g., 7 days) reside safely in `httpOnly`, `SameSite=Strict` cookies, allowing silent re-authentication without exposing secrets to client-side scripts.
- **Q15: What is the purpose of `<Outlet />` in React Router v6?**
  - *Answer*: `<Outlet />` acts as a placeholder component inside parent route layouts (e.g., `ProtectedRoute` or a dashboard layout). It renders whichever child route matches the current URL, enabling layout reusability and declarative route guarding.

---

## 📅 Phase 5: Resume Vault & AI Analysis Engine

### 💡 Core Concepts Mastered
1. **Multipart/Form-Data Handling with Multer**:
   - Standard body parsers (`express.json()`, `express.urlencoded()`) cannot parse binary file uploads.
   - `multer` streams multipart data, validates MIME types (`application/pdf`), enforces file size limits (5MB), and writes files using unique filenames (`crypto.randomUUID()`) to avoid disk naming collisions.
2. **Text Extraction from PDF (`pdf-parse`)**:
   - Parses the binary PDF document stream and extracts plain text characters.
   - Distinguishes between text-based digital PDFs and scanned image/flat PDFs (which yield near-zero extractable characters and require OCR or prompt warning to the user).
3. **Structured JSON Output & Constrained Prompting**:
   - LLMs by default generate conversational prose with markdown fences (````json ... ````).
   - Constrained prompting instructs the LLM to output pure JSON matching a strict schema (ATS score, candidate level, technical skills, improvement areas, action items).
   - Response sanitization strips potential markdown delimiters before calling `JSON.parse()`.
4. **PostgreSQL JSONB for Flexible Semi-Structured AI Results**:
   - Rather than creating 15 separate relational tables for nested resume scores, recommendations, and skill lists, Gemini analysis is stored in a `JSONB` column.
   - `JSONB` parses and stores the payload in a decomposed binary format that supports indexing and query filtering (e.g. `WHERE analysis->>'ats_score' > '75'`).

### ❓ Placement & Interview Counter-Questions
- **Q16: Why store files on disk/object storage (S3/GCS) and only store file paths in PostgreSQL, instead of storing raw files as BYTEA in the DB?**
  - *Answer*: Storing large binary files directly inside database tables bloats database memory buffers, slows down backups and replications, and degrades query cache efficiency. Storing files on disk (or cloud object storage) and keeping only the path/metadata in the database keeps the database lean, fast, and optimized for indexing and transactions.
- **Q17: Why did we choose `JSONB` instead of plain `JSON` or `TEXT` in PostgreSQL for the resume analysis?**
  - *Answer*: `TEXT` requires application-level parsing. `JSON` stores exact text as entered (re-parsed on every read, slow). `JSONB` stores data in a parsed binary format, validates JSON syntax on write, removes redundant whitespace, and critically supports indexing (`GIN` indexes) for sub-field search and querying directly inside SQL.

---

## 📅 Phase 6: AI Mock Interview Engine

### 💡 Core Concepts Mastered
1. **Stateful Multi-Turn Database Modeling + Composite Uniqueness**:
   - `mock_sessions` tracks macro state (`status`, `current_turn`, `overall_score`, `verdict`, `final_summary`).
   - `mock_questions` stores per-turn prompts, user answers, timings, and rubric metrics (`clarity_score`, `correctness_score`, `depth_score`).
   - `UNIQUE (session_id, turn_number)` prevents race-condition duplicate turn inserts if a client accidentally double-submits.
2. **External AI Latency Outside Database Transactions**:
   - Calling slow external HTTP APIs (Gemini 1–4s) *inside* a `BEGIN ... COMMIT` transaction holds DB pool connections idle under lock and exhausts the pool under load.
   - Instead: load context ➔ call Gemini AI ➔ open transaction only for fast atomic SQL writes.
3. **LLM Prompt Injection Guardrails & Output Validation**:
   - Wrap untrusted user answers inside explicit XML boundaries (`<candidate_answer>...</candidate_answer>`) after stripping closing-tag spoof attempts.
   - Enforce native JSON mode (`responseMimeType: 'application/json'`) + deterministic regex fallback + integer clamping so PostgreSQL `CHECK` constraints never fail on out-of-range AI outputs.

### ❓ Placement & Interview Counter-Questions
- **Q18: Why should external API calls (like LLMs or payment gateways) NEVER run inside an open SQL transaction?**
  - *Answer*: Database transactions hold connections from the finite pool (e.g. `max: 20`) and row locks for their entire duration. An external HTTP call can hang for seconds or time out, quickly exhausting all pool connections and causing cascading timeouts across unrelated endpoints. Perform network calls first, then commit state atomically in milliseconds.
- **Q19: How do you protect an AI-graded feature from prompt injection by users?**
  - *Answer*: Use defense-in-depth: isolate untrusted text in explicit delimiter tags, strip delimiter-escape patterns, state explicit instruction-hierarchy boundaries in the prompt, enforce strict output schemas + server-side numeric clamping (`1..10`, `0..100`), and verify state transitions (`status === 'in_progress'`, `answered_at IS NULL`) strictly on the backend.




