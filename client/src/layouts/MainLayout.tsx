import { Link, Outlet, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import Button, { buttonClasses } from "../components/ui/Button";
import { logout } from "../features/auth/authSlice";

// In pages ka apna split layout hai (AuthLayout), isliye yahan header nahi dikhta
const AUTH_PATHS = ["/login", "/signup", "/forgot-password"];

export default function MainLayout() {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const { status, user } = useAppSelector((state) => state.auth);
  const showHeader = !AUTH_PATHS.includes(pathname);

  return (
    <div className="flex min-h-screen flex-col">
      {showHeader && (
        <header className="border-b border-line bg-card">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Link to="/" className="text-lg font-semibold">
              FocusNest
            </Link>

            {status === "authenticated" && user ? (
              <nav aria-label="Account" className="flex items-center gap-3">
                <Link to="/dashboard" className={buttonClasses("ghost")}>
                  Dashboard
                </Link>
                <Button variant="secondary" onClick={() => dispatch(logout())}>
                  Log out
                </Button>
              </nav>
            ) : status === "unauthenticated" ? (
              <nav aria-label="Account" className="flex items-center gap-3">
                <Link to="/login" className={buttonClasses("secondary")}>
                  Log in
                </Link>
                <Link to="/signup" className={buttonClasses("primary")}>
                  Sign up free
                </Link>
              </nav>
            ) : null}
          </div>
        </header>
      )}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
