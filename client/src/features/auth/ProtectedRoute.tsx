import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import FullPageLoader from "../../components/ui/FullPageLoader";

export default function ProtectedRoute() {
  const { status, user } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (status === "idle" || status === "loading") return <FullPageLoader />;

  if (status !== "authenticated" || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const onboardingDone = user.onboarding.step === "done";
  if (!onboardingDone && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }
  if (onboardingDone && location.pathname === "/onboarding") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
