import {
  History as HistoryIcon,
  CalendarDays,
  Clock,
  ArrowRight,
  PlayCircle,
  Search,
  FileText,
  Trash2,
  Trophy,
} from "lucide-react";
import { useState } from "react";

function formatDate(isoDate) {
  if (!isoDate) return "--";
  return new Date(isoDate).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDuration(startedAt, completedAt) {
  if (!startedAt || !completedAt) return "--";
  const mins = Math.max(
    1,
    Math.round((new Date(completedAt) - new Date(startedAt)) / 60000)
  );
  return `${mins} min`;
}

export default function History({
  sessions = [],
  loading = false,
  onDashboard,
  onStart,
  onViewReport,
  onContinue,
  onDelete,
}) {
  const [search, setSearch] = useState("");

  const completedCount = sessions.filter(
    (s) => s.status === "completed"
  ).length;
  const inProgressCount = sessions.length - completedCount;

  const filteredSessions = sessions.filter((session) => {
    const query = search.toLowerCase();
    return (
      session.role.toLowerCase().includes(query) ||
      (session.skills || []).some((skill) =>
        skill.toLowerCase().includes(query)
      )
    );
  });

  if (loading) {
    return (
      <div className="text-center py-20 text-gray-400">
        Loading your interview history...
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-20 max-w-xl mx-auto">
        <HistoryIcon size={45} className="mx-auto text-violet-400" />
        <h2 className="text-2xl font-bold mt-5">No interviews yet</h2>
        <p className="text-gray-400 mt-2">
          Your mock interviews and AI evaluation reports will appear here.
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-6">
          <button
            onClick={onStart}
            className="bg-violet-600 hover:bg-violet-500 px-6 py-3 rounded-xl font-semibold inline-flex items-center gap-2 transition"
          >
            <PlayCircle size={18} />
            Start your first interview
          </button>
          {onDashboard && (
            <button
              onClick={onDashboard}
              className="bg-white/10 hover:bg-white/15 px-6 py-3 rounded-xl transition"
            >
              Back to Dashboard
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-2">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <HistoryIcon className="text-purple-400" />
              Interview History
            </h1>

            <p className="text-gray-400 mt-2">
              Review your previous mock interview sessions and AI reports.
            </p>
          </div>

          {onDashboard && (
            <button
              onClick={onDashboard}
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition"
            >
              Back to Dashboard
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-5">
            <p className="text-gray-400 text-sm">Total Sessions</p>
            <h2 className="text-3xl font-bold mt-2">{sessions.length}</h2>
          </div>

          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-5">
            <p className="text-gray-400 text-sm">Completed</p>
            <h2 className="text-3xl font-bold text-green-400 mt-2">
              {completedCount}
            </h2>
          </div>

          <div className="bg-[#13131e] border border-white/10 rounded-2xl p-5">
            <p className="text-gray-400 text-sm">In Progress</p>
            <h2 className="text-3xl font-bold text-yellow-400 mt-2">
              {inProgressCount}
            </h2>
          </div>
        </div>

        <div className="relative mb-6">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            placeholder="Search by role or skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#13131e] border border-white/10 rounded-xl py-4 pl-12 pr-4 outline-none focus:border-purple-500"
          />
        </div>

        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const isCompleted = session.status === "completed";
            const score = session.report?.overallScore;

            return (
              <div
                key={session._id}
                className="bg-[#13131e] border border-white/10 rounded-2xl p-6"
              >
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold">{session.role}</h2>

                    <div className="flex flex-wrap gap-2 mt-3">
                      {(session.skills || []).map((skill) => (
                        <span
                          key={skill}
                          className="text-xs bg-purple-500/10 text-purple-300 px-3 py-1 rounded-full"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-5 text-gray-400 text-sm mt-5">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={15} />
                        {formatDate(session.createdAt)}
                      </span>

                      <span className="flex items-center gap-2">
                        <Clock size={15} />
                        {formatDuration(session.startedAt, session.completedAt)}
                      </span>

                      <span className="flex items-center gap-2">
                        <FileText size={15} />
                        {session.questionCount} Questions
                      </span>

                      {typeof score === "number" && (
                        <span className="flex items-center gap-2 text-purple-300">
                          <Trophy size={15} />
                          Score: {score}/100
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-3 py-1.5 rounded-full capitalize ${
                          isCompleted
                            ? "bg-green-500/10 text-green-400"
                            : "bg-yellow-500/10 text-yellow-400"
                        }`}
                      >
                        {session.status}
                      </span>

                      {onDelete && (
                        <button
                          onClick={() => onDelete(session._id)}
                          title="Delete interview"
                          className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    {isCompleted ? (
                      <button
                        onClick={() => onViewReport?.(session._id)}
                        className="flex items-center gap-2 text-purple-400 hover:text-purple-300 transition"
                      >
                        View AI Report
                        <ArrowRight size={16} />
                      </button>
                    ) : (
                      <button
                        onClick={() => onContinue?.(session._id)}
                        className="flex items-center gap-2 text-purple-400 hover:text-purple-300 transition"
                      >
                        Continue Interview
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredSessions.length === 0 && (
            <div className="text-center py-16 bg-[#13131e] rounded-2xl border border-white/10">
              <Search className="mx-auto text-gray-500 mb-3" size={30} />
              <p className="text-gray-400">No matching interviews found.</p>
            </div>
          )}
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={onStart}
            className="bg-purple-600 hover:bg-purple-500 px-6 py-3 rounded-xl inline-flex items-center gap-2 font-semibold transition"
          >
            <PlayCircle size={19} />
            Start New Interview
          </button>
        </div>
      </div>
    </div>
  );
}
