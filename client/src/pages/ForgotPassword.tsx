import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button, { buttonClasses } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import AuthLayout from "../components/layout/AuthLayout";
import { getRecoveryQuestion, resetPassword } from "../features/auth/authApi";
import { useAuthForm } from "../features/auth/useAuthForm";
import { parseApiError } from "../lib/errors";
import { validateRecoveryIdentifier, validateReset } from "../lib/validation";

type Step = "identify" | "answer" | "done";

export default function ForgotPassword() {
  const [step, setStep] = useState<Step>("identify");
  const [identifier, setIdentifier] = useState("");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const identifyForm = useAuthForm(
    { identifier: "" },
    validateRecoveryIdentifier,
  );
  const resetForm = useAuthForm(
    { answer: "", newPassword: "", confirmPassword: "" },
    validateReset,
  );

  const handleIdentify = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!identifyForm.validateAll()) return;

    const value = identifyForm.values.identifier.trim().toLowerCase();
    setLoading(true);
    try {
      const data = await getRecoveryQuestion(value);
      setIdentifier(value);
      setQuestion(data.question);
      setStep("answer");
    } catch (err) {
      setFormError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!resetForm.validateAll()) return;

    setLoading(true);
    try {
      await resetPassword({
        identifier,
        answer: resetForm.values.answer.trim(),
        newPassword: resetForm.values.newPassword,
      });
      setStep("done");
    } catch (err) {
      const error = parseApiError(err);
      if (error.fields.newPassword) {
        resetForm.setServerErrors({ newPassword: error.fields.newPassword });
      } else {
        setFormError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (step === "done") {
    return (
      <AuthLayout title="Password changed">
        <div className="flex flex-col gap-4">
          <Alert variant="success">
            New password set. For security reasons, all previous logins have
            been invalidated.
          </Alert>
          <Link to="/login" className={buttonClasses("primary", true)}>
            Log in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (step === "answer") {
    return (
      <AuthLayout title="Security question" subtitle={question}>
        <form onSubmit={handleReset} noValidate className="flex flex-col gap-4">
          {formError && <Alert variant="error">{formError}</Alert>}

          <TextField
            {...resetForm.fieldProps("answer")}
            label="Your answer"
            autoComplete="off"
          />
          <TextField
            {...resetForm.fieldProps("newPassword")}
            label="New password"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters."
          />
          <TextField
            {...resetForm.fieldProps("confirmPassword")}
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
          />

          <Button
            type="submit"
            fullWidth
            loading={loading}
            loadingText="Resetting..."
          >
            Reset password
          </Button>
          <button
            type="button"
            onClick={() => {
              setStep("identify");
              setFormError(null);
            }}
            className="text-sm text-action underline"
          >
            try again with a different email or username
          </button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your email or username."
    >
      <form
        onSubmit={handleIdentify}
        noValidate
        className="flex flex-col gap-4"
      >
        {formError && <Alert variant="error">{formError}</Alert>}

        <TextField
          {...identifyForm.fieldProps("identifier")}
          label="Email or username"
          autoComplete="username"
          autoCapitalize="none"
        />

        <Button
          type="submit"
          fullWidth
          loading={loading}
          loadingText="Checking..."
        >
          Continue
        </Button>
        <p className="text-center text-sm text-muted">
          <Link to="/login" className="text-action underline">
            Back to login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
