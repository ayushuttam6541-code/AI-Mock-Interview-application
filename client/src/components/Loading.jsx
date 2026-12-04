

import { LoaderCircle, Brain } from "lucide-react";

export default function Loading({
  title = "Preparing your interview...",
  description = "Please wait while we get everything ready.",
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[#09090f] text-white p-6">
      <div className="text-center max-w-sm">

        <div className="relative mx-auto w-20 h-20 mb-6">
          <div className="absolute inset-0 rounded-2xl bg-purple-500/20 animate-pulse" />

          <div className="absolute inset-0 flex items-center justify-center">
            <Brain size={36} className="text-purple-400" />
          </div>

          <LoaderCircle
            size={22}
            className="absolute -right-2 -bottom-2 text-purple-300 animate-spin"
          />
        </div>

        <h2 className="text-xl font-bold mb-2">
          {title}
        </h2>

        <p className="text-gray-400 text-sm">
          {description}
        </p>

      </div>
    </div>
  );
}
