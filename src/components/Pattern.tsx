import { memo } from "react";
import type { Design } from "../lib/designs";
import { hexOf } from "../lib/palette";

export const Pattern = memo(function Pattern({ design }: { design: Design }) {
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
