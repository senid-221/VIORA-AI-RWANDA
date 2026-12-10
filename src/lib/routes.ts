import type { NavTab } from "./types";

export type AppRouteTab = "onboarding" | NavTab;

export const WORKSPACE_ROUTE_ORDER: NavTab[] = [
  "home",
  "stats",
  "activity",
  "care",
  "assistant",
];

export const ROUTE_META: Record<
  AppRouteTab,
  { path: string; title: string; stepIndex: number }
> = {
  onboarding: { path: "/onboarding", title: "Onboarding", stepIndex: 0 },
  home: { path: "/home", title: "Home", stepIndex: 1 },
  stats: { path: "/stats", title: "Stats", stepIndex: 2 },
  activity: { path: "/activity", title: "Activity", stepIndex: 3 },
  care: { path: "/care", title: "Care", stepIndex: 4 },
  assistant: { path: "/assistant", title: "Viora AI", stepIndex: 5 },
};

export function parseAppRoute(pathname: string, search = ""): AppRouteTab {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(search);
  if (params.get("autostart") === "1" && (clean === "/" || clean === "/onboarding")) {
    return "home";
  }
  switch (clean) {
    case "/home":
      return "home";
    case "/stats":
      return "stats";
    case "/activity":
      return "activity";
    case "/care":
      return "care";
    case "/assistant":
      return "assistant";
    case "/onboarding":
    case "/":
    default:
      return "onboarding";
  }
}

export function routePathForTab(tab: AppRouteTab): string {
  return ROUTE_META[tab].path;
}

export function getAdjacentWorkspaceTab(
  current: NavTab,
  direction: "prev" | "next",
): AppRouteTab | null {
  const idx = WORKSPACE_ROUTE_ORDER.indexOf(current);
  if (idx === -1) return "home";
  if (direction === "prev") {
    return idx === 0 ? "onboarding" : WORKSPACE_ROUTE_ORDER[idx - 1];
  }
  return idx === WORKSPACE_ROUTE_ORDER.length - 1 ? null : WORKSPACE_ROUTE_ORDER[idx + 1];
}

export function paginateSlice<T>(items: T[], page: number, pageSize: number): {
  items: T[];
  page: number;
  totalPages: number;
} {
  const totalPages = Math.max(1, Math.ceil(items.length / Math.max(1, pageSize)));
  const safePage = Math.max(0, Math.min(totalPages - 1, page));
  const start = safePage * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    totalPages,
  };
}
