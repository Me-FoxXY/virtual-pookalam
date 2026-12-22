import { memo } from "react";
import type { Design } from "../lib/designs";
import { hexOf } from "../lib/palette";

export const Pattern = memo(function Pattern({ design }: { design: Design }) {
  return (
    <svg aria-hidden="true" viewBox="-505 -505 1010 1010" className="block size-full">
      <circle r="500" fill={design.id === "mahabali" ? "#185737" : "#641c20"} />
      <g transform="scale(1 -1)">
        {design.sections.map((section) => (
          <polygon
            key={section.id}
            points={section.shape.map(([x, y]) => Math.round(x) + "," + Math.round(y)).join(" ")}
            fill={hexOf(section.correctColor)}
            stroke={hexOf(section.correctColor)}
            strokeWidth="3"
          />
        ))}
      </g>
    </svg>
  );
});
