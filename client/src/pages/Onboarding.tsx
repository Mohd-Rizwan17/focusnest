import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import PageContainer from "../components/layout/PageContainer";
import Button from "../components/ui/Button";
import { sessionExpired } from "../features/auth/authSlice";
import DetailsStep from "../features/onboarding/DetailsStep";
import RoleStep from "../features/onboarding/RoleStep";
import { useNavigate } from "react-router-dom";

export default function Onboarding() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [screen, setScreen] = useState<"role" | "details">(
    user?.onboarding.step === "role" ? "role" : "details",
  );
  const [underage, setUnderage] = useState(false);

  if (!user) return null;

  if (underage) {
    return (
      <PageContainer>
        <div className="mx-auto flex max-w-xl flex-col gap-4">
          <h1 className="text-2xl font-semibold">FocusNest only for adults</h1>
          <p className="text-muted">
            Your account and data have been removed. When we are ready for young students, you can come back.
          </p>
          <div>
            <Button
              onClick={() => {
                dispatch(sessionExpired());
                navigate("/");
              }}
            >
              Go to Home
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const role =
    user.profile.role === "college" || user.profile.role === "institute" ? user.profile.role : null;

  return (
    <PageContainer>
      <div className="mx-auto max-w-3xl">
        {screen === "role" || !role ? (
          <RoleStep initialRole={role} onDone={() => setScreen("details")} />
        ) : (
          <DetailsStep
            user={user}
            role={role}
            onBack={() => setScreen("role")}
            onUnderage={() => setUnderage(true)}
          />
        )}
      </div>
    </PageContainer>
  );
}
