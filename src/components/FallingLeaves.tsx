import { memo } from "react";
import { Leaf } from "lucide-react";

// The two fronds share one silhouette. The leaflets narrow towards the tip.
function Frond({ corner }: { corner: string }) {
  return (
    <svg className={"frond " + corner} viewBox="0 0 320 260" fill="currentColor">
      <path d="M-20 278 Q80 79 303 15 Q87 87 -11 280Z" />
      {Array.from({ length: 16 }, (_, i) => {
        const t = i / 16;
        const x = -20 + 200 * t + 123 * t * t;
        const y = 278 - 398 * t + 135 * t * t;
        const scale = 1.12 - 0.7 * t;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${-63 + t * 46}) scale(${scale})`}>
            <path d="M0 0Q42 -59 149 -91 Q74 -58 25 -15Z" />
            <path d="M0 0Q85 24 125 112 Q78 42 24 16Z" />
          </g>
        );
      })}
    </svg>
  );
}

function Jasmine() {
  return (
    <svg viewBox="-24 -24 48 48">
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i} transform={"rotate(" + 60 * i + ")"}>
          <path d="M0 1C-7 -5 -11 -18 1 -22Q13 -13 0 1" fill="#fffefa" stroke="#e7c078" strokeWidth=".65" />
          <path d="M0 1Q-4 -9 1 -21Q10 -12 0 1" fill="#ffedc3" />
        </g>
      ))}
      <circle r="4" fill="#fbaa1e" />
    </svg>
  );
}

// Stagger the first frame as well as each repeat. Typing or switching the
// room mode should never restart the fall.
const pieces = [
  { kind: "leaf", left: 3, size: 32, seconds: 26, delay: -7 },
  { kind: "gold", left: 97, size: 20, seconds: 21, delay: -6 },
  { kind: "coral", left: 4, size: 18, seconds: 22, delay: -16 },
  { kind: "leaf", left: 96, size: 28, seconds: 29, delay: -21 },
  { kind: "leaf", left: 49, size: 30, seconds: 25, delay: -10 },
  { kind: "gold", left: 9, size: 20, seconds: 19, delay: -3 },
  { kind: "leaf", left: 10, size: 25, seconds: 28, delay: -18 },
  { kind: "coral", left: 45, size: 19, seconds: 20, delay: -4 },
  { kind: "gold", left: 50, size: 21, seconds: 23, delay: -19 },
] as const;

export const FallingLeaves = memo(function FallingLeaves() {
  return (
    <div className="lobby-garden" aria-hidden="true">
      <div className="sunlight animate-aurora" />
      <div className="meadow animate-aurora" />
      <Frond corner="lower" />
      <Frond corner="upper" />
      <div className="floating-flora">
        <span className="animate-float">
          <Jasmine />
        </span>
        <span className="animate-float-slow">
          <Leaf />
        </span>
        <span className="animate-float-slow">
          <Jasmine />
        </span>
        <span className="animate-float">
          <Leaf />
        </span>
      </div>
      <div className="falling-leaves">
        {pieces.map(({ kind, left, size, seconds, delay }) => (
          <span
            key={left}
            className={kind}
            style={{
              left: left + "%",
              width: size,
              animationDuration: seconds + "s",
              animationDelay: delay + "s",
            }}
          >
            <svg viewBox="0 0 36 36" fill="currentColor">
              {kind === "leaf" ? (
                <>
                  <path d="M5 29C2 11 15 5 33 3C28 10 29 31 5 29Z" />
                  <path d="M5 29Q23 15 33 3C28 10 29 31 5 29Z" fill="#244824" opacity=".32" />
                  <path d="M2 34Q16 16 29 7M10 24L13 14M16 18L25 16" stroke="#fff1b8" fill="none" />
                </>
              ) : (
                <>
                  <path d="M7 31C11 21 3 12 12 6Q15 3 18 6Q24 1 26 7Q33 8 28 16C25 21 19 20 7 31Z" />
                  <path d="M7 31Q17 21 19 8Q21 17 26 9Q24 18 7 31Z" fill="#fff5bb" opacity=".55" />
                </>
              )}
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
});
