import PageContainer from "../components/layout/PageContainer";
import { useAppSelector } from "../app/hooks";

// Placeholder: role, details aur terms ke steps agle step mein banenge
export default function Onboarding() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">Account created, {user?.name}</h1>
      <p className="mt-1 text-muted">
        Next step: onboarding ({user?.onboarding.step}). This page will be available soon.
      </p>
    </PageContainer>
  );
}
