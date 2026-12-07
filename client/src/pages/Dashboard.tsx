import { useEffect, useState } from "react";
import PageContainer from "../components/layout/PageContainer";
import { useAppSelector } from "../app/hooks";
import { getMe } from "../features/auth/authApi";
import type { PlanLimits } from "../features/auth/types";

// Placeholder: asli dashboard (sky, stats, live rooms) baad ke step mein
export default function Dashboard() {
  const user = useAppSelector((state) => state.auth.user);
  const [limits, setLimits] = useState<PlanLimits | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((data) => !cancelled && setLimits(data.limits))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">Welcome, {user?.name}</h1>
      <p className="mt-1 text-muted">Dashboard jaldi aa raha hai.</p>
      {limits && (
        <p className="mt-4 inline-block rounded-full bg-action-tint px-3 py-1 text-xs text-action-tint-text">
          {limits.plan === "free" ? "Free plan" : "Pro plan"}: {limits.aiPerDay} AI answers a day,{" "}
          {limits.activeRooms} active rooms, {limits.notes} notes
        </p>
      )}
    </PageContainer>
  );
}
