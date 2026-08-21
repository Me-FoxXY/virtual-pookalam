import { LogOut } from "lucide-react";
import type { AuthUser } from "../hooks/useAuth";

interface Props {
  user: AuthUser;
  onSignOut: () => void;
}

export function UserBadge({ user, onSignOut }: Props) {
  return (
    <div className="flex items-center gap-2.5">
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt="" className="size-8 rounded-full ring-1 ring-white/15" />
      ) : (
        <div className="grid size-8 place-items-center rounded-full bg-[var(--color-blurple)] text-sm font-bold">
          {user.name.charAt(0).toUpperCase()}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="text-xs text-[var(--color-text-dim)]">signed in with Discord</p>
      </div>
      <button
        onClick={onSignOut}
        title="Sign out"
        className="rounded-lg p-1.5 text-[var(--color-text-dim)] transition-colors hover:bg-white/5 hover:text-[var(--color-text)]"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  );
}
