import { Leaf } from "lucide-react";

/** Ambient festive aurora blobs drifting behind content (Marigold Amber + Meadow Green) */
export function AuroraBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Warm Marigold Gold Ambient Glow Top-Left */}
      <div className="animate-aurora absolute -left-20 -top-20 h-[32rem] w-[32rem] rounded-full bg-amber-300/35 blur-[110px]" />
      {/* Festive Warm Orange Glow Top-Right */}
      <div className="animate-aurora absolute right-[-8rem] top-12 h-[34rem] w-[34rem] rounded-full bg-orange-400/25 blur-[120px] [animation-delay:-6s]" />
      {/* Fresh Meadow Green Glow Bottom-Center */}
      <div className="animate-aurora absolute bottom-[-10rem] left-1/3 h-[30rem] w-[30rem] rounded-full bg-emerald-400/20 blur-[100px] [animation-delay:-12s]" />
      {/* Soft Crimson/Rose Accent Glow Center */}
      <div className="animate-aurora absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[26rem] w-[26rem] rounded-full bg-rose-300/15 blur-[120px] [animation-delay:-9s]" />
    </div>
  );
}

/** Warm festive sun rays radial glow overlay */
export function SunRays() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(65%_65%_at_50%_15%,_rgba(254,235,188,0.55)_0%,_rgba(254,235,188,0)_75%)]"
    />
  );
}

/** Topographic SVG contour lines in soft warm green tint */
export function TopographyLines() {
  const lines = 8;
  const width = 1200;
  const gap = 40;
  const height = 40 + lines * gap;
  const seg = 6;

  const paths = Array.from({ length: lines }, (_, i) => {
    const y = 30 + i * gap;
    const amp = 12 + (i % 3) * 6;
    let d = `M0 ${y}`;
    for (let s = 1; s <= seg; s++) {
      const x = (width / seg) * s;
      const cx = x - width / seg / 2;
      const cy = y + (s % 2 === 0 ? amp : -amp);
      d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${x.toFixed(1)} ${y}`;
    }
    return d;
  });

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.07] text-forest-900"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={1.2} />
      ))}
    </svg>
  );
}

/** Floating leaves and festive flower petals drifting gently */
export function FloatingFloralElements() {
  const floralItems = [
    { type: "leaf", top: "7%", left: "4%", size: 24, rot: -15, delay: "0s", color: "text-emerald-500/40" },
    { type: "flower", icon: "🌼", top: "12%", left: "88%", size: 26, rot: 20, delay: "-2s", color: "opacity-80" },
    { type: "leaf", top: "62%", left: "7%", size: 20, rot: 10, delay: "-5s", color: "text-forest-400/35" },
    { type: "flower", icon: "🌺", top: "75%", left: "82%", size: 28, rot: -25, delay: "-1.5s", color: "opacity-75" },
    { type: "flower", icon: "🌸", top: "25%", left: "15%", size: 22, rot: 12, delay: "-3.5s", color: "opacity-70" },
    { type: "leaf", top: "42%", left: "92%", size: 26, rot: -18, delay: "-4.2s", color: "text-teal-500/35" },
    { type: "flower", icon: "🏵️", top: "82%", left: "22%", size: 24, rot: 30, delay: "-6s", color: "opacity-75" },
    { type: "leaf", top: "20%", left: "52%", size: 18, rot: 8, delay: "-3s", color: "text-emerald-400/30" },
  ];

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden select-none">
      {floralItems.map((item, i) => (
        <div
          key={i}
          className="animate-float absolute shrink-0 flex items-center justify-center transition-all"
          style={{
            top: item.top,
            left: item.left,
            transform: `rotate(${item.rot}deg)`,
            animationDelay: item.delay,
          }}
        >
          {item.type === "leaf" ? (
            <Leaf
              style={{ width: item.size, height: item.size }}
              className={`${item.color}`}
            />
          ) : (
            <span
              style={{ fontSize: `${item.size}px` }}
              className={`drop-shadow-xs ${item.color}`}
            >
              {item.icon}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** Composite full-screen nature & Onam festive backdrop */
export function PageBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-50 overflow-hidden bg-[var(--color-canvas)]">
      <AuroraBackground />
      <SunRays />
      <div className="absolute inset-x-0 bottom-0 h-1/2">
        <TopographyLines />
      </div>
      <FloatingFloralElements />
    </div>
  );
}
