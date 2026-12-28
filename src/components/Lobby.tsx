import petalUrl from "../flowers/marigolds.webp";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, CircleHelp, Flower2, Pause, Play, X } from "lucide-react";
import { festivals } from "../lib/festivals";
import { patterns } from "../lib/designs";
import { rememberName, savedName } from "../lib/displayName";
import { send, messageFor, RoomError } from "../lib/api";
import { Pattern } from "./Pattern";
import { FallingLeaves } from "./FallingLeaves";
import "./lobby.css";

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
  const [paused, setPaused] = useState(false);
  const [join, setJoin] = useState(!!invite);
  const [code, setCode] = useState(invite);
  const [remembered, setRemembered] = useState(savedName);
  const [name, setName] = useState(remembered);
  const nameInput = useRef<HTMLInputElement>(null);
  const [standardIndex, setStandardIndex] = useState(0);
  const [festivalIndex, setFestivalIndex] = useState(0);
  const [invalid, setInvalid] = useState<"name" | "code" | null>(null);
  const [error, setError] = useState(issue);
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState<"classic" | "detailed" | "festival">("detailed");
  const isFestival = size === "festival";
  const index = isFestival ? festivalIndex : standardIndex;
  const setIndex = isFestival ? setFestivalIndex : setStandardIndex;
  const designs = isFestival ? festivals : patterns.map((p) => p.classic);
  const design = size === "festival" ? festivals[index] : patterns[index][size];
  async function enter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const field = !name.trim() ? "name" : join && !/^[A-HJ-NP-Z2-9]{6}$/.test(code.trim()) ? "code" : null;
    setInvalid(field);
    if (field) {
      setError(field === "name" ? "Enter your name to continue." : "Enter a valid 6-character room code.");
      e.currentTarget
        .querySelector<HTMLInputElement>('[name="' + field + '"]')
        ?.focus({ preventScroll: true });
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await send(join ? "join" : "create", { name, code: code.trim(), designId: design.id });
      location.assign("/?room=" + result.code);
    } catch (err) {
      if (join && err instanceof RoomError) {
        if (err.status === 409) setInvalid("name");
        if (err.status === 404 || err.status === 410) setInvalid("code");
      }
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
    <main className="lobby scroll-slim" data-paused={paused || undefined}>
      <FallingLeaves />
      <header>
        <div className="wordmark">
          <Blossom />
          Virtual Pookalam
        </div>
        <div className="lobby-tools">
          <button
            type="button"
            className="motion-toggle"
            aria-label={paused ? "Play background animation" : "Pause background animation"}
            title={paused ? "Play background animation" : "Pause background animation"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button className="guide" aria-label="How to play" onClick={() => dialog.current?.showModal()}>
            <CircleHelp size={17} /> <span>How to play</span>
          </button>
        </div>
      </header>
      <section className="welcome">
        <div className={join ? "showcase joining" : "showcase"}>
          <div className="art">
            <svg
              className="halo"
              aria-hidden="true"
              viewBox="-300 -300 600 600"
              fill="none"
              stroke="currentColor"
            >
              <circle r="257" />
              <circle r="271" strokeWidth="3" strokeDasharray="0.5 7.38" strokeLinecap="round" />
              <circle r="283" strokeOpacity=".55" />
              {Array.from({ length: 8 }, (_, i) => (
                <g key={i} transform={"rotate(" + 45 * i + ") translate(0 -283)"}>
                  <path d="M-15 0Q-4 -2 0 -12Q4 -2 15 0Q4 2 0 12Q-4 2 -15 0Z" fill="#fff0cd" />
                  <path d="M0 -6L4 0L0 6L-4 0Z" fill="currentColor" />
                </g>
              ))}
            </svg>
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
                onClick={() => setIndex((index + designs.length - 1) % designs.length)}
              >
                <ChevronLeft />
              </button>
              <div aria-live="polite">
                <h2>{design.name}</h2>
                <p>
                  {design.difficulty} · {design.sections.length.toLocaleString("en-US")} areas
                </p>
              </div>
              <button
                type="button"
                aria-label="Next design"
                onClick={() => setIndex((index + 1) % designs.length)}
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
          <h1>
            {join ? (
              <>
                Join your <em>friends</em>
              </>
            ) : (
              <>
                Bloom <em>together</em>
              </>
            )}
          </h1>
          <p>
            {join
              ? "Enter your name and the code shared by your host."
              : "Choose a design and invite friends to colour it with you."}
          </p>
          <div className="modes">
            <button type="button" aria-pressed={!join} onClick={() => mode(false)}>
              Create room
            </button>
            <button type="button" aria-pressed={join} onClick={() => mode(true)}>
              Join room
            </button>
          </div>
          <div className="name-field">
            <label htmlFor="display-name">Your name</label>
            <input
              id="display-name"
              ref={nameInput}
              required
              name="name"
              autoCapitalize="words"
              enterKeyHint={join ? "next" : "go"}
              aria-invalid={invalid === "name"}
              aria-describedby={invalid === "name" ? "entry-error" : undefined}
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {remembered && name === remembered && (
              <button
                className="forget-name"
                type="button"
                title="Forget saved name"
                aria-label="Forget saved name"
                onClick={() => {
                  rememberName("");
                  setRemembered("");
                  setName("");
                  setError("");
                  setInvalid(null);
                  nameInput.current?.focus({ preventScroll: true });
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          {join ? (
            <label>
              Room code
              <input
                className="room-input"
                autoCapitalize="characters"
                enterKeyHint="go"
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
              <div className="size-caption">
                Painting size <span>Festival for larger groups</span>
              </div>
              <div className="detail-options" role="group" aria-label="Painting size">
                {(["classic", "detailed", "festival"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={size === option}
                    onClick={() => setSize(option)}
                  >
                    <span>
                      {option === "festival" ? "Festival" : option === "classic" ? "Classic" : "Detailed"}
                    </span>
                    <span>
                      {option === "festival" ? "530–1,016" : patterns[standardIndex][option].sections.length}{" "}
                      areas
                    </span>
                  </button>
                ))}
              </div>
              <fieldset>
                <legend>{isFestival ? "Choose a festival design" : "Choose a design"}</legend>
                <div className={isFestival ? "festival-choices" : "choices"}>
                  {designs.map((d, i) => (
                    <button
                      type="button"
                      key={d.id}
                      aria-pressed={i === index}
                      aria-label={isFestival ? d.name + ", " + d.sections.length + " areas" : d.name}
                      onClick={() => setIndex(i)}
                    >
                      <Pattern design={d} small />
                      {isFestival && <span>{d.sections.length.toLocaleString("en-US")}</span>}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          <div id="entry-error" role="alert">
            {error}
          </div>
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
            Choose Classic for a quick design, Detailed for a longer session or Festival for a large group. On
            Festival designs, use Show gaps after your first fill to find the remaining areas.
          </li>
          <li>Copy the room link to invite others. Anyone with the code can join an unlocked room.</li>
          <li>
            Tap an empty area to match the design, or choose a flower first to use your own colour. Zoom in,
            then choose Move or Rotate and drag. Tap Fit view to see the whole design.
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
