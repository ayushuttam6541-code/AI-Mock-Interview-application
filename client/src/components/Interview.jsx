import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  SkipForward,
  Send,
  PhoneOff,
  Bot,
  AlertCircle,
} from "lucide-react";
import InterviewStatus from "./InterviewStatus";
import Loading from "./Loading";
import { saveAnswer, completeInterview } from "../services/api";

export default function Interview({
  interview,
  onCompleted,
  onExit,
}) {
  const questions = interview?.questions || [];
  const existingAnswers = interview?.answers || [];

  const [answers, setAnswers] = useState(existingAnswers);
  const [current, setCurrent] = useState(() => {
    const answeredIds = new Set(existingAnswers.map((a) => a.questionId));
    const nextIndex = questions.findIndex((q) => !answeredIds.has(q.questionId));
    return nextIndex >= 0 ? nextIndex : Math.max(0, questions.length - 1);
  });

  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("Ready");
  const [started, setStarted] = useState(existingAnswers.length > 0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState(() => {
    const supported =
      typeof window !== "undefined" &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    return supported
      ? ""
      : "Speech recognition is not supported in this browser. You can type your answers below or use Google Chrome.";
  });

  const recognitionRef = useRef(null);
  const transcriptRef = useRef("");

  const question = questions[current];

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setStatus("Listening");
      setError("");
    };

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript + " ";
        } else {
          interimText += event.results[i][0].transcript;
        }
      }

      if (finalText) {
        transcriptRef.current += finalText;
      }

      setTranscript(transcriptRef.current + interimText);
    };

    recognition.onerror = (event) => {
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setError(
          "Microphone permission denied. Allow microphone access in your browser site settings and reload, or type your answer in the box below."
        );
      } else if (event.error === "audio-capture") {
        setError(
          "No working microphone was found. Check your audio input device connection, or type your answer in the box below."
        );
      } else if (event.error === "network") {
        setError(
          "Speech recognition was interrupted due to a network error. Check your internet connection and retry, or type your answer below."
        );
      } else if (event.error === "no-speech") {
        setError(
          "No speech was detected. Speak clearly closer to the microphone and try again, or type your answer below."
        );
      } else if (event.error !== "aborted") {
        setError(
          `Speech recognition service error (${event.error || "unknown"}). Please try again or type your answer below.`
        );
      }

      setStatus("Ready");
    };

    recognition.onend = () => {
      setStatus((prev) =>
        prev === "Processing" || prev === "Completed" ? prev : "Ready"
      );
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore if recognition was not running
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  if (!interview || !question) {
    return (
      <div className="max-w-xl mx-auto text-center py-16">
        <p className="text-gray-400 mb-6">No active interview session found.</p>
        <button
          onClick={onExit}
          className="bg-violet-600 hover:bg-violet-500 px-6 py-3 rounded-xl font-semibold"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (isCompleting) {
    return (
      <Loading
        title="Generating your AI report..."
        description="Evaluating your responses and compiling strengths and improvement areas."
      />
    );
  }

  const stopSpeechAndMic = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if not running
    }
    window.speechSynthesis?.cancel();
  };

  const speakQuestion = () => {
    if (!window.speechSynthesis) {
      setError("Text-to-speech is unavailable in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(question.question);
    utterance.lang = "en-IN";
    utterance.rate = 0.95;
    utterance.pitch = 1;

    utterance.onstart = () => setStatus("Speaking");
    utterance.onend = () => setStatus("Ready");
    utterance.onerror = (event) => {
      setStatus("Ready");
      if (event?.error === "canceled" || event?.error === "interrupted") {
        return;
      }
      setError(
        "Voice playback failed in this browser. You can read the question above or click 'Repeat Question' to retry."
      );
    };

    window.speechSynthesis.speak(utterance);
  };

  const startInterviewFlow = () => {
    setStarted(true);
    speakQuestion();
  };

  const startRecording = () => {
    if (!recognitionRef.current) {
      setError(
        "Please use Google Chrome for voice recognition, or type your answer below."
      );
      return;
    }

    try {
      transcriptRef.current = transcript;
      recognitionRef.current.start();
    } catch {
      setError("Recording could not start. Please try again.");
    }
  };

  const stopRecording = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already stopped
    }
    setStatus("Ready");
  };

  const finalizeOnServer = async () => {
    setIsCompleting(true);
    setError("");
    try {
      const completedInterview = await completeInterview(interview._id);
      setStatus("Completed");
      onCompleted?.(completedInterview);
    } catch (err) {
      setIsCompleting(false);
      setStatus("Ready");
      setError(err.message || "Could not complete interview.");
    }
  };

  const handleSaveAndAdvance = async ({ skipped }) => {
    if (isSubmitting) return;
    stopSpeechAndMic();

    const answerText = transcript.trim();
    if (!skipped && !answerText) {
      setError("Please record or type an answer before submitting.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    setStatus("Processing");

    try {
      const saved = await saveAnswer(interview._id, {
        questionId: question.questionId,
        answer: skipped ? "" : answerText,
        skipped,
      });

      const updatedAnswers = [...answers, saved];
      setAnswers(updatedAnswers);

      if (current + 1 >= questions.length) {
        setIsSubmitting(false);
        await finalizeOnServer();
      } else {
        setCurrent((prev) => prev + 1);
        transcriptRef.current = "";
        setTranscript("");
        setStatus("Ready");
        setIsSubmitting(false);
      }
    } catch (err) {
      setIsSubmitting(false);
      setStatus("Ready");
      setError(err.message || "Failed to save your response. Please try again.");
    }
  };

  const handleEndEarly = async () => {
    if (isSubmitting || isCompleting) return;
    stopSpeechAndMic();

    if (answers.length === 0) {
      onExit?.();
      return;
    }

    await finalizeOnServer();
  };

  const progress = ((current + 1) / questions.length) * 100;

  return (
    <div className="max-w-4xl mx-auto py-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-violet-400 text-xs font-semibold">
            LIVE AI INTERVIEW · {(interview.difficulty || "Medium").toUpperCase()}
          </p>
          <h1 className="text-2xl font-bold mt-2">{interview.role}</h1>
        </div>

        <button
          onClick={handleEndEarly}
          disabled={isSubmitting}
          className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 disabled:opacity-40 text-red-400 px-4 py-3 rounded-xl text-sm transition"
        >
          <PhoneOff size={17} /> {answers.length === 0 ? "Exit" : "End & Report"}
        </button>
      </div>

      <div className="bg-[#13131e] border border-white/10 rounded-2xl p-5 mb-6">
        <div className="flex justify-between text-sm mb-3">
          <span className="text-gray-400">
            Question {current + 1} of {questions.length}
          </span>
          <span className="text-violet-400">{Math.round(progress)}%</span>
        </div>

        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-violet-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="bg-[#13131e] border border-white/10 rounded-3xl p-6 md:p-10">
        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 rounded-full bg-violet-600/15 border border-violet-500/30 flex items-center justify-center">
            <Bot size={48} className="text-violet-400" />
          </div>
        </div>

        <div className="text-center">
          <p className="text-violet-400 text-xs font-semibold">
            AI INTERVIEWER · {question.skill}
          </p>

          <h2 className="text-2xl md:text-3xl font-bold mt-5 leading-relaxed">
            {question.question}
          </h2>

          <div className="max-w-sm mx-auto mt-6 text-left">
            <InterviewStatus status={status} />
          </div>

          <button
            onClick={speakQuestion}
            disabled={isSubmitting}
            className="mt-6 inline-flex items-center gap-2 px-5 py-3 bg-white/5 hover:bg-white/10 disabled:opacity-40 rounded-xl text-sm transition"
          >
            <Volume2 size={18} /> Repeat Question
          </button>
        </div>

        <div className="flex justify-center items-center gap-2 h-20 my-8">
          {Array.from({ length: 25 }, (_, i) => (
            <div
              key={i}
              className={`w-1 rounded-full ${
                status === "Listening" || status === "Speaking"
                  ? "bg-violet-400 animate-pulse"
                  : "bg-violet-500/30"
              }`}
              style={{
                height:
                  status === "Listening" || status === "Speaking"
                    ? `${15 + (i % 6) * 8}px`
                    : "8px",
                animationDelay: `${i * 35}ms`,
              }}
            />
          ))}
        </div>

        {!started ? (
          <button
            onClick={startInterviewFlow}
            className="w-full bg-violet-600 hover:bg-violet-500 rounded-xl p-4 font-semibold transition"
          >
            Start Voice Interview
          </button>
        ) : (
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={startRecording}
              disabled={
                isSubmitting || status === "Listening" || status === "Speaking"
              }
              className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-6 py-4 rounded-xl flex items-center gap-2 font-semibold transition"
            >
              <Mic size={19} /> Start Recording
            </button>

            <button
              onClick={stopRecording}
              disabled={isSubmitting || status !== "Listening"}
              className="bg-white/10 hover:bg-white/15 disabled:opacity-40 px-6 py-4 rounded-xl flex items-center gap-2 transition"
            >
              <MicOff size={19} /> Stop
            </button>
          </div>
        )}

        <div className="mt-8">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold">
              Your Answer / Transcript
            </label>
            {transcript && !isSubmitting && (
              <button
                type="button"
                onClick={() => {
                  transcriptRef.current = "";
                  setTranscript("");
                }}
                className="text-xs text-gray-400 hover:text-white inline-flex items-center gap-1"
              >
                <RotateCcw size={13} /> Clear
              </button>
            )}
          </div>

          <textarea
            value={transcript}
            disabled={isSubmitting}
            onChange={(e) => {
              transcriptRef.current = e.target.value;
              setTranscript(e.target.value);
            }}
            placeholder="Your spoken answer will appear here. You can also type your answer..."
            className="w-full mt-3 min-h-36 resize-y bg-[#09090f] border border-white/10 rounded-xl p-4 text-sm outline-none focus:border-violet-500 disabled:opacity-60"
          />
          <p className="text-xs text-gray-500 mt-2">
            {isSubmitting
              ? "AI is evaluating your answer..."
              : "Review your transcript before submitting."}
          </p>
        </div>

        {error && (
          <div className="mt-4 bg-red-500/10 text-red-300 border border-red-500/20 p-4 rounded-xl flex gap-3 text-sm">
            <AlertCircle size={19} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            onClick={() => handleSaveAndAdvance({ skipped: true })}
            disabled={isSubmitting}
            className="border border-white/10 hover:bg-white/5 disabled:opacity-40 rounded-xl p-4 flex justify-center items-center gap-2 text-sm transition"
          >
            <SkipForward size={17} /> Skip Question
          </button>

          <button
            onClick={() => handleSaveAndAdvance({ skipped: false })}
            disabled={isSubmitting}
            className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 rounded-xl p-4 flex justify-center items-center gap-2 text-sm font-semibold transition"
          >
            <Send size={17} /> {isSubmitting ? "Evaluating..." : "Submit Answer"}
          </button>
        </div>
      </div>
    </div>
  );
}
