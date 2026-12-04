import {
  Brain,
  ChevronRight,
  Mic,
  Target,
  Clock,
  Code2,
  Server,
  Database,
} from "lucide-react";

const quickTracks = [
  {
    name: "Frontend Development",
    role: "Frontend Developer",
    icon: Code2,
    desc: "React, JavaScript, HTML & CSS",
    skills: ["React", "JavaScript", "HTML & CSS"],
  },
  {
    name: "Backend Development",
    role: "Backend Developer",
    icon: Server,
    desc: "Node.js, Express.js, MongoDB",
    skills: ["Node.js", "Express.js", "MongoDB"],
  },
  {
    name: "Data Structures",
    role: "Software Engineer",
    icon: Database,
    desc: "DSA, SQL, System Design",
    skills: ["DSA", "SQL", "System Design"],
  },
];

export default function Dashboard({ stats, onStartSetup, onQuickPractice }) {
  const overviewCards = [
    {
      label: "Total Interviews",
      value: String(stats.totalInterviews),
      icon: Mic,
    },
    {
      label: "Average AI Score",
      value: stats.averageScore,
      icon: Target,
    },
    {
      label: "Practice Time",
      value: `${stats.totalMinutes} min`,
      icon: Clock,
    },
  ];

  return (
    <>
      <div className="rounded-3xl p-7 md:p-10 bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-900 mb-8 relative overflow-hidden">
        <div className="relative z-10 max-w-xl">
          <span className="bg-white/15 px-3 py-1 rounded-full text-xs">
            ✨ AI POWERED PRACTICE
          </span>
          <h1 className="text-3xl md:text-4xl font-bold mt-5 leading-tight">
            Ace your next interview with AI.
          </h1>
          <p className="text-purple-100 mt-3 text-sm leading-6">
            Practice technical interviews, speak naturally, and get Gemini-powered
            feedback to improve faster.
          </p>
          <button
            onClick={onStartSetup}
            className="mt-7 bg-white text-violet-800 px-6 py-3 rounded-xl font-semibold inline-flex items-center gap-2 hover:bg-gray-100 transition"
          >
            Start Interview <ChevronRight size={18} />
          </button>
        </div>
        <Brain className="absolute right-8 bottom-4 opacity-10" size={210} />
      </div>

      <h2 className="text-xl font-bold mb-5">Your Overview</h2>

      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        {overviewCards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-[#13131e] border border-white/10 rounded-2xl p-5"
            >
              <Icon className="text-violet-400 mb-5" size={23} />
              <p className="text-2xl font-bold">{item.value}</p>
              <p className="text-sm text-gray-500 mt-1">{item.label}</p>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between items-center mb-5">
        <h2 className="text-xl font-bold">Quick Practice</h2>
        <span className="text-xs text-violet-400">Choose your path</span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {quickTracks.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.name}
              onClick={() =>
                onQuickPractice({ role: item.role, skills: item.skills })
              }
              className="text-left bg-[#13131e] border border-white/10 hover:border-violet-500/50 rounded-2xl p-5 transition"
            >
              <Icon className="text-violet-400 mb-4" size={27} />
              <h3 className="font-semibold">{item.name}</h3>
              <p className="text-gray-500 text-sm mt-2">{item.desc}</p>
            </button>
          );
        })}
      </div>
    </>
  );
}
