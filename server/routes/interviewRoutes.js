import express from "express";

import {
  createInterview,
  getInterviews,
  getInterviewById,
  startInterview,
  saveAnswer,
  completeInterview,
  deleteInterview,
} from "../controllers/interviewController.js";

const router = express.Router();

router.post("/", createInterview);
router.get("/", getInterviews);
router.get("/:id", getInterviewById);
router.post("/:id/start", startInterview);
router.post("/:id/answers", saveAnswer);
router.post("/:id/complete", completeInterview);
router.delete("/:id", deleteInterview);

export default router;
