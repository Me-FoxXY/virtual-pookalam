import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { teamWishes, type TeamWish } from "../lib/communityConfig";
import { Heart, Leaf } from "lucide-react";

interface Props {
  onEnterCanvas: () => void;
  user: { name: string } | null;
}

const accentBg: Record<string, string> = {
  mint: "bg-mint-500",
  sky: "bg-sky-500",
  violet: "bg-violet-500",
  forest: "bg-forest-500",
};

export function WishesPage({ onEnterCanvas, user }: Props) {
  const reduceMotion = useReducedMotion();
  const [online, setOnline] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/discord/members")
      .then((r) => r.json())
      .then((data) => {
        if (data && typeof data.online === "number") {
          setOnline(data.online);
        }
      })
      .catch(() => undefined);
  }, []);

  const fadeInUp = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
  };

  const stagger = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
  };

  // If user has reduced motion, render static layout
  const MotionDiv = reduceMotion ? "div" : motion.div;

  return (
    <div className="relative min-h-screen w-full overflow-y-auto px-4 pb-20 pt-24 sm:px-6 md:pt-32">
      {/* Page Header */}
      <header className="mx-auto max-w-5xl">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Left Column: Title & Intro */}
          <MotionDiv
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="flex flex-col items-center lg:items-start text-center lg:text-left"
          >
            <div className="flex flex-wrap justify-center lg:justify-start gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-100/80 via-white/80 to-emerald-100/80 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-amber-900 shadow-soft">
                <Leaf className="size-3.5 text-emerald-600" /> Onam Celebration 🌼
              </span>
              {online !== null && (
                <span className="inline-flex items-center gap-2 rounded-full border border-forest-200 bg-white/70 px-4 py-1.5 text-xs font-bold text-forest-700 shadow-soft">
                  <span className="relative flex size-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-400 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-mint-500" />
                  </span>
                  <span className="text-forest-900 font-bold">{online}</span> Online Now
                </span>
              )}
            </div>
            <h1 className="mt-4 text-balance text-3xl font-bold leading-tight text-forest-950 sm:text-5xl lg:text-6xl">
              Happy Onam from the <span className="text-gradient font-bold">Team</span>
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-sm sm:text-lg leading-relaxed text-ink-soft">
              Welcome, {user ? user.name : "friend"}! Welcome to our virtual community treehouse. 
              Explore warm wishes from our team and help us fill our collaborative flower carpet.
            </p>

            <div className="mt-6 w-full sm:w-auto">
              <button
                onClick={onEnterCanvas}
                className="group relative inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-forest-grad px-6 sm:px-8 py-3.5 sm:py-4 font-semibold text-white shadow-soft transition-all duration-300 hover:shadow-glow hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span className="text-lg group-hover:rotate-12 transition-transform duration-300">🌼</span>
                Help Paint the Pookkalam
              </button>
            </div>
          </MotionDiv>

          {/* Right Column: Hero Banner GIF Card */}
          <MotionDiv
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="w-full"
          >
            <HeroBanner reduce={!!reduceMotion} />
          </MotionDiv>
        </div>
      </header>

      {/* Wishes Section */}
      <section className="mx-auto mt-20 max-w-5xl">
        <MotionDiv
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="flex flex-col items-center text-center"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest-600">
            <Heart className="size-3.5 fill-onam-pink text-onam-pink" /> Festive Wishes
          </span>
          <h2 className="mt-2 text-2xl font-bold text-forest-950 sm:text-3xl">Greetings from Staff</h2>
        </MotionDiv>

        <MotionDiv
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="mt-10 grid gap-6 sm:grid-cols-2"
        >
          {teamWishes.map((w: TeamWish) => (
            <MotionDiv
              key={w.name}
              variants={fadeInUp}
              className="glass relative rounded-4xl p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card flex flex-col justify-between"
            >
              <div className="flex gap-4">
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-base font-bold text-white shadow-soft ${
                    accentBg[w.accent]
                  }`}
                >
                  {w.initials}
                </span>
                <div className="flex items-center">
                  <h3 className="font-display text-lg font-bold text-forest-950 leading-tight">{w.name}</h3>
                </div>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-ink-soft italic">
                "{w.message}"
              </p>
            </MotionDiv>
          ))}
        </MotionDiv>
      </section>
    </div>
  );
}

interface HeroBannerProps {
  reduce: boolean;
}

function HeroBanner({ reduce }: HeroBannerProps) {
  return (
    <div className="relative mx-auto w-full max-w-xl py-6">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[3rem] bg-mint-400/20 opacity-25 blur-3xl" />

      <div className="relative overflow-hidden rounded-5xl border border-white/60 bg-white/40 p-2.5 shadow-glow backdrop-blur">
        {reduce ? (
          <div className="aspect-[4/3] w-full rounded-[2rem] bg-forest-100" />
        ) : (
          <img
            src="/hero-banner.gif"
            alt="Discord Community Banner"
            className="aspect-[4/3] w-full rounded-[2rem] object-cover"
          />
        )}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-2.5 rounded-[2rem] ring-1 ring-inset ring-white/30 [background:linear-gradient(180deg,transparent_55%,rgba(15,42,29,0.15))]"
        />
      </div>
    </div>
  );
}
