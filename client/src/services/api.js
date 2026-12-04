import axios from "axios";

const api = axios.create({
  // The API runs on Netlify on the same domain.
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

function extractErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export async function checkHealth() {
  try {
    const res = await api.get("/health");
    return res.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Backend is unreachable."));
  }
}

export async function createInterview(payload) {
  try {
    const res = await api.post("/interviews", payload);
    return res.data.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Could not create interview."));
  }
}

export async function getInterviews() {
  try {
    const res = await api.get("/interviews");
    const list = res.data?.data;
    if (!Array.isArray(list)) {
      throw new Error("Backend API is not reachable.");
    }
    return list;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Could not load interviews."));
  }
}

export async function getInterviewById(id) {
  try {
    const res = await api.get(`/interviews/${id}`);
    return res.data.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Could not load interview details."));
  }
}

export async function startInterview(id) {
  try {
    const res = await api.post(`/interviews/${id}/start`);
    return res.data.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Could not start interview."));
  }
}

export async function saveAnswer(id, { questionId, answer = "", skipped = false }) {
  try {
    const res = await api.post(`/interviews/${id}/answers`, {
      questionId,
      answer,
      skipped,
    });
    return res.data.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Could not save answer."));
  }
}

export async function completeInterview(id) {
  try {
    const res = await api.post(`/interviews/${id}/complete`);
    return res.data.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Could not generate report."));
  }
}

export async function deleteInterview(id) {
  try {
    const res = await api.delete(`/interviews/${id}`);
    return res.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, "Could not delete interview."));
  }
}
