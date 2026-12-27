import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAppDispatch } from "../app/hooks";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { SelectField, TextField } from "../components/ui/TextField";
import AuthLayout from "../components/layout/AuthLayout";
import { signup } from "../features/auth/authSlice";
import TurnstileWidget from "../features/auth/TurnstileWidget";
import { useAuthForm } from "../features/auth/useAuthForm";
import { useUsernameAvailability } from "../features/auth/useUsernameAvailability";
import { SECURITY_QUESTIONS } from "../lib/constants";
import { isValidUsername, validateSignup } from "../lib/validation";

const INITIAL_VALUES = {
  name: "",
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
  securityQuestionId: "",
  securityAnswer: "",
};

export default function Signup() {
  const dispatch = useAppDispatch();
  const form = useAuthForm(INITIAL_VALUES, validateSignup);
  const usernameCheck = useUsernameAvailability();
  const [humanToken, setHumanToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const usernameProps = form.fieldProps("username");

  const usernameHint =
    usernameCheck.status === "checking"
      ? "Checking availability..."
      : usernameCheck.status === "available"
        ? "This username is available."
        : usernameCheck.status === "unknown"
          ? "Availability check failed. Please try again."
          : undefined;

  const usernameError =
    usernameProps.error ??
    (usernameCheck.status === "taken"
      ? "This username is already taken."
      : undefined);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.validateAll()) return;
    if (!humanToken) {
      setFormError("Please complete the human verification.");
      return;
    }

    const { values } = form;
    setLoading(true);
    const result = await dispatch(
      signup({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        confirmPassword: values.confirmPassword,
        securityQuestionId: values.securityQuestionId,
        securityAnswer: values.securityAnswer.trim(),
        humanToken,
      }),
    );

    // Success par GuestRoute user ko onboarding par bhej deta hai
    if (signup.rejected.match(result)) {
      const error = result.payload;
      const fieldErrors = { ...error?.fields };
      if (error?.code === "EMAIL_TAKEN")
        fieldErrors.email = "An account with this email already exists.";
      if (error?.code === "USERNAME_TAKEN")
        fieldErrors.username = "This username is already taken.";

      if (Object.keys(fieldErrors).length > 0) {
        form.setServerErrors(fieldErrors);
      } else {
        setFormError(
          error?.message ?? "Something went wrong. Please try again.",
        );
      }

      // Token ek baar hi chalta hai, naya human check lo
      setHumanToken(null);
      setWidgetKey((current) => current + 1);
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Step 1 of 3: Account"
      headline="Study together. Stay on track."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <TextField
          {...form.fieldProps("name")}
          label="Full name"
          autoComplete="name"
        />
        <TextField
          {...usernameProps}
          error={usernameError}
          hint={usernameHint}
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          onChange={(value) => {
            usernameProps.onChange(value);
            usernameCheck.reset();
          }}
          onBlur={() => {
            usernameProps.onBlur();
            if (isValidUsername(form.values.username))
              void usernameCheck.check(form.values.username);
          }}
        />
        <TextField
          {...form.fieldProps("email")}
          label="Email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
        />
        <TextField
          {...form.fieldProps("password")}
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="minimum 8 characters required"
        />
        <TextField
          {...form.fieldProps("confirmPassword")}
          label="Confirm password"
          type="password"
          autoComplete="new-password"
        />
        <SelectField
          {...form.fieldProps("securityQuestionId")}
          label="Security question"
          placeholder="Choose a question"
          options={SECURITY_QUESTIONS}
        />
        <TextField
          {...form.fieldProps("securityAnswer")}
          label="Security answer"
          autoComplete="off"
          hint="Password recovery answer."
        />

        <TurnstileWidget key={widgetKey} onToken={setHumanToken} />

        <Button
          type="submit"
          fullWidth
          loading={loading}
          loadingText="Creating account..."
        >
          Next
        </Button>

        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-action underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
