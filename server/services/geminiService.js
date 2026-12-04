import { GoogleGenAI, Type } from "@google/genai";

let aiClient = null;

function getAIClient() {
  if (aiClient) return aiClient;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in server/.env");
  }

  aiClient = new GoogleGenAI({ apiKey });
  return aiClient;
}

export function parseJsonResponse(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Empty response from Gemini.");
  }

  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");

  return JSON.parse(cleaned);
}

const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3.8-flash",
];

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function generateWithFallback(ai, { contents, responseJsonSchema }) {
  let lastError;

  for (const model of MODEL_CANDIDATES) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: "application/json",
            responseJsonSchema,
          },
        });
      } catch (error) {
        lastError = error;
        const status = error?.status;

        if (status === 404) {
          break;
        }

        if (!RETRYABLE_STATUSES.has(status)) {
          throw error;
        }

        if (attempt === 0) {
          await delay(700);
        }
      }
    }
  }

  throw lastError;
}

export function clampScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new Error("Gemini returned a non-numeric score.");
  }
  return Math.min(100, Math.max(0, Math.round(num)));
}

export const evaluateAnswer = async ({
  role,
  skill,
  difficulty,
  question,
  answer,
}) => {
  const ai = getAIClient();
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;

  const prompt = `
You are an experienced technical interviewer.

Evaluate the candidate's answer.

Role: ${role}
Skill: ${skill}
Difficulty: ${difficulty}
Question: ${question}
Candidate Answer: ${answer}

Evaluate these five criteria from 0 to 100:
1. Technical accuracy
2. Depth of knowledge
3. Clarity
4. Relevance
5. Communication

Reliability rule:
- Set "reliable" to false if the answer is too short, fragmented, unintelligible, or lacks enough substance to evaluate reliably. Otherwise set "reliable" to true.
- If "reliable" is false, explain why in "reliabilityNote" (1 concise sentence) instead of pretending certainty.

Give constructive, concise feedback (2-4 sentences).
Be fair. Do not award high scores for incorrect, off-topic, or very incomplete answers.
`;

  const response = await generateWithFallback(ai, {
    contents: prompt,
    responseJsonSchema: {
      type: Type.OBJECT,
      properties: {
        technicalAccuracy: { type: Type.INTEGER },
        depth: { type: Type.INTEGER },
        clarity: { type: Type.INTEGER },
        relevance: { type: Type.INTEGER },
        communication: { type: Type.INTEGER },
        feedback: { type: Type.STRING },
        reliable: { type: Type.BOOLEAN },
        reliabilityNote: { type: Type.STRING },
      },
      required: [
        "technicalAccuracy",
        "depth",
        "clarity",
        "relevance",
        "communication",
        "feedback",
        "reliable",
        "reliabilityNote",
      ],
    },
  });

  const result = parseJsonResponse(response.text);

  if (typeof result.feedback !== "string" || !result.feedback.trim()) {
    throw new Error("Gemini returned invalid feedback.");
  }

  const isTooBrief = wordCount < 3;
  const reliable = !isTooBrief && result.reliable !== false;
  let reliabilityNote =
    typeof result.reliabilityNote === "string"
      ? result.reliabilityNote.trim()
      : "";

  if (!reliable && !reliabilityNote) {
    reliabilityNote = isTooBrief
      ? "Response was too brief (fewer than 3 words) to reliably evaluate technical depth and accuracy."
      : "Answer lacked sufficient detail or clarity for a high-confidence AI evaluation.";
  }

  return {
    technicalAccuracy: clampScore(result.technicalAccuracy),
    depth: clampScore(result.depth),
    clarity: clampScore(result.clarity),
    relevance: clampScore(result.relevance),
    communication: clampScore(result.communication),
    feedback: result.feedback.trim(),
    reliable,
    reliabilityNote: reliable ? "" : reliabilityNote,
  };
};

export const generateInterviewReport = async ({ role, skills, answers }) => {
  const ai = getAIClient();

  const prompt = `
You are an experienced technical interview assessor.

Prepare a final interview report using the data below.

Role: ${role}
Skills: ${skills.join(", ")}

Candidate answers and their evaluations:
${JSON.stringify(answers, null, 2)}

Rules:
- Use only evidence from the supplied answers and evaluations.
- Do not invent skills or achievements.
- If evidence is limited or answers were skipped, clearly mention that.
- Give constructive and actionable suggestions.
- Return 2 to 4 strengths and 2 to 4 improvements where evidence permits.
`;

  const response = await generateWithFallback(ai, {
    contents: prompt,
    responseJsonSchema: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        strengths: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        improvements: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ["summary", "strengths", "improvements"],
    },
  });

  const result = parseJsonResponse(response.text);

  if (
    typeof result.summary !== "string" ||
    !Array.isArray(result.strengths) ||
    !Array.isArray(result.improvements)
  ) {
    throw new Error("Gemini returned an invalid interview report.");
  }

  return {
    summary: result.summary.trim(),
    strengths: result.strengths
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => item.trim())
      .slice(0, 5),
    improvements: result.improvements
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => item.trim())
      .slice(0, 5),
  };
};
