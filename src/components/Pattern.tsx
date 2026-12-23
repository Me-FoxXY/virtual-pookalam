import { memo, useLayoutEffect, useRef } from "react";
import type { Design } from "../lib/designs";
import { hexOf } from "../lib/palette";

// A single canvas keeps large designs out of the DOM, especially in the thumbnail strip.
function FestivalPreview({ design, small }: { design: Design; small: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = small ? 192 : 1200;
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(size / 1010, 0, 0, -size / 1010, size / 2, size / 2);
    ctx.clearRect(-505, -505, 1010, 1010);
    ctx.fillStyle = "#641c20";
    ctx.beginPath();
    ctx.arc(0, 0, 499, 0, 2 * Math.PI);
    ctx.fill();
    for (const section of design.sections) {
      ctx.beginPath();
      for (const loop of [section.shape, ...(section.holes ?? [])]) {
        ctx.moveTo(...loop[0]);
        for (let i = 1; i < loop.length; i++) ctx.lineTo(...loop[i]);
        ctx.closePath();
      }
      ctx.fillStyle = hexOf(section.correctColor);
      ctx.fill("evenodd");
    }
  }, [design, size]);
  return <canvas aria-hidden="true" className="block size-full" ref={ref} width={size} height={size} />;
}

export const Pattern = memo(function Pattern({ design, small = false }: { design: Design; small?: boolean }) {
  if (design.id.startsWith("festival-")) return <FestivalPreview design={design} small={small} />;
  return (
    <svg aria-hidden="true" viewBox="-505 -505 1010 1010" className="block size-full">
      <circle r="500" fill="#641c20" />
      <g transform="scale(1 -1)">
        {design.sections.map((section) => (
          <path
            key={section.id}
            d={[section.shape, ...(section.holes ?? [])]
              .map((loop) => "M" + loop.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join("L") + "Z")
              .join("")}
            fillRule="evenodd"
            fill={hexOf(section.correctColor)}
            stroke="#4e201855"
            strokeWidth="1.8"
          />
        ))}
      </g>
    </svg>
  );
});
