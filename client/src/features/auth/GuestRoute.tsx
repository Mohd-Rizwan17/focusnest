import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import FullPageLoader from "../../components/ui/FullPageLoader";
import { getHomePath } from "./routing";

// Login, signup jaise pages: logged-in user ko yahan se aage bhej deta hai
export default function GuestRoute() {
  const { status, user } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (status === "idle" || status === "loading") return <FullPageLoader />;

  if (status === "authenticated" && user) {
    const from = (location.state as { from?: string } | null)?.from;
    const target = from && user.onboarding.step === "done" ? from : getHomePath(user);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
