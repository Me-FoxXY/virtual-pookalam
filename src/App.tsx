import { useEffect } from "react";
import { useAuth } from "./hooks/useAuth";
import { Login } from "./components/Login";
import { CarpetLayout } from "./components/CarpetLayout";
import { useCarpetStore } from "./lib/carpetStore";
import { SECTIONS } from "./generated/pookkalam.geometry";
import { PageBackdrop } from "./components/PageBackdrop";

/** Dev-only: `?preview` renders the carpet without auth for visual checks. */
const previewParam =
  import.meta.env.DEV ? new URLSearchParams(window.location.search).get("preview") : null;
const PREVIEW = previewParam !== null;
const PREVIEW_FILLED = previewParam === "filled";

export default function App() {
  const { loading, user, signIn, signOut } = useAuth();

  useEffect(() => {
    if (!PREVIEW_FILLED) return;
    useCarpetStore.getState().bootstrap(
      SECTIONS.filter((_, i) => i % 8 !== 0).map((s) => ({
        section_id: s.id,
        color: s.correctColor,
        version: 1,
        filled_by_name: "Community",
      })),
    );
  }, []);

  let content;

  if (PREVIEW) {
    content = (
      <CarpetLayout
        user={{ id: "preview", name: "Preview", avatarUrl: null }}
        onSignOut={() => undefined}
        live={false}
      />
    );
  } else if (loading) {
    content = (
      <div className="grid h-full place-items-center">
        <div className="flex flex-col items-center gap-3 text-forest-700">
          <div className="size-8 animate-spin rounded-full border-2 border-forest-200 border-t-forest-600" />
          <p className="text-sm font-semibold">Preparing the Pookkalam…</p>
        </div>
      </div>
    );
  } else if (!user) {
    content = <Login onSignIn={signIn} />;
  } else {
    content = <CarpetLayout user={user} onSignOut={signOut} />;
  }

  return (
    <div className="relative h-full w-full">
      <PageBackdrop />
      {content}
    </div>
  );
}
