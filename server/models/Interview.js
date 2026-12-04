import mongoose from "mongoose";

const evaluationSchema = new mongoose.Schema(
  {
    technicalAccuracy: {
      type: Number,
      min: 0,
      max: 100,
    },
    depth: {
      type: Number,
      min: 0,
      max: 100,
    },
    clarity: {
      type: Number,
      min: 0,
      max: 100,
    },
    relevance: {
      type: Number,
      min: 0,
      max: 100,
    },
    communication: {
      type: Number,
      min: 0,
      max: 100,
    },
    feedback: {
      type: String,
      default: "",
    },
    reliable: {
      type: Boolean,
      default: true,
    },
    reliabilityNote: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
    },
    question: {
      type: String,
      required: true,
    },
    skill: {
      type: String,
      default: "",
    },
    difficulty: {
      type: String,
      default: "",
    },
    answer: {
      type: String,
      default: "",
    },
    skipped: {
      type: Boolean,
      default: false,
    },
    answeredAt: {
      type: Date,
      default: null,
    },
    evaluation: {
      type: evaluationSchema,
      default: null,
    },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      required: true,
      trim: true,
    },
    skills: {
      type: [String],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium",
    },
    questionCount: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    questions: [
      {
        questionId: String,
        question: String,
        skill: String,
        difficulty: String,
      },
    ],
    answers: [answerSchema],
    status: {
      type: String,
      enum: ["created", "in-progress", "completed"],
      default: "created",
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    report: {
      overallScore: {
        type: Number,
        min: 0,
        max: 100,
      },
      strengths: [String],
      improvements: [String],
      summary: String,
    },
  },
  {
    timestamps: true,
  }
);

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
