

import {
  Mic,
  LoaderCircle,
  Volume2,
  CheckCircle2,
} from "lucide-react";

const statusConfig = {
  Ready: {
    icon: CheckCircle2,
    color: "text-gray-300",
    background: "bg-gray-500/10",
    message: "Ready to start",
  },
  Listening: {
    icon: Mic,
    color: "text-green-400",
    background: "bg-green-500/10",
    message: "Listening to your answer...",
  },
  Processing: {
    icon: LoaderCircle,
    color: "text-yellow-400",
    background: "bg-yellow-500/10",
    message: "Processing your response...",
  },
  Speaking: {
    icon: Volume2,
    color: "text-purple-400",
    background: "bg-purple-500/10",
    message: "Interviewer is speaking...",
  },
  Completed: {
    icon: CheckCircle2,
    color: "text-emerald-400",
    background: "bg-emerald-500/10",
    message: "Interview session completed.",
  },
};

export default function InterviewStatus({ status = "Ready" }) {
  const current = statusConfig[status] || statusConfig.Ready;
  const Icon = current.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-3 p-4 rounded-xl border border-white/10 ${current.background}`}
    >
      <Icon
        size={22}
        className={`${current.color} ${
          status === "Processing" ? "animate-spin" : ""
        }`}
      />

      <div>
        <p className={`font-semibold ${current.color}`}>
          {status}
        </p>

        <p className="text-sm text-gray-400">
          {current.message}
        </p>
      </div>
    </div>
  );
}
