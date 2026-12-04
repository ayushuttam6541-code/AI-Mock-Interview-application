# InterviewAI — AI Voice Mock Interview Application

A full-stack mock-interview application where an AI interviewer asks technical questions aloud, captures spoken candidate responses as live transcripts, evaluates each answer across five structured criteria using Google Gemini, and generates a persisted performance report.

---

## Live Demo : https://ai-mock-interview-apps.netlify.app/

## Key Features

- **Configurable Interview Setup:** Select a target role, multiple technical skills/topics (`React`, `Node.js`, `JavaScript`, `MongoDB`, `DSA`, `SQL`, `System Design`, `Express.js`, `HTML & CSS`, `Python`), difficulty (`Easy`, `Medium`, `Hard`), and question count (`3`, `5`, `10`, `15`), with a pre-start configuration summary.
- **Voice Interview Agent:**
  - **Text-to-Speech (TTS):** Reads each question aloud using the Web Speech API (`window.speechSynthesis`) with a **Repeat Question** control.
  - **Speech-to-Text (STT):** Captures spoken answers via `SpeechRecognition` / `webkitSpeechRecognition` into a live, editable transcript box (also supports typing directly if speech is unavailable).
  - **Clear Session States:** Displays `Ready`, `Speaking`, `Listening`, `Processing`, and `Completed` states while preventing duplicate submissions.
  - **Recovery Guidance:** Handles microphone permission denial (`not-allowed`), missing devices (`audio-capture`), network interruptions (`network`), no-speech events, and TTS failures with actionable recovery guidance and text-input fallback.
- **AI Evaluation & Structured Report:**
  - Evaluates non-skipped answers across **Technical Accuracy**, **Depth of Knowledge**, **Clarity**, **Relevance**, and **Communication** (0–100 each) with per-question AI feedback.
  - Flags overly brief or unclear responses (`reliable: false`) with an explicit reliability note instead of presenting an unexplained confident score.
  - Handles skipped questions and all-skipped sessions transparently.
- **Persistence & History:** Stores sessions, question order, transcripts, evaluations, timestamps, and final reports in MongoDB so candidates can resume in-progress sessions or review past reports across page refreshes.

---

## Architecture Overview

```text
ai-mock-interview/
├── client/                     # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── components/         # Interview.jsx, InterviewStatus.jsx, Loading.jsx, Navbar.jsx
│   │   ├── pages/              # Dashboard.jsx, Setup.jsx, History.jsx, Report.jsx
│   │   ├── services/api.js     # Axios API client
│   │   └── App.jsx             # Workspace layout & client state orchestration
│   ├── .env.example            # Frontend env template (VITE_API_URL)
│   └── package.json
├── server/                     # Express 5 + Mongoose + @google/genai backend
│   ├── config/db.js            # MongoDB connection
│   ├── controllers/            # interviewController.js (session lifecycle & validation)
│   ├── models/Interview.js     # Mongoose schema for sessions, answers, evaluations, reports
│   ├── routes/interviewRoutes.js
│   ├── services/
│   │   ├── geminiService.js    # Gemini structured JSON evaluation & retry/fallback logic
│   │   └── questionProvider.js # Isolated question-provider adapter (mock dataset)
│   ├── tests/interview.test.js # Node built-in test suite (node --test)
│   ├── .env.example            # Backend env template
│   └── server.js               # Express entry point & CORS / error middleware
└── .gitignore                  # Excludes node_modules/, dist/, and .env files
```

---

## MargdarshakAI Question-Provider Boundary & Assumptions

- **Integration Boundary:** `server/services/questionProvider.js` is isolated behind a single `getQuestions({ skills, difficulty, count })` interface. The rest of the backend (`interviewController.js`) only consumes normalized question objects (`{ questionId, question, skill, difficulty }`).
- **Mock Adapter Choice:** Because no public/documented MargdarshakAI question-generation API endpoint or server-to-server token was available for external integration, private endpoints were not reverse-engineered and no credentials were hard-coded. Instead, `questionProvider.js` implements a representative mock question dataset and priority matching strategy:
  1. Exact `skill` + `difficulty` matches
  2. Additional difficulties for the selected `skills`
  3. General fallback questions to guarantee the requested question count
- **Swapping to Live Integration:** Replacing the mock bank with an official MargdarshakAI endpoint only requires updating `questionProvider.js` without touching controllers, database models, or frontend components.

---

## Setup Instructions

### Prerequisites
- Node.js `v20+` (tested on `v24.13.0`)
- MongoDB Atlas cluster or local MongoDB instance
- Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
- Google Chrome or Microsoft Edge (recommended for Web Speech API STT support)

