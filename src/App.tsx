import { useCallback, useEffect, useState } from "react";
import { Building2, LogOut } from "lucide-react";
import { InstitutionDashboard } from "./components/InstitutionDashboard";
import { AuthView } from "./components/AuthView";
import { ActivityView } from "./components/ActivityView";
import { CareView } from "./components/CareView";
import { DashboardHome } from "./components/DashboardHome";
import { OnboardingView } from "./components/OnboardingView";
import { StatsView } from "./components/StatsView";
import { TabBar } from "./components/TabBar";
import { VioraChatPanel } from "./components/VioraChatPanel";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BellIcon,
  ChevronDownIcon,
  SearchIcon,
  SparkleIcon,
} from "./components/VioraIcons";
import {
  getAdjacentWorkspaceTab,
  parseAppRoute,
  ROUTE_META,
  routePathForTab,
  type AppRouteTab,
} from "./lib/routes";
import type {
  ActivityEntry,
  CareBooking,
  CareSpecialist,
  ChatMessage,
  ConnectionMode,
  ConsultType,
  HealthSummary,
  MetricRange,
  Metrics,
  NavTab,
  Profile,
} from "./lib/types";
import {
  cancelCareBooking,
  clearChatHistory,
  createActivity,
  createCareBooking,
  detectApiMode,
  getActivities,
  getCareBookings,
  getCareSpecialists,
  getChatHistory,
  getHealthSummary,
  getMetrics,
  getProfile,
  streamVioraChat,
  updateWaterIntake,
} from "./lib/vioraApiClient";
import {
  ACTIVITY_ENTRIES,
  CARE_SPECIALISTS,
  DEMO_FALLBACK_REPLY,
  DEMO_METRICS,
  DEMO_PROFILE,
  DEMO_REPLIES,
  DEMO_SUMMARY,
} from "./lib/vioraUtils";

const DEFAULT_CONVERSATION_ID = "conv-default";

interface VioraAuthUser { id: string; googleId: string; email: string; name: string; avatarUrl: string | null; }

function getInitialRoute(): AppRouteTab {
  if (typeof window === "undefined") return "onboarding";
  return parseAppRoute(window.location.pathname, window.location.search);
}

