import { Leaf } from "lucide-react";

/** Ambient aurora blobs drifting behind content */
export function AuroraBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="animate-aurora absolute -left-20 -top-20 h-[30rem] w-[30rem] rounded-full bg-mint-300/30 blur-[100px]" />
      <div className="animate-aurora absolute right-[-8rem] top-12 h-[34rem] w-[34rem] rounded-full bg-sky-300/25 blur-[100px] [animation-delay:-6s]" />
      <div className="animate-aurora absolute bottom-[-10rem] left-1/3 h-[28rem] w-[28rem] rounded-full bg-forest-300/20 blur-[100px] [animation-delay:-12s]" />
    </div>
  );
}

/** Sun rays radial glow overlay */
export function SunRays() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_70%_20%,_rgba(255,244,214,0.4)_0%,_rgba(255,244,214,0)_70%)]"
    />
  );
}

/** Topographic SVG contour lines */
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
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.06] text-forest-900"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={1.2} />
      ))}
    </svg>
  );
}

/** Floating, rotating leaves representing nature */
export function FloatingLeaves() {
  const leaves = [
    { top: "8%", left: "5%", size: 24, rot: -15, delay: "0s", color: "text-forest-400/25" },
    { top: "18%", left: "90%", size: 30, rot: 25, delay: "-2.5s", color: "text-mint-500/20" },
    { top: "60%", left: "8%", size: 20, rot: 10, delay: "-5s", color: "text-sage-500/25" },
    { top: "72%", left: "85%", size: 28, rot: -30, delay: "-1.8s", color: "text-teal-400/20" },
    { top: "45%", left: "46%", size: 16, rot: 5, delay: "-4s", color: "text-forest-300/20" },
  ];

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {leaves.map((l, i) => (
        <Leaf
          key={i}
          className="animate-float absolute shrink-0"
          style={{
            top: l.top,
            left: l.left,
            width: l.size,
            height: l.size,
            transform: `rotate(${l.rot}deg)`,
            animationDelay: l.delay,
            color: `color-mix(in oklab, currentColor 10%, ${l.color.includes("forest") ? "var(--color-forest-400)" : l.color.includes("mint") ? "var(--color-mint-500)" : "var(--color-sage-500)"})`,
            opacity: 0.35,
          }}
        />
      ))}
    </div>
  );
}

/** Composite full-screen nature background backdrop */
export function PageBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-50 overflow-hidden bg-[var(--color-canvas)]">
      <AuroraBackground />
      <SunRays />
      <div className="absolute inset-x-0 bottom-0 h-1/2">
        <TopographyLines />
      </div>
      <FloatingLeaves />
    </div>
  );
}
