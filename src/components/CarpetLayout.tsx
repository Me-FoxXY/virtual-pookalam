import { useCallback, useEffect, useRef, useState } from "react";
import { PookkalamScene, type ViewPreset } from "../three/PookkalamScene";
import { startCarpet } from "../lib/polling";
import { usePaint } from "../hooks/usePaint";
import { useReducedMotion } from "../hooks/useReducedMotion";
import type { AuthUser } from "../hooks/useAuth";
import type { Section } from "../lib/types";
import { type PaletteColor } from "../lib/palette";
import { ColorPalette } from "./ColorPalette";
import { SectionHint } from "./SectionHint";
import { ViewPresets } from "./ViewPresets";
import { ProgressMeter } from "./ProgressMeter";
import { Leaderboard } from "./Leaderboard";
import { FlowerLegend } from "./FlowerLegend";
import { ConfirmPopover, type PendingPaint } from "./ConfirmPopover";
import { CompletionOverlay } from "./CompletionOverlay";
import { Toast } from "./Toast";
import { WishesPage } from "./WishesPage";
import { Eye, EyeOff, LogOut, Heart, Palette, X, BarChart3 } from "lucide-react";

interface Props {
  user: AuthUser;
  onSignOut: () => void;
  /** When false, skip the realtime subscription (used by dev preview). */
  live?: boolean;
}

