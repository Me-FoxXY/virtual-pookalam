import { motion, useReducedMotion } from "framer-motion";
import heroArt from "../generated/hero.svg";
import { Leaf } from "lucide-react";

interface Props {
  onSignIn: () => void;
}

export function Login({ onSignIn }: Props) {
  const reduceMotion = useReducedMotion();

  const fadeInUp = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
  };

  const MotionDiv = reduceMotion ? "div" : motion.div;

  return (
    <div className="relative flex flex-col justify-between min-h-screen overflow-y-auto px-4 py-8 sm:px-6 md:py-12">
      <div className="relative z-10 my-auto grid w-full max-w-5xl items-center gap-8 md:grid-cols-2">
        {/* Left: Branding & Sign In */}
        <MotionDiv
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center md:text-left flex flex-col items-center md:items-start"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-100/80 via-white/80 to-emerald-100/80 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-amber-900 shadow-soft">
            <Leaf className="size-3.5 text-emerald-600" /> Onam Pookkalam 2026 🌼
          </span>

          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl text-forest-950">
            Virtual <span className="text-gradient font-bold">Atham</span>
          </h1>

          <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-ink-soft">
            A collaborative 3D flower carpet coloured in together by our community.
            Log in with Discord, pick your flower palette, and watch your petals bloom to life live with everyone.
          </p>

          <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row w-full sm:w-auto">
            <button
              onClick={onSignIn}
              className="flex w-full items-center justify-center gap-2.5 rounded-full bg-forest-grad px-8 py-3.5 font-semibold text-white shadow-soft transition-all duration-300 hover:shadow-glow hover:-translate-y-0.5 active:translate-y-0 cursor-pointer sm:w-auto"
            >
              <DiscordMark className="size-5" />
              Continue with Discord
            </button>
          </div>
          
          <span className="mt-3 text-xs font-semibold text-forest-600/80 tracking-wide">
            700+ members · collaborative 3D environment
          </span>
        </MotionDiv>

        {/* Right: Spinning Pookkalam Art */}
        <MotionDiv
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] as const, delay: 0.1 }}
          className="relative mx-auto aspect-square w-full max-w-[260px] sm:max-w-sm md:max-w-md shrink-0"
        >
          <div className="absolute inset-0 rounded-full bg-onam-orange/15 blur-3xl" />
          <img
            src={heroArt}
            alt="Vibrant Traditional Pookkalam Design"
            className="relative size-full drop-shadow-2xl [animation:spin_100s_linear_infinite]"
          />
        </MotionDiv>
      </div>

      <p className="pt-6 pb-2 text-center text-xs font-semibold text-forest-600/70 tracking-wide">
        Created for the community · Happy Onam 🌸
      </p>

      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

function DiscordMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.24.5a18.3 18.3 0 0 1 4.36 1.4 16.6 16.6 0 0 0-14.98 0A18.3 18.3 0 0 1 8.9 3.5L8.65 3A19.8 19.8 0 0 0 3.7 4.4C.62 8.98-.22 13.44.2 17.84a19.95 19.95 0 0 0 6.06 3.06l.79-1.28c-.66-.25-1.3-.55-1.9-.9.16-.12.32-.24.47-.36a14.24 14.24 0 0 0 12.16 0c.15.13.31.25.47.36-.6.36-1.24.66-1.9.91l.78 1.27a19.9 19.9 0 0 0 6.07-3.06c.5-5.1-.85-9.52-3.47-13.45ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.2 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.21 0 2.19 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z" />
    </svg>
  );
}
