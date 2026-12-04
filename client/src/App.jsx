import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Mic,
  History as HistoryIcon,
  Brain,
  Sparkles,
  Bell,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Setup from "./pages/Setup";
import History from "./pages/History";
import Report from "./pages/Report";
import Navbar from "./components/Navbar";
import Interview from "./components/Interview";
import Loading from "./components/Loading";
import {
  getInterviews,
  getInterviewById,
  createInterview,
  startInterview,
  deleteInterview,
} from "./services/api";

const DEFAULT_CONFIG = {
  role: "Full Stack Developer",
  skills: ["React", "Node.js"],
  difficulty: "Medium",
  count: 5,
};

function App() {
  const [page, setPage] = useState("dashboard");
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [setupKey, setSetupKey] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [setupError, setSetupError] = useState("");
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [activeInterview, setActiveInterview] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);

  const fetchSessions = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setSessionsLoading(true);
    }
    try {
      const list = await getInterviews();
      setSessions(list);
      setApiError("");
    } catch (err) {
      setApiError(
        err.message || "Unable to connect to backend server on port 5000."
      );
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getInterviews()
      .then((list) => {
        if (!active) return;
        setSessions(list);
        setApiError("");
      })
      .catch((err) => {
        if (!active) return;
        setApiError(
          err.message || "Unable to connect to backend server on port 5000."
        );
      })
      .finally(() => {
        if (active) setSessionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const totalInterviews = sessions.length;
    if (totalInterviews === 0) {
      return {
        totalInterviews: 0,
        averageScore: "--",
        totalMinutes: 0,
      };
    }

    const totalMinutes = sessions.reduce((sum, s) => {
      if (!s.startedAt || !s.completedAt) return sum;
      const mins = Math.max(
        1,
        Math.round((new Date(s.completedAt) - new Date(s.startedAt)) / 60000)
      );
      return sum + mins;
    }, 0);

    const scored = sessions.filter(
      (s) => typeof s.report?.overallScore === "number"
    );

    const averageScore =
      scored.length > 0
        ? `${Math.round(
            scored.reduce((sum, s) => sum + s.report.overallScore, 0) /
              scored.length
          )}/100`
        : "--";

    return {
      totalInterviews,
      averageScore,
      totalMinutes,
    };
  }, [sessions]);

  const navigateTo = (targetPage) => {
    setSetupError("");
    setIsLoading(false);
    if (targetPage === "setup") {
      setSetupKey((prev) => prev + 1);
    }
    setPage(targetPage);
  };

  const handleQuickPractice = (quickConfig) => {
    setConfig((prev) => ({
      ...prev,
      role: quickConfig.role,
      skills: quickConfig.skills,
    }));
    setSetupKey((prev) => prev + 1);
    setSetupError("");
    setPage("setup");
  };

  const handleStartInterview = async (nextConfig) => {
    setConfig(nextConfig);
    setSetupError("");
    setIsCreating(true);
    setIsLoading(true);

    try {
      const created = await createInterview({
        role: nextConfig.role,
        skills: nextConfig.skills,
        difficulty: nextConfig.difficulty,
        questionCount: nextConfig.count,
      });

      const started = await startInterview(created._id);
      setActiveInterview(started);
      setPage("interview");
      fetchSessions();
    } catch (err) {
      setSetupError(err.message || "Could not start interview.");
    } finally {
      setIsCreating(false);
      setIsLoading(false);
    }
  };

  const handleInterviewCompleted = (completedInterview) => {
    setSelectedReport(completedInterview);
    setActiveInterview(null);
    setPage("report");
    fetchSessions();
  };

  const handleViewReport = async (id) => {
    setIsLoading(true);
    try {
      const fullInterview = await getInterviewById(id);
      setSelectedReport(fullInterview);
      setPage("report");
    } catch (err) {
      setApiError(err.message || "Could not load interview report.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueInterview = async (id) => {
    setIsLoading(true);
    try {
      let fullInterview = await getInterviewById(id);
      if (fullInterview.status === "created") {
        fullInterview = await startInterview(id);
      }
      setActiveInterview(fullInterview);
      setPage("interview");
    } catch (err) {
      setApiError(err.message || "Could not resume interview.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteInterview = async (id) => {
    try {
      await deleteInterview(id);
      setSessions((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setApiError(err.message || "Could not delete interview.");
    }
  };

  return (
    <div className="min-h-screen bg-[#09090f] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 border-r border-white/10 p-6 flex-col bg-[#0d0d16]">
        <button
          onClick={() => navigateTo("dashboard")}
          className="flex items-center gap-3 mb-12 text-left"
        >
          <div className="bg-violet-600 p-2 rounded-xl">
            <Brain size={25} />
          </div>
          <div>
            <h1 className="font-bold text-lg">InterviewAI</h1>
            <p className="text-xs text-gray-500">Powered by Gemini AI</p>
          </div>
        </button>

        <p className="text-xs text-gray-500 mb-4">MENU</p>

        {[
          { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "setup", label: "Start Interview", icon: Mic },
          { id: "history", label: "Interview History", icon: HistoryIcon },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            page === item.id ||
            (item.id === "setup" && page === "interview") ||
            (item.id === "history" && page === "report");

          return (
            <button
              key={item.id}
              onClick={() => navigateTo(item.id)}
              className={`flex items-center gap-3 p-3 rounded-xl mb-2 text-sm transition ${
                active
                  ? "bg-violet-600/20 text-violet-300 border border-violet-500/20"
                  : "text-gray-400 hover:bg-white/5"
              }`}
            >
              <Icon size={19} />
              {item.label}
            </button>
          );
        })}

        <div className="mt-auto border-t border-white/10 pt-5">
          <div className="bg-violet-500/10 rounded-xl p-4">
            <Sparkles className="text-violet-400 mb-2" />
            <p className="font-semibold text-sm">Ready to improve?</p>
            <p className="text-xs text-gray-400 mt-1">
              Practice consistently with real-time AI feedback.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        <Navbar page={page} setPage={navigateTo} />

        <header className="h-20 border-b border-white/10 flex items-center justify-between px-5 md:px-10">
          <div>
            <p className="text-sm text-gray-400">Welcome back 👋</p>
            <h2 className="font-semibold">Your Interview Workspace</h2>
          </div>
          <button
            onClick={() => navigateTo("history")}
            title="View Interview History"
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition"
          >
            <Bell size={19} />
          </button>
        </header>

        <div className="p-5 md:p-10 max-w-6xl w-full mx-auto flex-1">
          {apiError && (
            <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3">
                <AlertCircle size={18} className="shrink-0" />
                <span>{apiError}</span>
              </div>
              <button
                onClick={fetchSessions}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-medium transition"
              >
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          )}

          {isLoading ? (
            <Loading
              title="Preparing your interview..."
              description="Connecting to the server and loading questions."
            />
          ) : (
            <>
              {page === "dashboard" && (
                <Dashboard
                  stats={stats}
                  onStartSetup={() => navigateTo("setup")}
                  onQuickPractice={handleQuickPractice}
                />
              )}

              {page === "setup" && (
                <Setup
                  key={setupKey}
                  initialConfig={config}
                  isSubmitting={isCreating}
                  serverError={setupError}
                  onStart={handleStartInterview}
                  onBack={() => navigateTo("dashboard")}
                />
              )}

              {page === "interview" && (
                <Interview
                  interview={activeInterview}
                  onCompleted={handleInterviewCompleted}
                  onExit={() => {
                    setActiveInterview(null);
                    navigateTo("dashboard");
                    fetchSessions();
                  }}
                />
              )}

              {page === "history" && (
                <History
                  sessions={sessions}
                  loading={sessionsLoading}
                  onDashboard={() => navigateTo("dashboard")}
                  onStart={() => navigateTo("setup")}
                  onViewReport={handleViewReport}
                  onContinue={handleContinueInterview}
                  onDelete={handleDeleteInterview}
                />
              )}

              {page === "report" && selectedReport && (
                <Report
                  interview={selectedReport}
                  onDashboard={() => navigateTo("dashboard")}
                  onHistory={() => navigateTo("history")}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
