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

export function FallingLeaves() {
  return (
    <div className="falling-leaves" aria-hidden="true">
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
  );
}
