import PageContainer from "../components/layout/PageContainer";
import { useAppSelector } from "../app/hooks";

// Placeholder: role, details aur terms ke steps agle step mein banenge
export default function Onboarding() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">Account ban gaya, {user?.name}</h1>
      <p className="mt-1 text-muted">
        Agla step: onboarding ({user?.onboarding.step}). Ye page jaldi aa raha hai.
      </p>
    </PageContainer>
  );
}
