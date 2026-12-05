# InterviewAI — AI-Powered Voice Mock Interview Platform

An AI-powered mock interview platform that helps candidates practice technical interviews through voice interaction and receive structured, AI-generated feedback on their answers.

**Live Demo:** https://ai-mock-interview-apps.netlify.app/

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Application Architecture](#application-architecture)
- [How It Works](#how-it-works)
- [Question Provider Integration](#question-provider-integration)
- [AI Evaluation System](#ai-evaluation-system)
- [Database Design](#database-design)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)

---

## Overview

InterviewAI is a full-stack application designed to make technical interview preparation more interactive and accessible.

Candidates can configure an interview based on their target role, technical skills, difficulty level, and preferred number of questions.

The application acts as a voice-based interviewer: it reads questions aloud, captures spoken answers, displays editable transcripts, and uses Google Gemini to evaluate responses.

At the end of an interview, candidates receive a performance report highlighting their strengths and areas for improvement.

The main goal is to provide a simple and practical environment where candidates can practice answering technical questions and improve their interview skills.

## Features

### 1. Custom Interview Setup

- Select a target job role.
- Choose multiple technical skills or topics.
- Select Easy, Medium, or Hard difficulty.
- Choose the number of questions.
- Review the interview configuration before starting.

Supported topics include React, Node.js, JavaScript, MongoDB, DSA, SQL, System Design, Express.js, HTML & CSS, and Python.

### 2. Voice-Based Interview Experience

- Text-to-Speech reads interview questions aloud.
- Speech-to-Text captures spoken answers.
- Live transcripts are displayed in an editable text area.
- Candidates can also type answers manually.
- Repeat questions when needed.
- Start and stop voice recording.
- Submit answers, skip questions, or end the interview.
- Clear interview states: Ready, Speaking, Listening, Processing, and Completed.

### 3. AI-Powered Answer Evaluation

Google Gemini evaluates submitted answers across five criteria:

| Evaluation Criteria | What It Measures |
|---|---|
| Technical Accuracy | Correctness of the technical explanation |
| Depth of Knowledge | Understanding of the topic |
| Clarity | How clearly the answer is explained |
| Relevance | How closely the answer addresses the question |
| Communication | Overall explanation and presentation |

Each evaluated answer receives scores and written feedback.

Unclear or very short answers can be flagged as unreliable instead of being presented with an unnecessarily confident score.

### 4. Performance Report

After completing an interview, candidates can review:

- Overall performance score.
- Individual answer evaluations.
- Strengths.
- Areas that need improvement.
- AI-generated performance summary.

### 5. Interview History

- Interview sessions are stored in MongoDB.
- Previous sessions can be viewed from the History page.
- Saved answers and reports can be reviewed.
- Session information is retained across page refreshes.

### 6. Error Handling and Recovery

The application includes handling for common voice and service errors, including:

- Microphone permission denied.
- Microphone or audio device unavailable.
- Speech recognition network errors.
- No speech detected.
- AI service temporarily unavailable.
- Duplicate answer submissions.

Manual text input provides an alternative when speech recognition is unavailable.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite |
| Styling | Tailwind CSS v4 |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| AI Evaluation | Google Gemini API |
| AI SDK | `@google/genai` |
| Speech-to-Text | Browser Web Speech API |
| Text-to-Speech | Browser SpeechSynthesis API |
| Deployment | Netlify, Render |
| Testing | Node.js built-in test runner |

---

## Application Architecture

The application follows a modular client-server architecture.

```text
                 Candidate
                     |
                     v
          React Frontend (Vite)
                     |
              REST API Requests
                     |
                     v
          Node.js + Express Backend
                     |
          +----------+----------+
          |                     |
          v                     v
   Question Provider       Gemini Service
          |                     |
          v                     v
    Mock Questions        AI Evaluation
          |                     |
          +----------+----------+
                     |
                     v
                MongoDB
                     |
                     v
          Interview History
          and Performance Report
```

### Project Structure

```text
ai-mock-interview/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Interview.jsx
│   │   │   ├── InterviewStatus.jsx
│   │   │   ├── Loading.jsx
│   │   │   └── Navbar.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Setup.jsx
│   │   │   ├── History.jsx
│   │   │   └── Report.jsx
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   └── App.jsx
│   │
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   └── interviewController.js
│   │
│   ├── models/
│   │   └── Interview.js
│   │
│   ├── routes/
│   │   └── interviewRoutes.js
│   │
│   ├── services/
│   │   ├── geminiService.js
│   │   └── questionProvider.js
│   │
│   ├── tests/
│   │   └── interview.test.js
│   │
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── .gitignore
```

---

## How It Works

1. **Configure:** The candidate selects a role, skills, difficulty, and question count.
2. **Create Session:** The frontend sends the configuration to the backend.
3. **Generate Questions:** The question provider returns questions matching the selected topics.
4. **Start Interview:** Questions are presented one at a time.
5. **Voice Interaction:** Browser speech services read questions aloud and capture spoken answers.
6. **Submit Answer:** The answer is sent to the backend for evaluation.
7. **AI Feedback:** Gemini evaluates the answer and returns structured scores and feedback.
8. **Save Progress:** Interview information and evaluations are stored in MongoDB.
9. **Generate Report:** The backend prepares the overall report after the interview is completed.
10. **Review:** The candidate can view the report and access previous sessions through Interview History.

---

## Question Provider Integration

The application uses an isolated question-provider adapter located at:

`server/services/questionProvider.js`

The provider exposes the following interface:

```js
getQuestions({
  skills,
  difficulty,
  count
});
```

The rest of the backend consumes normalized question objects, keeping question generation separate from interview session management.

### Why a Mock Provider?

The official MargdarshakAI question-generation API documentation and server-to-server access were not available for integration.

Instead of guessing or reverse-engineering private endpoints, a representative mock question dataset was implemented.

The provider follows this matching strategy:

1. Match the selected skill and difficulty.
2. Use other difficulty levels for the selected skills if needed.
3. Use general fallback questions when required to meet the requested count.

The adapter is isolated so that an official MargdarshakAI integration can be added later without redesigning the entire application.

---

## AI Evaluation System

The backend integrates Google Gemini through the official `@google/genai` SDK.

The Gemini service is responsible for:

- Evaluating individual answers.
- Returning structured JSON feedback.
- Producing scores across five evaluation criteria.
- Generating the final interview summary.
- Identifying strengths and improvement areas.

The evaluation service validates returned scores and handles temporary model-service failures through its configured retry and fallback logic.

**Important:** AI-generated scores are intended as practice feedback, not as a definitive assessment of a candidate's professional ability.

---

## Database Design

The application uses MongoDB with Mongoose.

The main model is `Interview`.

### Interview Session

Stores:

- Target role.
- Selected skills.
- Difficulty.
- Question count.
- Session status.
- Start and completion timestamps.

### Questions

Each question stores:

- Question ID.
- Question text.
- Related skill.
- Difficulty.

### Answers

Each answer stores:

- Question ID.
- Question text.
- Candidate response.
- Whether the question was skipped.
- Answer timestamp.
- Evaluation results.

### Evaluation

Each evaluation contains:

- Technical accuracy.
- Depth of knowledge.
- Clarity.
- Relevance.
- Communication.
- Written feedback.
- Reliability indicator and note.

### Final Report

Stores:

- Overall score.
- Strengths.
- Improvement areas.
- Final summary.

Questions, answers, evaluations, and reports are embedded in the interview document to make session retrieval and report access straightforward.

---

## Getting Started

### Prerequisites

Before running the application, make sure you have:

- Node.js v20 or above.
- npm.
- MongoDB Atlas account or a local MongoDB instance.
- Google Gemini API key.
- Google Chrome or Microsoft Edge for the recommended speech-recognition experience.

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ai-mock-interview
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Backend Setup

Open a terminal:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open a second terminal from the project root:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory.

Start the frontend:

```bash
npm run dev
```

Open:

`http://localhost:5173`

---

## Environment Variables

### Backend — `server/.env`

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
```

### Frontend — `client/.env`

```env
VITE_API_URL=http://localhost:5000/api
```

**Security Notes:**

- Never commit `.env` files to GitHub.
- Never expose the Gemini API key in frontend code.
- Keep API credentials in backend environment variables.
- Use `.env.example` files to document required configuration without exposing secrets.

---

## API Documentation

Base URL:

```text
http://localhost:5000/api
```

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health check |
| POST | `/interviews` | Create an interview session |
| GET | `/interviews` | Get recent interview sessions |
| GET | `/interviews/:id` | Get interview details |
| POST | `/interviews/:id/start` | Start an interview |
| POST | `/interviews/:id/answers` | Submit an answer |
| POST | `/interviews/:id/complete` | Complete the interview and generate a report |
| DELETE | `/interviews/:id` | Delete an interview session |

### Example: Create an Interview

```json
{
  "role": "Full Stack Developer",
  "skills": ["React", "Node.js", "MongoDB"],
  "difficulty": "Medium",
  "questionCount": 5
}
```

### Example: Submit an Answer

```json
{
  "questionId": "q1",
  "answer": "React is a JavaScript library used to build user interfaces."
}
```

---

## Testing

### Backend Tests

Run:

```bash
cd server
npm test
```

The backend test suite uses Node.js's built-in `node:test` runner.

The documented test coverage includes:

- Question matching and fallback behavior.
- Evaluation response parsing and score validation.
- Temporary Gemini service failure handling.
- Interview input validation.
- Session creation and starting.
- Skipped answers.
- Duplicate answer submission handling.
- Conflicting answer rejection.
- Report generation scenarios.

### Frontend Checks

Run:

```bash
cd client
npm run lint
npm run build
```

These commands check frontend code quality and production build compilation.

### Manual Testing

The application should also be tested for:

- Interview setup and question selection.
- Voice playback.
- Microphone permission handling.
- Speech transcription and manual answer input.
- Answer submission and feedback.
- Final report generation.
- History and session persistence.
- Recovery after temporary service failures.

---

## Deployment

The application is deployed using separate frontend and backend services.

| Component | Platform |
|---|---|
| Frontend | Netlify |
| Backend | Render |
| Database | MongoDB Atlas |
| AI Service | Google Gemini API |

### Frontend Configuration

Set the following environment variable in Netlify:

```env
VITE_API_URL=https://YOUR_RENDER_BACKEND_URL/api
```

### Backend Configuration

Set the following environment variables in Render:

```env
PORT=5000
CLIENT_URL=https://YOUR_NETLIFY_FRONTEND_URL
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
```

After changing frontend environment variables, trigger a new frontend deployment.

---

## Known Limitations

- The current question provider uses a representative mock dataset; the official MargdarshakAI question-generation flow is not connected.
- Speech recognition depends on browser and operating-system support. Chrome and Edge are recommended.
- Microphone access is required for spoken answers. Manual typing is available as a fallback.
- Gemini evaluation and report generation require an internet connection and a working API configuration.
- User authentication is not implemented. Interview sessions are currently stored globally rather than being associated with individual candidate accounts.
- AI-generated feedback is for interview practice and should not be treated as a formal hiring decision.

---

## Future Improvements

With additional development time, the application could be improved by adding:

- User authentication using JWT or OAuth.
- Candidate-specific interview history.
- Official MargdarshakAI question-generation integration when access is provided.
- Cloud-based speech recognition as an alternative for unsupported browsers.
- Direct resume-based and job-description-based question generation.
- Improved report analytics and progress tracking.
- Better session restoration after refresh.
- Additional accessibility and mobile usability improvements.

---

## Author

**Developed as a Full Stack Developer Intern assignment for Get Set Skilled / MargdarshakAI.**

The project demonstrates full-stack development, REST API design, database integration, browser-based voice interaction, and AI-powered interview evaluation.

---

## Final Note

InterviewAI was built to make technical interview practice more interactive by combining voice-based conversations with structured AI feedback.

The project keeps its question provider, evaluation service, backend APIs, and frontend components modular so that future integrations and improvements can be added without rebuilding the application from scratch.
