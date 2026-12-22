import { Pattern } from "./Pattern";
import { RoomBar } from "./RoomBar";
import { getDesign } from "../lib/designs";
import { useCallback, useEffect, useRef, useState } from "react";
import { PookkalamScene, type ViewPreset } from "../three/PookkalamScene";
import type { useRoom } from "../hooks/useRoom";
import { useReducedMotion } from "../hooks/useReducedMotion";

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
import { Eye, EyeOff, X, BarChart3 } from "lucide-react";

type Session = ReturnType<typeof useRoom>;
type Props = Omit<Session, "room"> & { room: NonNullable<Session["room"]> };
export function CarpetLayout({ room, change, busy, issue }: Props) {
  const user = room.members.find((m) => m.id === room.me)!;
  const design = getDesign(room.designId)!;
  const reducedMotion = useReducedMotion();
  const [color, setColor] = useState<PaletteColor>("orange");
  const [pending, setPending] = useState<PendingPaint | null>(null);
  const [hovered, setHovered] = useState<Section | null>(null);
  const [fitRequest, fit] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [view, setView] = useState<ViewPreset>("top");
  const [showTarget, setShowTarget] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [completionDismissed, setCompletionDismissed] = useState(false);
  const [mobileStatsOpen, setMobileStatsOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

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
    if (!pending || busy) return;
    const target = pending;
    setPending(null);
    const error = await change("paint", { sectionId: target.section.id, color });
    if (error) showToast(error);
  }, [pending, color, change, showToast, busy]);

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col">
      <RoomBar room={room} change={change} busy={busy} notify={showToast} name={design.name} />

      {/* Main View Container */}
      <div className="relative flex-1 w-full min-h-0 overflow-hidden bg-[#15171f]">
        <div className="absolute inset-0 z-10">
          <div className="absolute inset-0 bottom-32 md:bottom-0 md:right-[350px]">
            <PookkalamScene
              fitRequest={fitRequest}
              zoomed={zoomed}
              onZoom={setZoomed}
              sections={design.sections}
              selectedId={pending?.section.id ?? null}
              view={view}
              showTarget={showTarget}
              reducedMotion={reducedMotion}
              onSelect={onSelect}
              onHover={setHovered}
              onBackgroundClick={onBackgroundClick}
            />
            {zoomed && (
              <button
                className="absolute top-3 left-3 cursor-pointer rounded-2xl bg-canvas p-2 font-semibold text-xs text-forest-950 shadow-card"
                onClick={() => {
                  setView("top");
                  fit((n) => n + 1);
                }}
              >
                <span className="block mx-auto size-12 md:size-20 mb-1">
                  <Pattern design={design} />
                </span>
                Fit view
              </button>
            )}
          </div>

          {/* ========================================================= */}
          {/* MOBILE TOOLBAR & PALETTE BAR (Only on small screens)     */}
          {/* ========================================================= */}
          <div className="md:hidden fixed bottom-3 inset-x-3 z-30 pointer-events-auto flex flex-col gap-2">
            {/* Horizontal Scrollable Flower Color Swatch Bar */}
            <div className="bg-canvas rounded-2xl p-1.5 shadow-lg border border-white/60">
              <ColorPalette selected={color} onSelect={setColor} variant="horizontal" />
            </div>

            {/* Bottom Quick Action Bar */}
            <div className="bg-canvas flex items-center justify-between rounded-full px-3 py-1.5 shadow-lg border border-white/60">
              {/* 3D View Presets Pills */}
              <div className="flex items-center gap-0.5 bg-forest-950/5 p-0.5 rounded-full text-xs">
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
                Stats
              </button>
            </div>
          </div>

          {/* ========================================================= */}
          {/* DESKTOP WORKSPACE SIDEBAR PANEL (Only on md+ screens)    */}
          {/* ========================================================= */}
          <aside className="hidden md:block scroll-slim bg-canvas absolute top-4 bottom-4 right-4 w-[330px] rounded-4xl border border-forest-100 p-5 shadow-card overflow-y-auto z-20">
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

          {/* ========================================================= */}
          {/* MOBILE STATS & INFO SHEET MODAL                          */}
          {/* ========================================================= */}
          {mobileStatsOpen && (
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
                    <h3 className="font-display font-bold text-forest-950 text-base">
                      Pookkalam Stats & Legend
                    </h3>
                  </div>
                  <button
                    onClick={() => setMobileStatsOpen(false)}
                    aria-label="Close stats"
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
      <Toast message={toast || issue} />
    </div>
  );
}
