import {
  LayoutDashboard,
  History,
  PlusCircle,
  Brain,
} from "lucide-react";

export default function Navbar({ page, setPage }) {
  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      id: "setup",
      label: "New Interview",
      icon: PlusCircle,
    },
    {
      id: "history",
      label: "History",
      icon: History,
    },
  ];

  return (
    <nav className="w-full bg-[#0d0d16] border-b border-white/10 px-4 py-3 md:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setPage("dashboard")}
          className="flex items-center gap-2"
        >
          <div className="bg-violet-600 p-2 rounded-xl">
            <Brain size={20} />
          </div>

          <span className="font-bold text-base text-white">
            Interview<span className="text-violet-400">AI</span>
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              page === item.id || (item.id === "setup" && page === "interview");

            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs transition ${
                  active
                    ? "bg-violet-600 text-white"
                    : "text-gray-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={16} />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
