import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Button } from "./ui";

function navLinkClass({ isActive }) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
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
    <header className="border-b border-ink/10 bg-white/95 backdrop-blur-sm">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo focus:px-3.5 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-ink"
          >
            Ticketbox
          </Link>

          {user ? (
            <div className="flex items-center gap-2 md:hidden">
              <Button
                variant="secondary"
                onClick={handleSignOut}
                className="px-3 py-1.5 text-xs"
              >
                Log out
              </Button>
            </div>
          ) : (
            <nav aria-label="Account" className="flex items-center gap-1.5 md:hidden">
              <NavLink to="/login" className={navLinkClass}>
                Log in
              </NavLink>
              <NavLink to="/register" className={navLinkClass}>
                Sign up
              </NavLink>
            </nav>
          )}
        </div>

        {user ? (
          <nav
            aria-label="Primary"
            className="flex flex-wrap items-center gap-1 border-t border-ink/8 pt-2 md:border-t-0 md:pt-0"
          >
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

        <div className="hidden md:flex md:items-center md:gap-3">
          {user ? (
            <>
              <span className="max-w-[220px] truncate text-sm text-ink/75">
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
