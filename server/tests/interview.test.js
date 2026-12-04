import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Interview from "../models/Interview.js";
import { getQuestions } from "../services/questionProvider.js";
import {
  parseJsonResponse,
  clampScore,
  generateWithFallback,
} from "../services/geminiService.js";
import {
  createInterview,
  startInterview,
  saveAnswer,
  completeInterview,
} from "../controllers/interviewController.js";

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("questionProvider", () => {
  it("returns exact count with sequential questionIds prioritizing skill and difficulty", () => {
    const questions = getQuestions({
      skills: ["React", "Node.js"],
      difficulty: "Medium",
      count: 4,
    });

    assert.equal(questions.length, 4);
    assert.deepEqual(
      questions.map((q) => q.questionId),
      ["q1", "q2", "q3", "q4"]
    );
    assert.ok(
      questions.some((q) => q.skill === "React" && q.difficulty === "Medium")
    );
  });

  it("falls back across difficulties and other skills when requested count exceeds exact matches", () => {
    const questions = getQuestions({
      skills: ["Python"],
      difficulty: "Hard",
      count: 6,
    });

    assert.equal(questions.length, 6);
    assert.equal(questions[0].skill, "Python");
    assert.equal(questions[0].difficulty, "Hard");
  });
});

describe("geminiService helpers and failure recovery", () => {
  it("parses fenced JSON and clamps scores between 0 and 100", () => {
    const parsed = parseJsonResponse('```json\n{"score": 105}\n```');
    assert.equal(parsed.score, 105);
    assert.equal(clampScore(120), 100);
    assert.equal(clampScore(-10), 0);
    assert.equal(clampScore(74.6), 75);
  });

  it("retries transient 503 errors and falls back to secondary model", async () => {
    const calledModels = [];
    const mockAi = {
      models: {
        async generateContent({ model }) {
          calledModels.push(model);
          if (model === "gemini-2.5-flash") {
            const err = new Error("High demand");
            err.status = 503;
            throw err;
          }
          return { text: '{"ok":true}' };
        },
      },
    };

    const result = await generateWithFallback(mockAi, {
      contents: "test",
      responseJsonSchema: {},
    });

    assert.equal(result.text, '{"ok":true}');
    assert.deepEqual(calledModels, [
      "gemini-2.5-flash",
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
    ]);
  });

  it("does not retry non-retryable 403 errors", async () => {
    let attempts = 0;
    const mockAi = {
      models: {
        async generateContent() {
          attempts += 1;
          const err = new Error("Forbidden");
          err.status = 403;
          throw err;
        },
      },
    };

    await assert.rejects(
      () =>
        generateWithFallback(mockAi, {
          contents: "test",
          responseJsonSchema: {},
        }),
      /Forbidden/
    );
    assert.equal(attempts, 1);
  });
});

describe("interviewController flows", () => {
  it("validates createInterview input", async () => {
    const req = {
      body: {
        role: "",
        skills: ["React"],
        difficulty: "Medium",
        questionCount: 5,
      },
    };
    const res = createMockRes();

    await createInterview(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /valid role/i);
  });

  it("creates and starts an interview session", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const doc = {
      _id: fakeId,
      role: "Full Stack Developer",
      skills: ["React", "Node.js"],
      difficulty: "Medium",
      questionCount: 2,
      questions: getQuestions({
        skills: ["React", "Node.js"],
        difficulty: "Medium",
        count: 2,
      }),
      answers: [],
      status: "created",
      startedAt: null,
      async save() {
        return this;
      },
    };

    const createMock = mock.method(Interview, "create", async () => doc);
    const findMock = mock.method(Interview, "findById", async () => doc);

    try {
      const createRes = createMockRes();
      await createInterview(
        {
          body: {
            role: "Full Stack Developer",
            skills: ["React", "Node.js"],
            difficulty: "Medium",
            questionCount: 2,
          },
        },
        createRes
      );
      assert.equal(createRes.statusCode, 201);
      assert.equal(createRes.body.data.questions.length, 2);

      const startRes = createMockRes();
      await startInterview({ params: { id: fakeId } }, startRes);
      assert.equal(startRes.statusCode, 200);
      assert.equal(startRes.body.data.status, "in-progress");
      assert.ok(startRes.body.data.startedAt instanceof Date);
    } finally {
      createMock.mock.restore();
      findMock.mock.restore();
    }
  });

  it("handles skipped answers, idempotent duplicates, and conflicting duplicates", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const doc = {
      _id: fakeId,
      role: "Backend Developer",
      skills: ["Node.js"],
      difficulty: "Easy",
      questionCount: 1,
      questions: [
        {
          questionId: "q1",
          question: "What is Node.js?",
          skill: "Node.js",
          difficulty: "Easy",
        },
      ],
      answers: [],
      status: "in-progress",
      async save() {
        return this;
      },
    };

    const findMock = mock.method(Interview, "findById", async () => doc);

    try {
      const skipRes = createMockRes();
      await saveAnswer(
        {
          params: { id: fakeId },
          body: { questionId: "q1", answer: "", skipped: true },
        },
        skipRes
      );
      assert.equal(skipRes.statusCode, 201);
      assert.equal(skipRes.body.data.skipped, true);

      // Idempotent retry of the same skip request
      const retryRes = createMockRes();
      await saveAnswer(
        {
          params: { id: fakeId },
          body: { questionId: "q1", answer: "", skipped: true },
        },
        retryRes
      );
      assert.equal(retryRes.statusCode, 200);
      assert.equal(doc.answers.length, 1);

      // Conflicting submission for the same questionId
      const conflictRes = createMockRes();
      await saveAnswer(
        {
          params: { id: fakeId },
          body: { questionId: "q1", answer: "Node runs JS", skipped: false },
        },
        conflictRes
      );
      assert.equal(conflictRes.statusCode, 409);
    } finally {
      findMock.mock.restore();
    }
  });

  it("completes an all-skipped interview with a transparent 0/100 report", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const doc = {
      _id: fakeId,
      role: "Frontend Developer",
      skills: ["React"],
      status: "in-progress",
      answers: [
        {
          questionId: "q1",
          question: "What is Virtual DOM?",
          skipped: true,
          answer: "",
          evaluation: null,
        },
      ],
      completedAt: null,
      report: null,
      async save() {
        return this;
      },
    };

    const findMock = mock.method(Interview, "findById", async () => doc);

    try {
      const res = createMockRes();
      await completeInterview({ params: { id: fakeId } }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.data.status, "completed");
      assert.equal(res.body.data.report.overallScore, 0);
      assert.match(res.body.data.report.summary, /skipped/i);
    } finally {
      findMock.mock.restore();
    }
  });
});
