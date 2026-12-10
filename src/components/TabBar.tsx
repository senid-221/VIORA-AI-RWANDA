import type { NavTab } from "../lib/types";
import {
  ActivityTabIcon,
  HomeTabIcon,
  StatsTabIcon,
  StethoscopeIcon,
} from "./VioraIcons";

interface TabBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const TABS: Array<{
  id: Extract<NavTab, "home" | "stats" | "activity" | "care">;
  label: string;
  icon: typeof HomeTabIcon;
}> = [
  { id: "home", label: "Home", icon: HomeTabIcon },
  { id: "stats", label: "Stats", icon: StatsTabIcon },
  { id: "activity", label: "Activity", icon: ActivityTabIcon },
  { id: "care", label: "Care", icon: StethoscopeIcon },
];

export function TabBar({ activeTab, onSelectTab }: TabBarProps) {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-3 left-1/2 z-30 flex w-[min(380px,calc(100vw-24px))] -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#0e1116] p-[6px] shadow-[0_14px_28px_rgba(14,17,22,0.32)] sm:bottom-4 sm:p-[7px]"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-label={tab.label}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 transition-all duration-200 whitespace-nowrap ${
              isActive
                ? "flex-[1.7] bg-white text-[#0e1116]"
                : "flex-1 text-[#8b939c] hover:text-[#d6dade]"
            }`}
          >
            <Icon className="h-[22px] w-[22px] shrink-0" />
            {isActive && (
              <span className="text-xs font-bold">{tab.label}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