### 1. Backend Setup
```bash
cd server
npm install
```
Copy `server/.env.example` to `server/.env` and fill in your values:
```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
```
Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd client
npm install
```
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```
Start the frontend dev server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## API Routes

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Backend health check |
| `POST` | `/interviews` | Create a new interview session (`role`, `skills`, `difficulty`, `questionCount`) |
| `GET` | `/interviews` | List recent interview sessions (up to 50, excluding heavy answer arrays) |
| `GET` | `/interviews/:id` | Fetch full session details, questions, answers, and report |
| `POST` | `/interviews/:id/start` | Transition session to `in-progress` and record `startedAt` |
| `POST` | `/interviews/:id/answers` | Save/skip an answer; evaluates non-skipped answers via Gemini before persisting |
| `POST` | `/interviews/:id/complete` | Compute overall score, generate final Gemini report, and mark `completed` |
| `DELETE` | `/interviews/:id` | Delete an interview session |

---

## Database Schema (`Interview`)

Stored in MongoDB via Mongoose (`server/models/Interview.js`):

- **Session metadata:** `role`, `skills[]`, `difficulty` (`Easy` | `Medium` | `Hard`), `questionCount`, `status` (`created` | `in-progress` | `completed`), `startedAt`, `completedAt`, `createdAt`, `updatedAt`.
- **Ordered questions (`questions[]`):** `{ questionId, question, skill, difficulty }`.
- **Answers (`answers[]`):** `{ questionId, question, skill, difficulty, answer, skipped, answeredAt, evaluation }`.
  - **Embedded `evaluation`:** `{ technicalAccuracy, depth, clarity, relevance, communication, feedback, reliable, reliabilityNote }`.
- **Final report (`report`):** `{ overallScore, strengths[], improvements[], summary }`.

**Design Choice:** Embedding `questions`, `answers`, and `report` inside a single `Interview` document keeps session reads, resume flows, and report rendering atomic (one query per session) without multi-collection joins, while `GET /api/interviews` projects out `answers` to keep the history list lightweight.

---

## Provider Choices, Trade-offs & Known Limitations

1. **Speech-to-Text & Text-to-Speech (Browser Web Speech API):**
   - *Why:* Zero backend audio-streaming latency, no extra third-party audio API billing, and instant live interim transcripts.
   - *Trade-off / Limitation:* `SpeechRecognition` works best in Chromium-based browsers (Chrome/Edge) and depends on browser/OS speech services; Firefox/Safari support varies. A visible editable textarea fallback ensures candidates can always type or fix transcripts.
2. **LLM Evaluation & Report Generation (`@google/genai` — Gemini):**
   - *Why:* Structured JSON output (`responseMimeType: "application/json"` with `responseJsonSchema`) produces reliable, typed 5-dimension scores and feedback.
   - *Reliability Handling:* `geminiService.js` includes automatic retry + model fallback (`gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-3.8-flash`) for transient `429`/`503`/`5xx` spikes. If all models remain unavailable, `saveAnswer` returns HTTP `503` without corrupting session progress so the user can retry without losing their transcript.
   - *Limitation:* Answer evaluation happens synchronously per question; if a response is under 3 words or flagged by the model as unclear, it is marked `reliable: false` with an explicit note.
3. **Authentication Scope:**
   - No user login was implemented for this take-home scope; sessions are persisted globally in MongoDB and browsable on the History page.

---

## Testing & Verification

### Automated Checks
- **Backend Unit & Controller Tests (`server`):**
  ```bash
  cd server
  npm test
  ```
  Uses Node's built-in `node:test` runner (`server/tests/interview.test.js`) covering:
  - `questionProvider` exact matching, cross-difficulty fallback, and count guarantees
  - `geminiService` JSON parsing, score clamping, **503 transient failure retry + secondary model fallback**, and immediate fail-fast on `403`
  - `interviewController` input validation, session creation/start lifecycle, skipped answers, idempotent duplicate request handling, conflicting submission (`409`) rejection, and all-skipped report generation
- **Frontend Lint & Build (`client`):**
  ```bash
  cd client
  npm run lint
  npm run build
  ```

### Failure / Recovery Scenarios Verified
1. **Transient Gemini `503 UNAVAILABLE` spike:** Verified both via automated fallback test (`gemini-2.5-flash` returning `503` → retries and falls back to `gemini-2.5-flash-lite`) and controller behavior ensuring candidate progress is not corrupted on failure.
2. **Duplicate / conflicting answer submission:** Verified idempotent retry returns `200` without duplicating answers, while conflicting submissions for the same `questionId` return `409`.
3. **Speech / Microphone errors:** Handled `not-allowed`, `audio-capture`, `network`, and `no-speech` with targeted recovery messages and manual transcript fallback.

---

## What Would Be Improved With More Time

- User authentication (JWT / OAuth) so interview history is scoped per candidate.
- Server-side cloud STT fallback (e.g., Whisper / Deepgram) for browsers without `SpeechRecognition` support.
- Live integration with MargdarshakAI's resume/JD-based question generator once API access is provisioned.
- Resume-from-URL persistence (`?session=<id>`) so refreshing mid-interview restores the exact active interview view directly without navigating via History.
