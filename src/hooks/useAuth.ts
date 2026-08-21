import { useEffect, useState } from "react";
import { fetchMe, logout as apiLogout, LOGIN_URL, type ApiUser } from "../lib/api";

export type AuthUser = ApiUser;

interface AuthState {
  loading: boolean;
  user: AuthUser | null;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({ loading: true, user: null });

  useEffect(() => {
    let active = true;
    fetchMe().then((user) => {
      if (active) setState({ loading: false, user });
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    ...state,
    signIn: () => {
      window.location.href = LOGIN_URL;
    },
    signOut: async () => {
      await apiLogout();
      setState({ loading: false, user: null });
    },
  };
}
