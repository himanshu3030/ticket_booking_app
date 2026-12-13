import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Button } from "./ui";

function navLinkClass({ isActive }) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? "bg-indigo/12 text-indigo"
      : "text-ink/75 hover:bg-ink/5 hover:text-ink"
  }`;
}

export default function Navbar() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate("/login");
  }

  return (
    <header className="border-b border-ink/10 bg-white/90 backdrop-blur-sm">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo focus:px-3.5 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-5">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-ink"
          >
            Ticketbox
          </Link>

          {user ? (
            <nav aria-label="Primary" className="flex flex-wrap items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                My bookings
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin" className={navLinkClass}>
                  Manage events
                </NavLink>
              ) : null}
            </nav>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user ? (
            <>
              <span className="max-w-[200px] truncate text-sm text-ink/70">
                {user.email}
              </span>
              <Button
                variant="secondary"
                onClick={handleSignOut}
                className="px-3 py-1.5"
              >
                Log out
              </Button>
            </>
          ) : (
            <nav aria-label="Account" className="flex items-center gap-1.5">
              <NavLink to="/login" className={navLinkClass}>
                Log in
              </NavLink>
              <NavLink to="/register" className={navLinkClass}>
                Sign up
              </NavLink>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
