import "./board.css";
import { useCarpetStore } from "../lib/carpetStore";
import { Pattern } from "./Pattern";
import { RoomBar } from "./RoomBar";
import { getDesign } from "../lib/designs";
import { useCallback, useEffect, useRef, useState } from "react";
import { PookkalamScene } from "../three/PookkalamScene";
import type { ViewPreset, DragMode, BoardZoom } from "../three/boardCamera";
import type { useRoom } from "../hooks/useRoom";
import { useReducedMotion } from "../hooks/useReducedMotion";

import type { Section } from "../lib/types";
import { PALETTE } from "../lib/palette";
import { ColorPalette } from "./ColorPalette";
import { SectionHint } from "./SectionHint";
import { ViewPresets } from "./ViewPresets";
import { ProgressMeter } from "./ProgressMeter";
import { Leaderboard } from "./Leaderboard";
import { FlowerLegend } from "./FlowerLegend";
import { usePainting } from "../hooks/usePainting";
import { swatchStyle } from "../lib/flowerImages";
import { CompletionOverlay } from "./CompletionOverlay";
import { Toast } from "./Toast";
import { Eye, EyeOff, X, BarChart3, Minus, Plus, Move, Rotate3D, ScanSearch } from "lucide-react";

type Session = ReturnType<typeof useRoom>;
type Props = Omit<Session, "room"> & { room: NonNullable<Session["room"]> };
export function CarpetLayout({ room, change, busy, issue }: Props) {
  const [compactQuery] = useState(() =>
    window.matchMedia("(width < 48rem), (width < 64rem) and (height < 500px)"),
  );
  const [compact, setCompact] = useState(compactQuery.matches);
  useEffect(() => {
    const update = () => setCompact(compactQuery.matches);
    compactQuery.addEventListener("change", update);
    return () => compactQuery.removeEventListener("change", update);
  }, [compactQuery]);
  const user = room.members.find((m) => m.id === room.me)!;
  const design = getDesign(room.designId)!;
  const reducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState<Section | null>(null);
  const painted = useCarpetStore((s) => s.painted);
  const [zoomRequest, setZoomRequest] = useState<{ factor: number } | null>(null);
  const [dragMode, setDragMode] = useState<DragMode>("move");
  const [zoom, setZoom] = useState<BoardZoom>("fit");
  const zoomed = zoom !== "fit";
  const [view, setView] = useState<{ preset: ViewPreset; fit: boolean }>({ preset: "tilted", fit: true });
  const changeView = (preset: ViewPreset) => setView({ preset, fit: false });
  const [guide, setGuide] = useState<"guide" | "preview" | "gaps">("guide");
  const canShowGaps = design.difficulty === "Festival" && painted > 0 && painted < design.sections.length;
  const showTarget = guide === "preview";
  const togglePreview = () => setGuide(showTarget ? "guide" : "preview");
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

  const { brush, choose, strokes, select, replacement, paint, cancel } = usePainting(change, showToast);
  const onSelect = useCallback<typeof select>(
    (section, point) => {
      lastSelectTime.current = Date.now();
      if (guide === "preview") setGuide("guide");
      select(section, point);
    },
    [select, guide],
  );

  return (
    <div data-compact={compact || undefined} className="relative h-full w-full overflow-hidden flex flex-col">
      <RoomBar
        room={room}
        change={change}
        busy={busy || strokes.size > 0}
        notify={showToast}
        name={design.name}
      />

      {/* Main View Container */}
      <div className="relative flex-1 w-full min-h-0 overflow-hidden bg-[#15171f]">
        <div className="board-layout absolute inset-0 z-10">
          <div className="board-stage">
            <PookkalamScene
              dragMode={dragMode}
              zoomRequest={zoomRequest}
              zoomed={zoomed}
              onZoom={setZoom}
              compact={compact}
              sections={design.sections}
              strokes={strokes}
              selectedId={replacement?.sectionId ?? null}
              view={view}
              guide={guide === "gaps" && !canShowGaps ? "guide" : guide}
              reducedMotion={reducedMotion}
              onSelect={onSelect}
              onHover={setHovered}
              onBackgroundClick={() => {
                if (Date.now() - lastSelectTime.current > 500) cancel();
              }}
            />
            {replacement && (
              <div role="group" aria-label="Replace flowers" className="replace-flowers">
                <span
                  className="replacement-swatch"
                  style={{
                    backgroundColor: PALETTE[replacement.color].hex,
                    ...swatchStyle(replacement.color),
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">Painted by {replacement.painter}</span>
                  <strong className="block truncate">{PALETTE[replacement.color].flower}</strong>
                </span>
                <button className="replace" onClick={() => void paint(replacement)}>
                  Replace
                </button>
                <button aria-label="Cancel repaint" onClick={cancel}>
                  <X size={18} />
                </button>
              </div>
            )}
            {zoomed && (
              <button
                className="absolute top-3 left-3 cursor-pointer rounded-2xl bg-canvas p-2 font-semibold text-xs text-forest-950 shadow-card"
                onClick={() => {
                  setView({ preset: "top", fit: true });
                  setDragMode("move");
                }}
              >
                <span className="block mx-auto size-12 lg:size-20 mb-1">
                  <Pattern design={design} small />
                </span>
                Fit view
              </button>
            )}
            {zoomed && (
              <div className="drag-mode" role="group" aria-label="Drag to move or rotate">
                <button aria-pressed={dragMode === "move"} onClick={() => setDragMode("move")}>
                  <Move size={16} />
                  Move
                </button>
                <button aria-pressed={dragMode === "rotate"} onClick={() => setDragMode("rotate")}>
                  <Rotate3D size={17} />
                  Rotate
                </button>
              </div>
            )}
            {canShowGaps && (
              <button
                className="absolute top-3 right-3 flex items-center gap-2 min-h-11 px-4 rounded-full cursor-pointer bg-canvas text-xs font-semibold text-forest-950 shadow-card aria-pressed:bg-forest-800 aria-pressed:text-white"
                aria-pressed={guide === "gaps"}
                onClick={() => setGuide(guide === "gaps" ? "guide" : "gaps")}
              >
                <ScanSearch size={16} /> {guide === "gaps" ? "Hide gaps" : "Show gaps"}
              </button>
            )}
            <div className="zoom-buttons" role="group" aria-label="Board zoom">
              <button
                aria-label="Zoom out"
                disabled={!zoomed}
                onClick={() => setZoomRequest({ factor: 1.6 })}
              >
                <Minus size={19} />
              </button>
              <button
                aria-label="Zoom in"
                disabled={zoom === "max"}
                onClick={() => setZoomRequest({ factor: 1 / 1.6 })}
              >
                <Plus size={19} />
              </button>
            </div>
          </div>

          {compact ? (
            <div className="paint-dock">
              <ColorPalette
                selected={brush}
                onSelect={choose}
                progress={
                  strokes.size
                    ? "Saving…"
                    : painted + " / " + design.sections.length.toLocaleString("en-US") + " filled"
                }
              />
              <div className="dock-tools">
                <div className="flex rounded-full bg-forest-950/5">
                  {(["top", "tilted", "angled"] as const).map((v) => (
                    <button
                      key={v}
                      className="capitalize"
                      aria-pressed={view.preset === v}
                      onClick={() => changeView(v)}
                    >
                      {v === "tilted" ? "3D" : v}
                    </button>
                  ))}
                </div>
                <button aria-pressed={showTarget} onClick={togglePreview}>
                  {showTarget ? <EyeOff size={16} /> : <Eye size={16} />} Preview
                </button>
                <button onClick={() => setMobileStatsOpen(true)}>
                  <BarChart3 size={16} />
                  Stats
                </button>
              </div>
            </div>
          ) : (
            <aside className="scroll-slim bg-canvas absolute top-4 bottom-4 right-4 w-[330px] rounded-4xl border border-forest-100 p-5 shadow-card overflow-y-auto z-20">
              <div className="space-y-5">
                <ProgressMeter />
                <div className="h-px bg-forest-100" />
                <ColorPalette selected={brush} onSelect={choose} />
                <SectionHint section={hovered} />
                <button
                  onClick={togglePreview}
                  className={`flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                    showTarget
                      ? "border-forest-400 bg-mint-50/70 text-forest-900 shadow-sm"
                      : "border-forest-950/10 text-ink-soft hover:bg-forest-100/50 hover:text-forest-900"
                  }`}
                >
                  {showTarget ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {showTarget ? "Hide finished preview" : "Preview finished design"}
                </button>
                <ViewPresets view={view.preset} onChange={changeView} />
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
          {compact && mobileStatsOpen && (
            <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-auto">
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
                    className="p-3 rounded-full text-forest-600 hover:bg-forest-100 cursor-pointer"
                  >
                    <X className="size-5" />
                  </button>
                </div>

                <div className="space-y-5">
                  <ProgressMeter />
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

      <CompletionOverlay dismissed={completionDismissed} onClose={() => setCompletionDismissed(true)} />
      <Toast message={toast || issue} />
    </div>
  );
}
