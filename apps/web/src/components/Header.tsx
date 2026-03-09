import { Link } from "@tanstack/react-router";

import { useEffect, useState } from "react";
import { Home, Menu, X } from "lucide-react";
import { getApiBaseUrl } from "@/lib/trpcQuerySetup.tsx";

type AuthState = {
  authenticated: boolean;
  user: {
    name?: string;
    preferredUsername?: string;
    email?: string;
  } | null;
};

const demoLinks = [
  { to: "/", label: "Home" },
  { to: "/transactions", label: "Transactions Demo" },
  { to: "/trpc-example", label: "tRPC Hello Demo" },
] as const;

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [auth, setAuth] = useState<AuthState>({
    authenticated: false,
    user: null,
  });
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAuth() {
      try {
        const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
          credentials: "include",
        });
        if (!response.ok) {
          setAuth({ authenticated: false, user: null });
          return;
        }
        const nextAuth = (await response.json()) as AuthState;
        if (!cancelled) setAuth(nextAuth);
      } catch {
        if (!cancelled) setAuth({ authenticated: false, user: null });
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }

    void loadAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  const displayName =
    auth.user?.name ??
    auth.user?.preferredUsername ??
    auth.user?.email ??
    "Signed in";

  function login() {
    window.location.href = `${getApiBaseUrl()}/auth/login`;
  }

  async function logout() {
    const response = await fetch(`${getApiBaseUrl()}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) return;
    const data = (await response.json()) as { logoutUrl?: string | null };
    setAuth({ authenticated: false, user: null });

    if (data.logoutUrl) {
      window.location.href = data.logoutUrl;
    }
  }

  return (
    <>
      <header className="p-4 flex items-center justify-between bg-gray-800 text-white shadow-lg gap-4">
        <div className="flex items-center">
          <button
            onClick={() => setIsOpen(true)}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Open menu"
          >
            <Menu size={24} />
          </button>
          <h1 className="ml-4 text-xl font-semibold">
            <Link to="/">
              <img
                src="/tanstack-word-logo-white.svg"
                alt="TanStack Logo"
                className="h-10"
              />
            </Link>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {authLoading ? (
            <span className="text-sm text-gray-300">Checking auth…</span>
          ) : auth.authenticated ? (
            <>
              <span className="text-sm text-gray-200 hidden sm:inline">
                {displayName}
              </span>
              <button
                onClick={logout}
                className="px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors text-sm"
              >
                Logout
              </button>
            </>
          ) : (
            <button
              onClick={login}
              className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 transition-colors text-sm font-medium"
            >
              Login
            </button>
          )}
        </div>
      </header>

      <aside
        className={`fixed top-0 left-0 h-full w-80 bg-gray-900 text-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold">Navigation</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto">
          {demoLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors mb-2"
              activeProps={{
                className:
                  "flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
              }}
            >
              <Home size={20} />
              <span className="font-medium">{link.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
    </>
  );
}
