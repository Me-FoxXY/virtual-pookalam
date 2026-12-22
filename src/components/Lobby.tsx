import { petalSurface } from "../lib/petalSurface";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, CircleHelp, Flower2, X } from "lucide-react";
import { patterns } from "../lib/designs";
import { send, messageFor } from "../lib/api";
import { Pattern } from "./Pattern";
import "./lobby.css";

const petalUrl = petalSurface().toDataURL();
function Blossom() {
  return (
    <svg width="36" height="36" viewBox="-20 -20 40 40" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse
          key={i}
          cy="-11"
          rx="2.6"
          ry="8"
          fill={i % 2 ? "#c44320" : "#f28a1a"}
          transform={"rotate(" + i * 30 + ")"}
        />
      ))}
      <circle r="5" fill="#f6be23" />
    </svg>
  );
}

export function Lobby({ invite, issue }: { invite: string; issue: string }) {
  const [join, setJoin] = useState(!!invite);
  const [code, setCode] = useState(invite);
  const [name, setName] = useState("");
  const [index, setIndex] = useState(0);
  const [invalid, setInvalid] = useState<"name" | "code" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState<"classic" | "detailed">("detailed");
  const design = patterns[index][size];
  async function enter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const field = !name.trim() ? "name" : join && !/^[A-HJ-NP-Z2-9]{6}$/.test(code.trim()) ? "code" : null;
    setInvalid(field);
    if (field) {
      setError(
        field === "name" ? "Enter your name to continue." : "Enter the six-character code from your host.",
      );
      e.currentTarget.querySelector<HTMLInputElement>('[name="' + field + '"]')?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await send(join ? "join" : "create", { name, code: code.trim(), designId: design.id });
      location.assign("/?room=" + result.code);
    } catch (err) {
      setError(messageFor(err));
      setBusy(false);
    }
  }
  function mode(next: boolean) {
    setInvalid(null);
    setJoin(next);
    setError("");
  }
  return (
    <main className="lobby scroll-slim">
      <header>
        <div className="wordmark">
          <Blossom />
          Virtual Pookalam
        </div>
        <button className="guide" onClick={() => dialog.current?.showModal()}>
          <CircleHelp size={17} /> How to play
        </button>
      </header>
      <section className="welcome">
        <div className="showcase">
          <div className="art">
            <Pattern design={join ? patterns[0].detailed : design} />
            <span
              aria-hidden="true"
              className="petal-surface"
              style={{ backgroundImage: "url(" + petalUrl + ")" }}
            />
          </div>
          {!join && (
            <div className="caption">
              <button
                type="button"
                aria-label="Previous design"
                onClick={() => setIndex((index + patterns.length - 1) % patterns.length)}
              >
                <ChevronLeft />
              </button>
              <div aria-live="polite">
                <h2>{design.name}</h2>
                <p>
                  {design.difficulty} · {design.sections.length} areas
                </p>
              </div>
              <button
                type="button"
                aria-label="Next design"
                onClick={() => setIndex((index + 1) % patterns.length)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
        <form
          noValidate
          autoComplete="off"
          onSubmit={enter}
          onInput={() => {
            setInvalid(null);
            setError("");
          }}
        >
          <div className="eyebrow">
            <Flower2 size={16} /> Celebrate Onam
          </div>
          <h1>{join ? "Join your friends" : "Bloom together"}</h1>
          <p>
            {join
              ? "Enter your name and the code shared by your host."
              : "Pick a design and invite friends to colour a Pookalam, one petal at a time."}
          </p>
          <div className="modes">
            <button type="button" aria-pressed={!join} onClick={() => mode(false)}>
              Create room
            </button>
            <button type="button" aria-pressed={join} onClick={() => mode(true)}>
              Join room
            </button>
          </div>
          <label>
            Your name
            <input
              required
              name="name"
              aria-invalid={invalid === "name"}
              aria-describedby={invalid === "name" ? "entry-error" : undefined}
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {join ? (
            <label>
              Room code
              <input
                className="room-input"
                name="code"
                aria-invalid={invalid === "code"}
                aria-describedby={invalid === "code" ? "entry-error" : undefined}
                autoComplete="off"
                spellCheck={false}
                placeholder="6-character code"
                required
                minLength={6}
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().trim())}
              />
            </label>
          ) : (
            <>
              <fieldset>
                <legend>Choose a design</legend>
                <div className="choices">
                  {patterns.map(({ classic: d }, i) => (
                    <button
                      type="button"
                      key={d.id}
                      aria-pressed={i === index}
                      aria-label={d.name}
                      onClick={() => setIndex(i)}
                    >
                      <Pattern design={d} />
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="detail-options" role="group" aria-label="Painting size">
                {(["classic", "detailed"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={size === option}
                    onClick={() => setSize(option)}
                  >
                    <span>{option === "classic" ? "Classic" : "Detailed"}</span>
                    <span>{patterns[index][option].sections.length} areas</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {(error || (join && issue)) && (
            <p id="entry-error" role="alert">
              {error || issue}
            </p>
          )}
          <button disabled={busy} className="primary">
            {busy ? "Opening…" : join ? "Join room" : "Create room"} <ArrowRight size={19} />
          </button>
        </form>
      </section>
      <footer>
        Created by{" "}
        <a href="https://github.com/Me-FoxXY" target="_blank" rel="noreferrer">
          Me-FoxXY
        </a>
      </footer>
      <dialog aria-label="How to play" className="instructions scroll-slim" ref={dialog}>
        <button aria-label="Close" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <h2>How to play</h2>
        <ol>
          <li>
            Choose Classic for a quick design or Detailed for a longer group session. Share the six-character
            code with friends.
          </li>
          <li>Copy the room link to invite others. Anyone with the code can join an unlocked room.</li>
          <li>
            Choose a colour and tap a petal to fill it. Zoom in to paint smaller details, drag to move around,
            then tap Fit view to return.
          </li>
          <li>
            Fill every petal together. If you repaint one, it counts towards your score instead of the
            previous painter’s.
          </li>
        </ol>
      </dialog>
    </main>
  );
}
