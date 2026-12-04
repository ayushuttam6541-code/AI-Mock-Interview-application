import { useState } from "react";
import {
  Briefcase,
  Code2,
  Gauge,
  ListChecks,
  ArrowRight,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";

const skillOptions = [
  "React",
  "Node.js",
  "JavaScript",
  "MongoDB",
  "DSA",
  "SQL",
  "System Design",
  "Express.js",
  "HTML & CSS",
  "Python",
];

export default function Setup({
  initialConfig,
  onStart,
  onBack,
  isSubmitting = false,
  serverError = "",
}) {
  const [role, setRole] = useState(
    initialConfig?.role || "Full Stack Developer"
  );
  const [skills, setSkills] = useState(
    initialConfig?.skills?.length ? initialConfig.skills : ["React", "Node.js"]
  );
  const [difficulty, setDifficulty] = useState(
    initialConfig?.difficulty || "Medium"
  );
  const [count, setCount] = useState(initialConfig?.count || 5);
  const [error, setError] = useState("");

  const toggleSkill = (skill) => {
    setError("");

    setSkills((previous) =>
      previous.includes(skill)
        ? previous.filter((item) => item !== skill)
        : [...previous, skill]
    );
  };

  const handleStart = () => {
    if (!role.trim()) {
      setError("Please enter a target job role.");
      return;
    }

    if (skills.length === 0) {
      setError("Please select at least one skill.");
      return;
    }

    onStart({
      role: role.trim(),
      skills,
      difficulty,
      count,
    });
  };

  const displayError = error || serverError;

  return (
    <div className="w-full py-2">
      <div className="max-w-3xl mx-auto">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-white text-sm mb-6 inline-flex items-center gap-2 transition disabled:opacity-50"
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        )}

        <div className="mb-8">
          <p className="text-purple-400 text-sm font-semibold mb-2">
            STEP 01 — CONFIGURATION
          </p>

          <h1 className="text-3xl md:text-4xl font-bold">
            Set up your interview
          </h1>

          <p className="text-gray-400 mt-3">
            Customize your mock interview before you begin.
          </p>
        </div>

        <div className="space-y-6">
          <section className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <Briefcase className="text-purple-400" size={19} />
              Target Job Role
            </h2>

            <input
              value={role}
              onChange={(e) => {
                setError("");
                setRole(e.target.value);
              }}
              disabled={isSubmitting}
              placeholder="Enter your target job role"
              className="w-full bg-[#09090f] border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-purple-500 disabled:opacity-60"
            />
          </section>

          <section className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-2">
              <Code2 className="text-purple-400" size={19} />
              Select Skills
            </h2>

            <p className="text-sm text-gray-400 mb-5">
              Select one or more topics for your interview.
            </p>

            <div className="flex flex-wrap gap-3">
              {skillOptions.map((skill) => {
                const selected = skills.includes(skill);

                return (
                  <button
                    key={skill}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => toggleSkill(skill)}
                    aria-pressed={selected}
                    className={`px-4 py-2 rounded-xl border text-sm transition disabled:opacity-60 ${
                      selected
                        ? "bg-purple-600 border-purple-500 text-white"
                        : "bg-[#09090f] border-white/10 text-gray-300 hover:border-purple-400"
                    }`}
                  >
                    {selected && (
                      <CheckCircle2 size={14} className="inline mr-2" />
                    )}
                    {skill}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-5">
              <Gauge className="text-purple-400" size={19} />
              Difficulty Level
            </h2>

            <div className="grid grid-cols-3 gap-3">
              {["Easy", "Medium", "Hard"].map((level) => (
                <button
                  key={level}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setDifficulty(level)}
                  className={`py-3 rounded-xl border font-medium transition disabled:opacity-60 ${
                    difficulty === level
                      ? "bg-purple-600 border-purple-500 text-white"
                      : "bg-[#09090f] border-white/10 text-gray-400 hover:border-white/25"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </section>

          <section className="bg-[#13131e] border border-white/10 rounded-2xl p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-5">
              <ListChecks className="text-purple-400" size={19} />
              Number of Questions
            </h2>

            <div className="grid grid-cols-4 gap-3">
              {[3, 5, 10, 15].map((number) => (
                <button
                  key={number}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setCount(number)}
                  className={`py-3 rounded-xl border font-semibold transition disabled:opacity-60 ${
                    count === number
                      ? "bg-purple-600 border-purple-500 text-white"
                      : "bg-[#09090f] border-white/10 text-gray-400 hover:border-white/25"
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
          </section>

          <section className="bg-purple-500/10 border border-purple-500/20 rounded-2xl p-6">
            <h2 className="font-semibold mb-4">Your Interview Summary</h2>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Target Role</p>
                <p className="font-medium mt-1">{role || "Not selected"}</p>
              </div>

              <div>
                <p className="text-gray-400">Difficulty</p>
                <p className="font-medium mt-1">{difficulty}</p>
              </div>

              <div>
                <p className="text-gray-400">Selected Skills</p>
                <p className="font-medium mt-1">
                  {skills.length ? skills.join(", ") : "None"}
                </p>
              </div>

              <div>
                <p className="text-gray-400">Questions</p>
                <p className="font-medium mt-1">{count}</p>
              </div>
            </div>
          </section>

          {displayError && (
            <div
              role="alert"
              className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-4 text-sm flex items-center gap-3"
            >
              <AlertCircle size={18} className="shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleStart}
            disabled={!role.trim() || isSubmitting}
            className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
          >
            {isSubmitting ? "Creating Interview..." : "Start Mock Interview"}
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
    </div>
  );
}