export default function App() {
  const [route, setRoute] = useState<AppRouteTab>(getInitialRoute);
  const [authUser, setAuthUser] = useState<VioraAuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [mode, setMode] = useState<ConnectionMode>("checking");
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<Profile>(DEMO_PROFILE);
  const [summary, setSummary] = useState<HealthSummary>(DEMO_SUMMARY);
  const [range, setRange] = useState<MetricRange>("today");
  const [metrics, setMetrics] = useState<Metrics>(DEMO_METRICS.today);
  const [activities, setActivities] = useState<ActivityEntry[]>(ACTIVITY_ENTRIES);
  const [specialists, setSpecialists] = useState<CareSpecialist[]>(CARE_SPECIALISTS);
  const [bookings, setBookings] = useState<CareBooking[]>([]);

  const [avatarError, setAvatarError] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string>(DEFAULT_CONVERSATION_ID);
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatFocusTrigger, setChatFocusTrigger] = useState(0);

  const navigate = useCallback((nextRoute: AppRouteTab, replace = false) => {
    setRoute(nextRoute);
    if (typeof window !== "undefined") {
      const targetPath = routePathForTab(nextRoute);
      const currentClean = window.location.pathname.replace(/\/+$/, "") || "/";
      if (currentClean !== targetPath) {
        const method = replace ? "replaceState" : "pushState";
        window.history[method]({ route: nextRoute }, "", targetPath);
      }
      document.title = `Viora AI — ${ROUTE_META[nextRoute].title}`;
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "include" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Unable to load account")))
      .then((data: { user: VioraAuthUser | null }) => {
        if (!active) return;
        setAuthUser(data.user);
        if (data.user) {
          setShowAuth(false);
          setProfile((current) => ({
            ...current,
            name: data.user!.name || "Viora Member",
            avatarUrl: data.user!.avatarUrl || current.avatarUrl,
          }));
          setRoute((current) => current === "onboarding" ? "home" : current);
        } else setRoute("onboarding");
      })
      .catch(() => { if (active) setAuthUser(null); })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (authLoading || authUser || route === "onboarding") return;
    setRoute("onboarding");
    if (typeof window !== "undefined") window.history.replaceState({ route: "onboarding" }, "", "/onboarding");
  }, [authLoading, authUser, route]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const initial = parseAppRoute(window.location.pathname, window.location.search);
    const targetPath = routePathForTab(initial);
    if (!window.location.pathname.startsWith("/institution") && window.location.pathname !== targetPath && !window.location.search) {
      window.history.replaceState({ route: initial }, "", targetPath);
    }
    document.title = `Viora AI — ${ROUTE_META[initial].title}`;

    const onPopState = () => {
      setRoute(parseAppRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!authUser) {
      setLoading(false);
      return;
    }
    let active = true;
    async function hydrate() {
      const { mode: detected } = await detectApiMode();
      if (!active) return;
      setMode(detected);
      if (detected === "live") {
        try {
          const [prof, sum, met, actRes, specRes, bookRes, histRes] = await Promise.all([
            getProfile(),
            getHealthSummary(),
            getMetrics("today"),
            getActivities(),
            getCareSpecialists(),
            getCareBookings(),
            getChatHistory(DEFAULT_CONVERSATION_ID),
          ]);
          if (!active) return;
          setProfile(prof);
          setSummary(sum);
          setMetrics(met);
          setActivities(actRes.entries);
          setSpecialists(specRes.specialists);
          setBookings(bookRes.bookings);
          if (histRes.messages.length > 0) {
            setChatMessages(
              histRes.messages.map((m, idx) => ({
                id: `hist-${idx}-${m.createdAt}`,
                sender: m.role === "user" ? "user" : "viora",
                text: m.text,
              })),
            );
          }
        } catch {
          if (!active) return;
          setMode("demo");
        }
      }
      if (active) setLoading(false);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [authUser]);

  const handleRangeChange = useCallback(
    async (next: MetricRange) => {
      setRange(next);
      if (mode === "live") {
        setLoading(true);
        try {
          const nextMetrics = await getMetrics(next);
          setMetrics(nextMetrics);
        } catch {
          setMetrics(DEMO_METRICS[next]);
        } finally {
          setLoading(false);
        }
      } else {
        setMetrics(DEMO_METRICS[next]);
      }
    },
    [mode],
  );

  const handleToggleDateRange = useCallback(() => {
    const next = range === "today" ? "week" : "today";
    handleRangeChange(next);
  }, [handleRangeChange, range]);

  const handleAdjustWater = useCallback(
    async (delta: number) => {
      if (mode === "live") {
        try {
          const [updatedWater, updatedSummary] = await Promise.all([
            updateWaterIntake(delta),
            getHealthSummary(),
          ]);
          setMetrics((prev) => ({ ...prev, water: updatedWater }));
          setSummary(updatedSummary);
          return;
        } catch {
          // Fall through to local state
        }
      }
      setMetrics((prev) => {
        const nextGlasses = Math.max(0, Math.min(12, prev.water.glasses + (delta >= 0 ? 1 : -1)));
        const series = [...prev.water.series];
        series[series.length - 1] = Math.min(1, nextGlasses / prev.water.goal);
        return {
          ...prev,
          water: { ...prev.water, glasses: nextGlasses, series },
        };
      });
    },
    [mode],
  );

  const handleCreateActivity = useCallback(
    async (input: {
      category: ActivityEntry["category"];
      title: string;
      reading: string;
      detail?: string;
      numericValue?: number;
    }) => {
      if (mode === "live") {
        const res = await createActivity(input);
        setActivities((prev) => [res.entry, ...prev]);
        if (range === "today") {
          setMetrics(res.metrics);
        }
        const sum = await getHealthSummary();
        setSummary(sum);
        return;
      }
      const localEntry: ActivityEntry = {
        id: `act-${Date.now()}`,
        time: "Just now",
        category: input.category,
        title: input.title,
        reading: input.reading,
        detail: input.detail || "Logged locally",
      };
      setActivities((prev) => [localEntry, ...prev]);
    },
    [mode, range],
  );

  const handleCreateBooking = useCallback(
    async (input: {
      specialistId: string;
      consultType: ConsultType;
      slotId: string;
      reason: string;
      includeReport: boolean;
    }) => {
      if (mode === "live") {
        const res = await createCareBooking(input);
        setBookings((prev) => [res.booking, ...prev]);
        if (res.specialists) setSpecialists(res.specialists);
        return res.booking;
      }
      const doc = specialists.find((d) => d.id === input.specialistId) ?? specialists[0];
      const slot = doc.slots.find((s) => s.id === input.slotId) ?? doc.slots[0];
      const localBooking: CareBooking = {
        id: `book-${Date.now().toString(36)}`,
        specialistId: doc.id,
        specialistName: doc.name,
        specialty: doc.specialty,
        consultType: input.consultType,
        slotId: slot.id,
        slotLabel: slot.label,
        reason: input.reason,
        includeReport: input.includeReport,
        status: "Confirmed",
        createdAt: new Date().toISOString(),
      };
      setBookings((prev) => [localBooking, ...prev]);
      return localBooking;
    },
    [mode, specialists],
  );

  const handleCancelBooking = useCallback(
    async (bookingId: string) => {
      if (mode === "live") {
        const res = await cancelCareBooking(bookingId);
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));
        if (res.specialists) setSpecialists(res.specialists);
        return;
      }
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: "Cancelled" } : b)),
      );
    },
    [mode],
  );

  const handleSendMessage = useCallback(
    (rawText: string) => {
      const clean = rawText.trim();
      if (!clean || isStreaming) return;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: "user",
        text: clean,
      };
      setChatMessages((prev) => [
        ...prev.filter((m) => m.sender !== "error"),
        userMsg,
      ]);
      setIsStreaming(true);

      if (mode === "live") {
        const replyId = `viora-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        let createdBubble = false;

        streamVioraChat(clean, conversationId, {
          onToken(chunk) {
            if (!createdBubble) {
              createdBubble = true;
              setChatMessages((prev) => [
                ...prev,
                { id: replyId, sender: "viora", text: chunk },
              ]);
            } else {
              setChatMessages((prev) =>
                prev.map((m) =>
                  m.id === replyId ? { ...m, text: m.text + chunk } : m,
                ),
              );
            }
          },
          onDone(evt) {
            if (evt.conversationId) setConversationId(evt.conversationId);
            if (!createdBubble) {
              setChatMessages((prev) => [
                ...prev,
                { id: replyId, sender: "viora", text: DEMO_FALLBACK_REPLY },
              ]);
            }
            setIsStreaming(false);
          },
          onError(err) {
            const msg = err instanceof Error ? err.message : "Couldn't reach Viora AI.";
            setChatMessages((prev) => [
              ...prev.filter((m) => m.id !== replyId),
              {
                id: `err-${Date.now()}`,
                sender: "error",
                text: msg,
                retryText: clean,
              },
            ]);
            setIsStreaming(false);
          },
        });
        return;
      }

      setTimeout(() => {
        const replyText = DEMO_REPLIES[clean] || DEMO_FALLBACK_REPLY;
        setChatMessages((prev) => [
          ...prev,
          { id: `viora-${Date.now()}`, sender: "viora", text: replyText },
        ]);
        setIsStreaming(false);
      }, 450);
    },
    [conversationId, isStreaming, mode],
  );

  const handleResetChat = useCallback(async () => {
    setChatMessages([]);
    if (mode === "live") {
      try {
        await clearChatHistory(conversationId);
      } catch {
        // Ignore clear errors
      }
    }
  }, [conversationId, mode]);

  const openAssistantWithPrompt = useCallback(
    (prompt?: string) => {
      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;
      if (isDesktop && route === "home") {
        setChatFocusTrigger((n) => n + 1);
      } else {
        navigate("assistant");
        setChatFocusTrigger((n) => n + 1);
      }
      if (prompt) {
        handleSendMessage(prompt);
      }
    },
    [handleSendMessage, navigate, route],
  );

  if (authLoading) {
    return <div className="viora-bg-onboarding flex h-dvh items-center justify-center text-sm font-semibold text-[#4f5861]">Loading secure sign-in…</div>;
  }

  if (!authUser) {
    if (showAuth) return <AuthView onBack={() => setShowAuth(false)} />;
    return <OnboardingView onGetStarted={() => setShowAuth(true)} />;
  }

  if (route === "onboarding") {
    return <OnboardingView onGetStarted={() => setShowAuth(true)} />;
  }

  const activeTab: NavTab = route;
  const prevRoute = getAdjacentWorkspaceTab(activeTab, "prev");
  const nextRoute = getAdjacentWorkspaceTab(activeTab, "next");
  const meta = ROUTE_META[activeTab];

  const notifications = [
    {
      id: "n-1",
      title: "Sleep consistency reminder",
      detail: `Last night was ${metrics.sleep.hours}h ${metrics.sleep.minutes}m against your ${metrics.sleep.goalHours}h goal.`,
    },
    {
      id: "n-2",
      title: "Hydration check-in",
      detail: `You have logged ${metrics.water.glasses} of ${metrics.water.goal} glasses today.`,
    },
  ];

  if (typeof window !== "undefined" && window.location.pathname.startsWith("/institution") && authUser) {
    return <InstitutionDashboard />;
  }

  return (
    <div className="viora-bg-dashboard flex h-dvh flex-col overflow-hidden text-[#14171c]">
      <div className="mx-auto flex h-full w-full max-w-[1160px] flex-col px-3.5 pt-3 pb-[78px] sm:px-8 sm:pt-5 sm:pb-[88px]">
        <header className="relative flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {!avatarError ? (
              <img
                src={profile.avatarUrl}
                alt={`${profile.name} profile photo`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-9 w-9 shrink-0 rounded-full border-2 border-white/85 object-cover sm:h-10 sm:w-10"
              />
            ) : (
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-white/85 bg-[#0e1116] text-xs font-bold text-white sm:h-10 sm:w-10">
                DP
              </span>
            )}

            <div className="flex min-w-0 flex-col">
              <button
                type="button"
                onClick={handleToggleDateRange}
                title="Switch between Today and This Week"
                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-[#14171c] hover:opacity-80"
              >
                <span>{range === "today" ? profile.dateLabel : "Sep 8 – 14"}</span>
                <ChevronDownIcon className="h-2.5 w-2.5 shrink-0" />
              </button>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#68727c]">
                {profile.plan}
                <SparkleIcon className="h-2.5 w-2.5" fill="#e8b64c" />
              </span>
            </div>
          </div>

          <div
            className="viora-frost hidden items-center gap-1.5 rounded-full px-1.5 py-1 md:flex"
            aria-label="Step navigation"
          >
            <button
              type="button"
              onClick={() => prevRoute && navigate(prevRoute)}
              disabled={!prevRoute}
              aria-label="Go to previous section"
              className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#14171c] transition-opacity hover:bg-white disabled:opacity-40"
            >
              <ArrowLeftIcon className="h-3 w-3" />
              <span>Back</span>
            </button>

            <span className="px-2.5 text-[11px] font-semibold text-[#4f5861] whitespace-nowrap">
              {meta.title} · {meta.stepIndex}/5
            </span>

            <button
              type="button"
              onClick={() => nextRoute && navigate(nextRoute)}
              disabled={!nextRoute}
              aria-label="Go to next section"
              className="inline-flex items-center gap-1 rounded-full bg-[#0e1116] px-3 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <span>Next</span>
              <ArrowRightIcon className="h-3 w-3" />
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {searchOpen && (
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== "activity") navigate("activity");
                }}
                placeholder="Search activity..."
                aria-label="Search health activity"
                autoFocus
                className="viora-frost hidden w-40 rounded-full px-3.5 py-1.5 text-xs text-[#14171c] placeholder:text-[#68727c] focus:outline-none sm:block"
              />
            )}

            <button
              type="button"
              onClick={() => setSearchOpen((o) => !o)}
              aria-label="Search"
              aria-expanded={searchOpen}
              className="viora-frost grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[#14171c] transition-transform hover:scale-105 sm:h-[36px] sm:w-[36px]"
            >
              <SearchIcon className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => window.location.assign("/institution")}
              aria-label="Institution dashboard"
              title="Institution dashboard"
              className="viora-frost grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[#087f83] transition-transform hover:scale-105 sm:h-[36px] sm:w-[36px]"
            >
              <Building2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => { void fetch("/api/auth/logout", { method: "POST", credentials: "include" }).then(() => { setAuthUser(null); setShowAuth(false); setRoute("onboarding"); }); }}
              aria-label="Sign out"
              title="Sign out"
              className="viora-frost grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[#14171c] transition-transform hover:scale-105 sm:h-[36px] sm:w-[36px]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="viora-frost grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[#14171c] transition-transform hover:scale-105 sm:h-[36px] sm:w-[36px]"
            >
              <BellIcon className="h-3.5 w-3.5" />
            </button>

            {activeTab !== "home" && activeTab !== "assistant" && (
              <button
                type="button"
                onClick={() => {
                  navigate("assistant");
                  setChatFocusTrigger((n) => n + 1);
                }}
                aria-label="Open Viora AI"
                className="hidden h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0e1116] px-3.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(14,17,22,0.2)] transition-transform hover:scale-[1.03] sm:inline-flex"
              >
                <SparkleIcon className="h-4 w-4" />
                <span>Viora AI</span>
              </button>
            )}
          </div>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Health notifications"
              className="viora-chip-white absolute right-0 top-12 z-30 w-72 rounded-[22px] p-4"
            >
              <div className="flex items-center justify-between border-b border-[#e5ecef] pb-2">
                <span className="text-xs font-bold text-[#14171c]">Health Reminders</span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-semibold text-[#68727c] hover:text-[#14171c]"
                >
                  Close
                </button>
              </div>
              <ul className="mt-2.5 space-y-2.5">
                {notifications.map((n) => (
                  <li key={n.id} className="text-xs">
                    <p className="font-semibold text-[#14171c]">{n.title}</p>
                    <p className="mt-0.5 text-[#68727c]">{n.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </header>

        {mode !== "checking" && (
          <div role="status" className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-900 sm:text-xs">
            {mode === "demo"
              ? "Preview mode: the displayed wellness readings are sample data, not verified patient records. Configure Google OAuth and Neon on the server to enable your private account data."
              : "Starter wellness readings and example activity records are sample content, not verified medical records. Add your own readings before relying on this dashboard."}
          </div>
        )}

        <div
          className="viora-frost mt-2.5 flex shrink-0 items-center justify-between rounded-full px-2 py-1 md:hidden"
          aria-label="Mobile section navigation"
        >
          <button
            type="button"
            onClick={() => prevRoute && navigate(prevRoute)}
            disabled={!prevRoute}
            aria-label="Previous route"
            className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#14171c] disabled:opacity-40"
          >
            <ArrowLeftIcon className="h-3 w-3" />
            <span>Back</span>
          </button>

          <span className="text-[11px] font-semibold text-[#4f5861]">
            {meta.title} · {meta.stepIndex}/5
          </span>

          <button
            type="button"
            onClick={() => nextRoute && navigate(nextRoute)}
            disabled={!nextRoute}
            aria-label="Next route"
            className="inline-flex items-center gap-1 rounded-full bg-[#0e1116] px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-40"
          >
            <span>Next</span>
            <ArrowRightIcon className="h-3 w-3" />
          </button>
        </div>

        <main className="mt-3 flex-1 min-h-0 overflow-hidden sm:mt-5">
          {activeTab === "home" && (
            <DashboardHome
              profile={profile}
              summary={summary}
              metrics={metrics}
              range={range}
              loading={loading}
              mode={mode}
              onAdjustWater={handleAdjustWater}
              onOpenStats={() => navigate("stats")}
              onOpenCare={() => navigate("care")}
              onExplainReport={() => openAssistantWithPrompt("Explain my report")}
              onAskVioraFocus={() => openAssistantWithPrompt()}
              chatMessages={chatMessages}
              isStreaming={isStreaming}
              onSendMessage={handleSendMessage}
              onResetChat={handleResetChat}
              onOpenOnboarding={() => navigate("onboarding")}
              chatFocusTrigger={chatFocusTrigger}
            />
          )}

          {activeTab === "stats" && (
            <StatsView
              summary={summary}
              metrics={metrics}
              range={range}
              onRangeChange={handleRangeChange}
              onAskReport={() => {
                navigate("assistant");
                setChatFocusTrigger((n) => n + 1);
                handleSendMessage("Explain my report");
              }}
            />
          )}

          {activeTab === "activity" && (
            <ActivityView
              entries={activities}
              externalQuery={searchQuery}
              onCreateActivity={handleCreateActivity}
              onAskAboutActivity={(prompt) => {
                navigate("assistant");
                setChatFocusTrigger((n) => n + 1);
                handleSendMessage(prompt);
              }}
            />
          )}

          {activeTab === "care" && (
            <CareView
              specialists={specialists}
              bookings={bookings}
              healthScore={summary.score}
              onCreateBooking={handleCreateBooking}
              onCancelBooking={handleCancelBooking}
              onStartDoctorMatch={(prompt) => {
                navigate("assistant");
                setChatFocusTrigger((n) => n + 1);
                if (prompt) handleSendMessage(prompt);
              }}
            />
          )}

          {activeTab === "assistant" && (
            <div className="mx-auto h-full max-w-[440px]">
              <VioraChatPanel
                messages={chatMessages}
                isStreaming={isStreaming}
                mode={mode}
                onSendMessage={handleSendMessage}
                onResetChat={handleResetChat}
                onBack={() => navigate("home")}
                onOpenOnboarding={() => navigate("onboarding")}
                focusTrigger={chatFocusTrigger}
                variant="full"
              />
            </div>
          )}
        </main>
      </div>

      <TabBar activeTab={activeTab} onSelectTab={(tab) => navigate(tab)} />
    </div>
  );
}