export function CarpetLayout({ user, onSignOut, live = true }: Props) {
  const reducedMotion = useReducedMotion();
  const { paint, busy } = usePaint(user.name);

  const [color, setColor] = useState<PaletteColor>("orange");
  const [pending, setPending] = useState<PendingPaint | null>(null);
  const [hovered, setHovered] = useState<Section | null>(null);
  const [view, setView] = useState<ViewPreset>("angled");
  const [showTarget, setShowTarget] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [completionDismissed, setCompletionDismissed] = useState(false);
  const [mobileStatsOpen, setMobileStatsOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tab state: "wishes" | "pookkalam"
  const [activeView, setActiveView] = useState<"wishes" | "pookkalam">("wishes");

  useEffect(() => {
    if (!live) return;
    return startCarpet();
  }, [live]);

  const lastSelectTime = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const onSelect = useCallback((section: Section, screen: { x: number; y: number }) => {
    lastSelectTime.current = Date.now();
    setPending({ section, screen });
  }, []);

  const onBackgroundClick = useCallback(() => {
    // Suppress background clicks shortly after a tile tap.
    // onPointerMissed on the Canvas fires independently of mesh events
    // and can race ahead in the same event loop tick.
    if (Date.now() - lastSelectTime.current < 500) return;
    setPending(null);
  }, []);

  const onConfirm = useCallback(async () => {
    if (!pending) return;
    const target = pending;
    setPending(null);
    const res = await paint(target.section.id, color);
    if (!res.ok && res.error) showToast(res.error);
  }, [pending, color, paint, showToast]);

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col">
      {/* Floating Header / Navigation Bar */}
      <nav className="absolute left-1/2 -translate-x-1/2 top-2 sm:top-4 z-40 w-full max-w-5xl px-2.5 sm:px-4 pointer-events-none">
        <div className="glass flex items-center justify-between rounded-full px-3.5 sm:px-5 py-2 sm:py-2.5 shadow-soft pointer-events-auto w-full">
          {/* Logo Branding */}
          <div className="flex items-center gap-1.5 sm:gap-2 select-none shrink-0">
            <span className="text-lg sm:text-xl">🌼</span>
            <div className="leading-none">
              <span className="font-display text-xs sm:text-sm font-bold tracking-tight text-forest-950">
                Virtual Atham
              </span>
              <span className="hidden md:inline-block ml-2 text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100/90 px-2.5 py-0.5 rounded-full border border-amber-300 shadow-2xs">
                Onam 2026 🌸
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-0.5 sm:gap-1 bg-forest-950/5 p-1 rounded-full text-xs">
            <button
              onClick={() => setActiveView("wishes")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full font-bold transition-all cursor-pointer ${
                activeView === "wishes"
                  ? "bg-forest-grad text-white shadow-soft"
                  : "text-ink-soft hover:bg-forest-950/5"
              }`}
            >
              <Heart className="size-3 sm:size-3.5 fill-current" /> Wishes
            </button>
            <button
              onClick={() => setActiveView("pookkalam")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full font-bold transition-all cursor-pointer ${
                activeView === "pookkalam"
                  ? "bg-forest-grad text-white shadow-soft"
                  : "text-ink-soft hover:bg-forest-950/5"
              }`}
            >
              <Palette className="size-3 sm:size-3.5" /> Pookkalam
            </button>
          </div>

          {/* User Profile & Sign Out */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="size-7 rounded-full ring-1 ring-forest-950/10" />
              ) : (
                <div className="grid size-7 place-items-center rounded-full bg-forest-500 text-xs font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-xs font-semibold text-forest-900">{user.name}</span>
            </div>
            <button
              onClick={onSignOut}
              title="Sign out"
              className="rounded-full p-1.5 text-forest-600 transition-colors hover:bg-forest-100 hover:text-forest-950 cursor-pointer"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main View Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Wishes Page Tab */}
        {activeView === "wishes" && (
          <div className="absolute inset-0 z-20 bg-transparent overflow-y-auto">
            <WishesPage onEnterCanvas={() => setActiveView("pookkalam")} user={user} />
          </div>
        )}

        {/* 3D WebGL Pookkalam Canvas */}
        <div
          className={`absolute inset-0 z-10 transition-opacity duration-500 ${
            activeView === "pookkalam" ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        >
          <PookkalamScene
            selectedId={pending?.section.id ?? null}
            view={view}
            showTarget={showTarget}
            reducedMotion={reducedMotion}
            onSelect={onSelect}
            onHover={setHovered}
            onBackgroundClick={onBackgroundClick}
          />

          {/* ========================================================= */}
          {/* MOBILE TOOLBAR & PALETTE BAR (Only on small screens)     */}
          {/* ========================================================= */}
          {activeView === "pookkalam" && (
            <div className="md:hidden fixed bottom-3 inset-x-3 z-30 pointer-events-auto flex flex-col gap-2">
              {/* Horizontal Scrollable Flower Color Swatch Bar */}
              <div className="glass rounded-2xl p-1.5 shadow-lg border border-white/60">
                <ColorPalette selected={color} onSelect={setColor} variant="horizontal" />
              </div>

              {/* Bottom Quick Action Bar */}
              <div className="glass flex items-center justify-between rounded-full px-3 py-1.5 shadow-lg border border-white/60">
                {/* 3D View Presets Pills */}
                <div className="flex items-center gap-1 bg-forest-950/5 p-0.5 rounded-full text-xs">
                  {(["top", "tilted", "angled"] as const).map((v) => (
                    <button
                      key={v}
                      onClick={() => setView(v)}
                      className={`px-2.5 py-1 rounded-full font-bold capitalize transition-all cursor-pointer ${
                        view === v
                          ? "bg-forest-950 text-white shadow-xs"
                          : "text-forest-800 hover:bg-forest-950/10"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                {/* Open Mobile Stats / Leaderboard Sheet Button */}
                <button
                  onClick={() => setMobileStatsOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-forest-grad px-3.5 py-1.5 text-xs font-bold text-white shadow-soft cursor-pointer active:scale-95 transition-transform"
                >
                  <BarChart3 className="size-3.5" />
                  Stats & Info
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* DESKTOP WORKSPACE SIDEBAR PANEL (Only on md+ screens)    */}
          {/* ========================================================= */}
          {activeView === "pookkalam" && (
            <aside className="hidden md:block scroll-slim glass absolute top-24 bottom-4 right-4 w-[330px] rounded-4xl border border-forest-100 p-5 shadow-card overflow-y-auto z-20">
              <div className="space-y-5">
                <ProgressMeter />
                <div className="h-px bg-forest-100" />
                <ColorPalette selected={color} onSelect={setColor} variant="grid" />
                <SectionHint section={hovered} />
                <button
                  onClick={() => setShowTarget((v) => !v)}
                  className={`flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                    showTarget
                      ? "border-forest-400 bg-mint-50/70 text-forest-900 shadow-sm"
                      : "border-forest-950/10 text-ink-soft hover:bg-forest-100/50 hover:text-forest-900"
                  }`}
                >
                  {showTarget ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {showTarget ? "Hide finished preview" : "Preview finished design"}
                </button>
                <ViewPresets view={view} onChange={setView} />
                <div className="h-px bg-forest-100" />
                <FlowerLegend />
                <div className="h-px bg-forest-100" />
                <Leaderboard meId={user.id} />
              </div>
            </aside>
          )}

          {/* ========================================================= */}
          {/* MOBILE STATS & INFO SHEET MODAL                          */}
          {/* ========================================================= */}
          {activeView === "pookkalam" && mobileStatsOpen && (
            <div className="md:hidden fixed inset-0 z-50 flex items-end justify-center pointer-events-auto">
              {/* Backdrop */}
              <div
                onClick={() => setMobileStatsOpen(false)}
                className="absolute inset-0 bg-black/50 backdrop-blur-xs"
              />

              {/* Sheet Container */}
              <div className="relative w-full max-h-[80vh] overflow-y-auto rounded-t-3xl border-t border-forest-100 bg-canvas p-6 shadow-2xl z-10 scroll-slim animate-in slide-in-from-bottom duration-200">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-forest-100">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="size-4 text-forest-700" />
                    <h3 className="font-display font-bold text-forest-950 text-base">Pookkalam Stats & Legend</h3>
                  </div>
                  <button
                    onClick={() => setMobileStatsOpen(false)}
                    className="p-1 rounded-full text-forest-600 hover:bg-forest-100 cursor-pointer"
                  >
                    <X className="size-5" />
                  </button>
                </div>

                <div className="space-y-5">
                  <ProgressMeter />
                  <div className="h-px bg-forest-100" />
                  <button
                    onClick={() => setShowTarget((v) => !v)}
                    className={`flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                      showTarget
                        ? "border-forest-400 bg-mint-50/70 text-forest-900 shadow-sm"
                        : "border-forest-950/10 text-ink-soft hover:bg-forest-100/50 hover:text-forest-900"
                    }`}
                  >
                    {showTarget ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    {showTarget ? "Hide finished preview" : "Preview finished design"}
                  </button>
                  <div className="h-px bg-forest-100" />
                  <FlowerLegend />
                  <div className="h-px bg-forest-100" />
                  <Leaderboard meId={user.id} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmPopover
        pending={pending}
        color={color}
        busy={busy}
        onConfirm={onConfirm}
        onCancel={() => setPending(null)}
      />
      <CompletionOverlay dismissed={completionDismissed} onClose={() => setCompletionDismissed(true)} />
      <Toast message={toast} />
    </div>
  );
}
