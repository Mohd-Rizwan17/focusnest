import { useState, type FormEvent } from "react";
import { useAppDispatch } from "../../app/hooks";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import ChipToggleGroup from "../../components/ui/ChipToggleGroup";
import { SelectField, TextField } from "../../components/ui/TextField";
import { calculateAge } from "../../lib/age";
import { TERMS_VERSION } from "../../lib/constants";
import { validateDetails } from "../../lib/validation";
import { submitOnboarding } from "../auth/authSlice";
import type { User } from "../auth/types";
import { useAuthForm } from "../auth/useAuthForm";
import { PURPOSE_OPTIONS, YEAR_OPTIONS } from "./options";
import TermsModal from "./TermsModal";

const MIN_AGE = 18;
const todayIso = () => new Date().toISOString().slice(0, 10);

interface DetailsStepProps {
  user: User;
  role: "college" | "institute";
  onBack: () => void;
  onUnderage: () => void;
}

export default function DetailsStep({ user, role, onBack, onUnderage }: DetailsStepProps) {
  const dispatch = useAppDispatch();
  const detailsSaved = user.onboarding.step === "terms";

  const [editing, setEditing] = useState(!detailsSaved);
  const [purposes, setPurposes] = useState<string[]>(user.profile.purposes);
  const [purposesError, setPurposesError] = useState<string | undefined>();
  const [underageWarning, setUnderageWarning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsLoading, setTermsLoading] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);

  const form = useAuthForm(
    {
      institutionName: user.profile.institutionName ?? "",
      course: user.profile.course ?? "",
      year: user.profile.year ?? "",
      dateOfBirth: "",
    },
    (values) => validateDetails(values, role),
  );

  const institutionLabel = role === "college" ? "College Name" : "Institute Name";
  const courseLabel = role === "college" ? "Course" : "Course / batch";
  const dobProps = form.fieldProps("dateOfBirth");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const formOk = form.validateAll();
    const purposesOk = purposes.length > 0;
    setPurposesError(purposesOk ? undefined : "Please select at least one purpose");
    if (!formOk || !purposesOk) return;

    const { values } = form;
    if (calculateAge(values.dateOfBirth) < MIN_AGE && !underageWarning) {
      setUnderageWarning(true);
      return;
    }

    setLoading(true);
    const result = await dispatch(
      submitOnboarding({
        step: "details",
        institutionName: values.institutionName.trim(),
        course: values.course.trim(),
        ...(role === "college" && { year: values.year }),
        dateOfBirth: values.dateOfBirth,
        purposes,
      }),
    );
    setLoading(false);

    if (submitOnboarding.rejected.match(result)) {
      const error = result.payload;
      if (error?.code === "UNDERAGE") return onUnderage();
      if (error && Object.keys(error.fields).length > 0) form.setServerErrors(error.fields);
      else setFormError(error?.message ?? "Something went wrong. Please try again.");
      return;
    }

    setEditing(false);
    setTermsOpen(true);
  };

  const handleAcceptTerms = async () => {
    setTermsError(null);
    setTermsLoading(true);
    const result = await dispatch(
      submitOnboarding({ step: "terms", acceptTerms: true, termsVersion: TERMS_VERSION }),
    );

    // Success par ProtectedRoute khud dashboard par bhej deta hai
    if (submitOnboarding.rejected.match(result)) {
      setTermsError(result.payload?.message ?? "Something went wrong. Please try again.");
      setTermsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs text-muted">Step 3 of 3</p>
        <h1 className="text-2xl font-semibold">About You</h1>
      </div>

      {!editing ? (
        <div className="flex flex-col gap-4">
          <dl className="grid gap-2 rounded-card border border-line bg-card p-4 text-sm">
            <div>
              <dt className="text-xs text-muted">{institutionLabel}</dt>
              <dd>{user.profile.institutionName}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{courseLabel}</dt>
              <dd>{user.profile.course}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit Details
            </Button>
            <Button onClick={() => setTermsOpen(true)}>Read Carefully Terms and Conditions Then Submit</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {formError && <Alert variant="error">{formError}</Alert>}

          <TextField
            {...form.fieldProps("institutionName")}
            label={institutionLabel}
            autoComplete="organization"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField {...form.fieldProps("course")} label={courseLabel} />
            {role === "college" && (
              <SelectField
                {...form.fieldProps("year")}
                label="Year"
                placeholder="Select Year"
                options={YEAR_OPTIONS}
              />
            )}
          </div>
          <TextField
            {...dobProps}
            label="Date of birth"
            type="date"
            max={todayIso()}
            onChange={(value) => {
              dobProps.onChange(value);
              setUnderageWarning(false);
            }}
          />
          <ChipToggleGroup
            legend="Why are you using FocusNest?"
            options={PURPOSE_OPTIONS}
            selected={purposes}
            onChange={(next) => {
              setPurposes(next);
              setPurposesError(undefined);
            }}
            error={purposesError}
          />

          {underageWarning && (
            <Alert variant="error">
              FocusNest is currently only available for adults 18+. If you are under 18, your account and data will be immediately deleted. Please correct the date if it is incorrect.
            </Alert>
          )}

          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="secondary" onClick={onBack} disabled={loading}>
              Back
            </Button>
            <Button
              type="submit"
              variant={underageWarning ? "danger" : "primary"}
              loading={loading}
              loadingText="Saving..."
            >
              {underageWarning ? "Delete Account" : "Read Carefully Terms and Conditions Then Submit"}
            </Button>
          </div>
        </form>
      )}

      <TermsModal
        open={termsOpen}
        loading={termsLoading}
        error={termsError}
        onClose={() => setTermsOpen(false)}
        onAccept={handleAcceptTerms}
      />
    </div>
  );
}
