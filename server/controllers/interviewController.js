import mongoose from "mongoose";
import Interview from "../models/Interview.js";
import { getQuestions } from "../services/questionProvider.js";
import {evaluateAnswer,generateInterviewReport} from "../services/geminiService.js";

const sendServerError = (res, error, fallbackMessage) => {
  if (error?.status === 503 || error?.status === 429) {
    return res.status(503).json({
      success: false,
      message:
        "AI service is temporarily busy due to high demand. Please try again in a few seconds.",
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// Create interview
export const createInterview = async (req, res) => {
  try {
    const {
      role,
      skills,
      difficulty = "Medium",
      questionCount = 5,
    } = req.body;

    if (!role || typeof role !== "string" || !role.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid role is required.",
      });
    }

    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select at least one skill.",
      });
    }

    if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty.",
      });
    }

    const parsedCount = Number(questionCount);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 20) {
      return res.status(400).json({
        success: false,
        message: "Question count must be between 1 and 20.",
      });
    }

    const cleanSkills = skills
      .filter((skill) => typeof skill === "string")
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (cleanSkills.length === 0 || cleanSkills.length !== skills.length) {
      return res.status(400).json({
        success: false,
        message: "Skills must be valid text values.",
      });
    }

    const questions = getQuestions({
      skills: cleanSkills,
      difficulty,
      count: parsedCount,
    });

    const interview = await Interview.create({
      role: role.trim(),
      skills: cleanSkills,
      difficulty,
      questionCount: parsedCount,
      questions,
      status: "created",
    });

    return res.status(201).json({
      success: true,
      message: "Interview created successfully.",
      data: interview,
    });
  } catch (error) {
    console.error("Create interview error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create interview.",
    });
  }
};

// Get all interviews
export const getInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find()
      .select("-answers")
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      data: interviews,
    });
  } catch (error) {
    console.error("Get interviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not fetch interviews.",
    });
  }
};

// Get one interview
export const getInterviewById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID.",
      });
    }

    const interview = await Interview.findById(id);

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: interview,
    });
  } catch (error) {
    console.error("Get interview error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not fetch interview.",
    });
  }
};

// Start interview
export const startInterview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID.",
      });
    }

    const interview = await Interview.findById(id);

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    if (interview.status === "completed") {
      return res.status(409).json({
        success: false,
        message: "This interview is already completed.",
      });
    }

    interview.status = "in-progress";
    interview.startedAt = interview.startedAt || new Date();

    await interview.save();

    return res.status(200).json({
      success: true,
      message: "Interview started.",
      data: interview,
    });
  } catch (error) {
    console.error("Start interview error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not start interview.",
    });
  }
};

// Save an answer (or skip a question)
export const saveAnswer = async (req, res) => {
  try {
    const { id } = req.params;
    const { questionId, answer = "", skipped = false } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID.",
      });
    }

    if (typeof questionId !== "string" || !questionId.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid questionId is required.",
      });
    }

    const isSkipped = Boolean(skipped);
    const cleanAnswer = typeof answer === "string" ? answer.trim() : "";

    if (!isSkipped && (cleanAnswer.length === 0 || cleanAnswer.length > 10000)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid answer (maximum 10,000 characters).",
      });
    }

    const interview = await Interview.findById(id);

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    if (interview.status !== "in-progress") {
      return res.status(409).json({
        success: false,
        message: "Interview is not accepting answers.",
      });
    }

    const selectedQuestion = interview.questions.find(
      (question) => question.questionId === questionId
    );

    if (!selectedQuestion) {
      return res.status(400).json({
        success: false,
        message: "Question does not belong to this interview.",
      });
    }

    const existingAnswer = interview.answers.find(
      (item) => item.questionId === questionId
    );

    // Repeated identical requests are treated as idempotent.
    if (existingAnswer) {
      if (
        Boolean(existingAnswer.skipped) === isSkipped &&
        existingAnswer.answer === (isSkipped ? "" : cleanAnswer)
      ) {
        return res.status(200).json({
          success: true,
          message: "Answer was already saved.",
          data: existingAnswer,
        });
      }

      return res.status(409).json({
        success: false,
        message: "An answer has already been submitted for this question.",
      });
    }

    let evaluation = null;

    if (!isSkipped) {
      evaluation = await evaluateAnswer({
        role: interview.role,
        skill: selectedQuestion.skill,
        difficulty: selectedQuestion.difficulty,
        question: selectedQuestion.question,
        answer: cleanAnswer,
      });
    }

    interview.answers.push({
      questionId,
      question: selectedQuestion.question,
      skill: selectedQuestion.skill,
      difficulty: selectedQuestion.difficulty,
      answer: isSkipped ? "" : cleanAnswer,
      skipped: isSkipped,
      answeredAt: new Date(),
      evaluation,
    });

    await interview.save();

    return res.status(201).json({
      success: true,
      message: isSkipped ? "Question skipped." : "Answer saved successfully.",
      data: interview.answers[interview.answers.length - 1],
    });
  } catch (error) {
    console.error("Save answer error:", error);

    return sendServerError(res, error, "Could not save answer.");
  }
};

// Complete interview
export const completeInterview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID.",
      });
    }

    const interview = await Interview.findById(id);

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    if (interview.status === "completed") {
      return res.status(200).json({
        success: true,
        message: "Interview is already completed.",
        data: interview,
      });
    }

    if (interview.answers.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Submit or skip at least one question before completing.",
      });
    }

    const evaluatedAnswers = interview.answers.filter(
      (item) => !item.skipped && item.evaluation
    );

    const unevaluatedNonSkipped = interview.answers.filter(
      (item) => !item.skipped && !item.evaluation
    );

    if (unevaluatedNonSkipped.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Some answers are not evaluated yet.",
      });
    }

    if (evaluatedAnswers.length === 0) {
      interview.report = {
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
      const dimensions = [
        "technicalAccuracy",
        "depth",
        "clarity",
        "relevance",
        "communication",
      ];

      const scores = dimensions.map((dimension) => {
        const total = evaluatedAnswers.reduce(
          (sum, item) => sum + item.evaluation[dimension],
          0
        );
        return total / evaluatedAnswers.length;
      });

      const overallScore = Math.round(
        scores.reduce((sum, score) => sum + score, 0) / scores.length
      );

      const report = await generateInterviewReport({
        role: interview.role,
        skills: interview.skills,
        answers: interview.answers.map((item) => ({
          question: item.question,
          skipped: Boolean(item.skipped),
          answer: item.answer,
          evaluation: item.evaluation,
        })),
      });

      interview.report = {
        overallScore,
        strengths: report.strengths,
        improvements: report.improvements,
        summary: report.summary,
      };
    }

    interview.status = "completed";
    interview.completedAt = new Date();

    await interview.save();

    return res.status(200).json({
      success: true,
      message: "Interview report generated successfully.",
      data: interview,
    });
  } catch (error) {
    console.error("Complete interview error:", error);

    return sendServerError(res, error, "Could not generate interview report.");
  }
};

// Delete interview
export const deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID.",
      });
    }

    const deleted = await Interview.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Interview not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Interview deleted successfully.",
    });
  } catch (error) {
    console.error("Delete interview error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not delete interview.",
    });
  }
};
