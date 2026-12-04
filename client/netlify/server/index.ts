// @ts-nocheck
import express from "express";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { interviews } from "../../db/schema.ts";
import { getQuestions } from "./questionProvider.js";
import { evaluateAnswer, generateInterviewReport } from "./geminiService.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Keep the response shape the frontend expects (Mongo-style `_id`).
const toClient = (row, { withAnswers = true } = {}) => {
  if (!row) return row;
  const { id, ...rest } = row;
  const out = { _id: id, ...rest };
  if (!withAnswers) delete out.answers;
  return out;
};

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const sendServerError = (res, error, fallbackMessage) => {
  if (error?.status === 503 || error?.status === 429) {
    return fail(
      res,
      503,
      "AI service is temporarily busy due to high demand. Please try again in a few seconds."
    );
  }
  return fail(res, 500, fallbackMessage);
};

const loadInterview = async (req, res) => {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    fail(res, 400, "Invalid interview ID.");
    return null;
  }
  const [row] = await db.select().from(interviews).where(eq(interviews.id, id));
  if (!row) {
    fail(res, 404, "Interview not found.");
    return null;
  }
  return row;
};

const updateInterview = async (id, values) => {
  const [row] = await db
    .update(interviews)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(interviews.id, id))
    .returning();
  return row;
};

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ success: true, message: "Backend is healthy", timestamp: new Date().toISOString() });
});

// Create interview
router.post("/interviews", async (req, res) => {
  try {
    const { role, skills, difficulty = "Medium", questionCount = 5 } = req.body || {};

    if (!role || typeof role !== "string" || !role.trim()) {
      return fail(res, 400, "A valid role is required.");
    }
    if (!Array.isArray(skills) || skills.length === 0) {
      return fail(res, 400, "Select at least one skill.");
    }
    if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
      return fail(res, 400, "Invalid difficulty.");
    }
    const parsedCount = Number(questionCount);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 20) {
      return fail(res, 400, "Question count must be between 1 and 20.");
    }
    const cleanSkills = skills
      .filter((s) => typeof s === "string")
      .map((s) => s.trim())
      .filter(Boolean);
    if (cleanSkills.length === 0 || cleanSkills.length !== skills.length) {
      return fail(res, 400, "Skills must be valid text values.");
    }

    const questions = getQuestions({ skills: cleanSkills, difficulty, count: parsedCount });

    const [row] = await db
      .insert(interviews)
      .values({
        role: role.trim(),
        skills: cleanSkills,
        difficulty,
        questionCount: parsedCount,
        questions,
        answers: [],
        status: "created",
      })
      .returning();

    return res.status(201).json({
      success: true,
      message: "Interview created successfully.",
      data: toClient(row),
    });
  } catch (error) {
    console.error("Create interview error:", error);
    return fail(res, 500, "Could not create interview.");
  }
});

// List interviews
router.get("/interviews", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(interviews)
      .orderBy(desc(interviews.createdAt))
      .limit(50);
    return res.json({
      success: true,
      data: rows.map((r) => toClient(r, { withAnswers: false })),
    });
  } catch (error) {
    console.error("Get interviews error:", error);
    return fail(res, 500, "Could not fetch interviews.");
  }
});

// Get one interview
router.get("/interviews/:id", async (req, res) => {
  try {
    const row = await loadInterview(req, res);
    if (!row) return;
    return res.json({ success: true, data: toClient(row) });
  } catch (error) {
    console.error("Get interview error:", error);
    return fail(res, 500, "Could not fetch interview.");
  }
});

// Start interview
router.post("/interviews/:id/start", async (req, res) => {
  try {
    const row = await loadInterview(req, res);
    if (!row) return;
    if (row.status === "completed") {
      return fail(res, 409, "This interview is already completed.");
    }
    const updated = await updateInterview(row.id, {
      status: "in-progress",
      startedAt: row.startedAt || new Date(),
    });
    return res.json({ success: true, message: "Interview started.", data: toClient(updated) });
  } catch (error) {
    console.error("Start interview error:", error);
    return fail(res, 500, "Could not start interview.");
  }
});

