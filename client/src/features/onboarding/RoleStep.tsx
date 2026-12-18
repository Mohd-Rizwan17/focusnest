import { useState } from "react";
import { useAppDispatch } from "../../app/hooks";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { submitOnboarding } from "../auth/authSlice";
import { ROLE_OPTIONS } from "./options";

type Role = "college" | "institute";

interface RoleStepProps {
  initialRole: Role | null;
  onDone: () => void;
}

export default function RoleStep({ initialRole, onDone }: RoleStepProps) {
  const dispatch = useAppDispatch();
  const [role, setRole] = useState<Role | null>(initialRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNext = async () => {
    if (!role) return;
    setError(null);
    setLoading(true);

    const result = await dispatch(submitOnboarding({ step: "role", role }));
    setLoading(false);

    if (submitOnboarding.rejected.match(result)) {
      setError(result.payload?.message ?? "Something went wrong. Please try again.");
      return;
    }
    onDone();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs text-muted">Step 2 of 3</p>
        <h1 className="text-2xl font-semibold">What are you?</h1>
        <p className="mt-1 text-muted">Select an option.</p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div role="radiogroup" aria-label="What are you?" className="grid gap-4 md:grid-cols-3">
        {ROLE_OPTIONS.map((option) => {
          const selected = role === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={option.disabled}
              onClick={() => !option.disabled && setRole(option.id as Role)}
              className={`flex flex-col items-start gap-1 rounded-card border p-5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                selected
                  ? "border-2 border-action bg-action-tint"
                  : "border-line bg-card hover:bg-ground"
              }`}
            >
              <span className="text-lg font-semibold">{option.title}</span>
              <span className="text-sm text-muted">{option.description}</span>
              {option.disabled && (
                <span className="mt-2 rounded-full bg-break-tint px-2 py-0.5 text-xs text-break-tint-text">
                  Coming soon
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button onClick={handleNext} disabled={!role} loading={loading} loadingText="Saving...">
          Next
        </Button>
      </div>
    </div>
  );
}
