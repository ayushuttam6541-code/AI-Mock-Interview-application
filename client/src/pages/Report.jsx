import {
  Trophy,
  Target,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  History as HistoryIcon,
} from "lucide-react";

const DIMENSION_LABELS = [
  { key: "technicalAccuracy", label: "Technical Accuracy" },
  { key: "depth", label: "Depth of Knowledge" },
  { key: "clarity", label: "Clarity" },
  { key: "relevance", label: "Relevance" },
  { key: "communication", label: "Communication" },
];

export default function Report({
  interview,
  answers: propAnswers,
  role: propRole,
  onDashboard,
  onHistory,
}) {
  const role = interview?.role || propRole || "Full Stack Developer";
  const answers = interview?.answers || propAnswers || [];
  const report = interview?.report || null;

  const total = interview?.questionCount || answers.length;

  const answeredItems = answers.filter((item) => {
    const text = (item.answer || item.transcript || "").trim();
    return !item.skipped && text.length > 0;
  });

  const answered = answeredItems.length;
  const evaluatedItems = answeredItems.filter((item) => item.evaluation);

  const dimensionAverages = DIMENSION_LABELS.map((dim) => {
    if (evaluatedItems.length === 0) {
      return { ...dim, score: 0 };
    }
    const avg = Math.round(
      evaluatedItems.reduce(
        (sum, item) => sum + (item.evaluation?.[dim.key] || 0),
        0
      ) / evaluatedItems.length
    );
    return { ...dim, score: avg };
  });

  const overallScore =
    typeof report?.overallScore === "number"
      ? report.overallScore
      : total > 0
      ? Math.round((answered / total) * 100)
      : 0;

  const strengths = report?.strengths?.length
    ? report.strengths
    : [
        answered > 0
          ? `You answered ${answered} of ${total} questions in this session.`
          : "Try answering at least one question to receive AI strength insights.",
      ];

  const improvements = report?.improvements?.length
    ? report.improvements
    : [
        "Practice structuring your answers clearly with real-world examples and edge cases.",
      ];

  return (
    <div className="w-full py-2">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-purple-500/20 flex items-center justify-center mb-4">
            <Trophy size={32} className="text-purple-400" />
          </div>

          <h1 className="text-3xl font-bold mb-2">Interview Report</h1>

          <p className="text-gray-400">
            {role} {interview?.difficulty ? `· ${interview.difficulty}` : ""}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 mb-8">
          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <TrendingUp className="text-purple-400 mb-3" size={25} />
            <p className="text-gray-400 text-sm">Overall AI Score</p>
            <h2 className="text-3xl font-bold mt-2">{overallScore}/100</h2>
          </div>

          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <Target className="text-green-400 mb-3" size={25} />
            <p className="text-gray-400 text-sm">Questions Answered</p>
            <h2 className="text-3xl font-bold mt-2">
              {answered}/{total}
            </h2>
          </div>

          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <CheckCircle className="text-blue-400 mb-3" size={25} />
            <p className="text-gray-400 text-sm">Session Status</p>
            <h2 className="text-2xl font-bold mt-2 capitalize">
              {interview?.status || "Completed"}
            </h2>
          </div>
        </div>

        {report?.summary && (
          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-semibold mb-3">AI Assessment Summary</h2>
            <p className="text-gray-300 text-sm leading-6">{report.summary}</p>
          </div>
        )}

        <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-semibold mb-6">
            Performance Breakdown
          </h2>

          <div className="space-y-5">
            {dimensionAverages.map((item) => (
              <div key={item.key}>
                <div className="flex justify-between mb-2 text-sm">
                  <span className="font-medium">{item.label}</span>
                  <span className="text-purple-400">{item.score}%</span>
                </div>

                <div className="w-full bg-white/10 rounded-full h-2">
                  <div
                    className="bg-purple-500 h-2 rounded-full transition-all"
                    style={{ width: `${item.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5 mb-8">
          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <CheckCircle className="text-green-400" size={19} />
              Strengths
            </h3>

            <ul className="space-y-2 text-gray-300 text-sm list-disc pl-5">
              {strengths.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <AlertCircle className="text-yellow-400" size={19} />
              Areas to Improve
            </h3>

            <ul className="space-y-2 text-gray-300 text-sm list-disc pl-5">
              {improvements.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {answers.length > 0 && (
          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">
              Question & Answer Review
            </h2>

            <div className="space-y-4">
              {answers.map((item, index) => {
                const responseText = (
                  item.answer ||
                  item.transcript ||
                  ""
                ).trim();

                const ev = item.evaluation;
                const questionScore = ev
                  ? Math.round(
                      (ev.technicalAccuracy +
                        ev.depth +
                        ev.clarity +
                        ev.relevance +
                        ev.communication) /
                        5
                    )
                  : null;

                return (
                  <div
                    key={item.questionId || index}
                    className="bg-[#09090f] border border-white/5 rounded-xl p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <p className="text-violet-400 text-xs font-semibold">
                        QUESTION {index + 1}
                        {item.skill ? ` · ${item.skill}` : ""}
                      </p>
                      {questionScore !== null && (
                        <span className="text-xs px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-300">
                          Score: {questionScore}/100
                        </span>
                      )}
                    </div>

                    <p className="font-semibold text-sm">{item.question}</p>

                    <p
                      className={`text-sm mt-3 ${
                        item.skipped || !responseText
                          ? "text-yellow-400/80 italic"
                          : "text-gray-300"
                      }`}
                    >
                      {item.skipped
                        ? "Question skipped"
                        : responseText || "No answer recorded"}
                    </p>

                    {ev?.feedback && (
                      <div className="mt-3 pt-3 border-t border-white/10 text-xs text-gray-400 leading-5">
                        <span className="text-purple-300 font-semibold">
                          AI Feedback:{" "}
                        </span>
                        {ev.feedback}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-4">
          {onHistory && (
            <button
              onClick={onHistory}
              className="bg-white/10 hover:bg-white/20 px-6 py-3 rounded-xl font-semibold inline-flex items-center gap-2 transition"
            >
              <HistoryIcon size={18} />
              View History
            </button>
          )}

          <button
            onClick={onDashboard}
            className="bg-purple-600 hover:bg-purple-500 px-7 py-3 rounded-xl font-semibold inline-flex items-center gap-2 transition"
          >
            Back to Dashboard
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