// Save an answer (or skip)
router.post("/interviews/:id/answers", async (req, res) => {
  try {
    const { questionId, answer = "", skipped = false } = req.body || {};

    if (!UUID_RE.test(req.params.id)) {
      return fail(res, 400, "Invalid interview ID.");
    }
    if (typeof questionId !== "string" || !questionId.trim()) {
      return fail(res, 400, "A valid questionId is required.");
    }

    const isSkipped = Boolean(skipped);
    const cleanAnswer = typeof answer === "string" ? answer.trim() : "";
    if (!isSkipped && (cleanAnswer.length === 0 || cleanAnswer.length > 10000)) {
      return fail(res, 400, "Provide a valid answer (maximum 10,000 characters).");
    }

    const row = await loadInterview(req, res);
    if (!row) return;

    if (row.status !== "in-progress") {
      return fail(res, 409, "Interview is not accepting answers.");
    }

    const selectedQuestion = row.questions.find((q) => q.questionId === questionId);
    if (!selectedQuestion) {
      return fail(res, 400, "Question does not belong to this interview.");
    }

    const existing = row.answers.find((a) => a.questionId === questionId);
    if (existing) {
      if (
        Boolean(existing.skipped) === isSkipped &&
        existing.answer === (isSkipped ? "" : cleanAnswer)
      ) {
        return res.json({ success: true, message: "Answer was already saved.", data: existing });
      }
      return fail(res, 409, "An answer has already been submitted for this question.");
    }

    let evaluation = null;
    if (!isSkipped) {
      evaluation = await evaluateAnswer({
        role: row.role,
        skill: selectedQuestion.skill,
        difficulty: selectedQuestion.difficulty,
        question: selectedQuestion.question,
        answer: cleanAnswer,
      });
    }

    const newAnswer = {
      questionId,
      question: selectedQuestion.question,
      skill: selectedQuestion.skill,
      difficulty: selectedQuestion.difficulty,
      answer: isSkipped ? "" : cleanAnswer,
      skipped: isSkipped,
      answeredAt: new Date().toISOString(),
      evaluation,
    };

    // Re-read answers right before writing to avoid dropping a concurrent save.
    const [fresh] = await db.select().from(interviews).where(eq(interviews.id, row.id));
    const answers = (fresh?.answers || []).filter((a) => a.questionId !== questionId);
    answers.push(newAnswer);
    await updateInterview(row.id, { answers });

    return res.status(201).json({
      success: true,
      message: isSkipped ? "Question skipped." : "Answer saved successfully.",
      data: newAnswer,
    });
  } catch (error) {
    console.error("Save answer error:", error);
    return sendServerError(res, error, "Could not save answer.");
  }
});

// Complete interview
router.post("/interviews/:id/complete", async (req, res) => {
  try {
    const row = await loadInterview(req, res);
    if (!row) return;

    if (row.status === "completed") {
      return res.json({
        success: true,
        message: "Interview is already completed.",
        data: toClient(row),
      });
    }
    if (row.answers.length === 0) {
      return fail(res, 400, "Submit or skip at least one question before completing.");
    }

    const evaluated = row.answers.filter((a) => !a.skipped && a.evaluation);
    if (row.answers.some((a) => !a.skipped && !a.evaluation)) {
      return fail(res, 409, "Some answers are not evaluated yet.");
    }

    let report;
    if (evaluated.length === 0) {
      report = {
        overallScore: 0,
        strengths: [],
        improvements: [
          "All questions in this session were skipped. Try answering questions out loud or in text to receive AI feedback.",
          "Focus on explaining core concepts step by step with practical examples.",
        ],
        summary:
          "No answers were submitted for evaluation in this session because all recorded questions were skipped.",
      };
    } else {
      const dims = ["technicalAccuracy", "depth", "clarity", "relevance", "communication"];
      const scores = dims.map(
        (d) => evaluated.reduce((sum, a) => sum + a.evaluation[d], 0) / evaluated.length
      );
      const overallScore = Math.round(scores.reduce((s, v) => s + v, 0) / scores.length);

      const ai = await generateInterviewReport({
        role: row.role,
        skills: row.skills,
        answers: row.answers.map((a) => ({
          question: a.question,
          skipped: Boolean(a.skipped),
          answer: a.answer,
          evaluation: a.evaluation,
        })),
      });

      report = {
        overallScore,
        strengths: ai.strengths,
        improvements: ai.improvements,
        summary: ai.summary,
      };
    }

    const updated = await updateInterview(row.id, {
      report,
      status: "completed",
      completedAt: new Date(),
    });

    return res.json({
      success: true,
      message: "Interview report generated successfully.",
      data: toClient(updated),
    });
  } catch (error) {
    console.error("Complete interview error:", error);
    return sendServerError(res, error, "Could not generate interview report.");
  }
});

// Delete interview
router.delete("/interviews/:id", async (req, res) => {
  try {
    if (!UUID_RE.test(req.params.id)) {
      return fail(res, 400, "Invalid interview ID.");
    }
    const deleted = await db
      .delete(interviews)
      .where(eq(interviews.id, req.params.id))
      .returning({ id: interviews.id });
    if (deleted.length === 0) {
      return fail(res, 404, "Interview not found.");
    }
    return res.json({ success: true, message: "Interview deleted successfully." });
  } catch (error) {
    console.error("Delete interview error:", error);
    return fail(res, 500, "Could not delete interview.");
  }
});

app.use("/api", router);

app.use((req, res) => fail(res, 404, "Route not found"));

app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return fail(res, 400, "Invalid JSON payload.");
  }
  return fail(res, err.statusCode || 500, err.message || "Internal server error");
});

export const config = { path: "/api/*" };

app.listen(process.env.PORT || 3000);
