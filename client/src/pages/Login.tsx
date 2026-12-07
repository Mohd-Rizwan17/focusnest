import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAppDispatch } from "../app/hooks";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import AuthLayout from "../components/layout/AuthLayout";
import { login } from "../features/auth/authSlice";
import { useAuthForm } from "../features/auth/useAuthForm";
import { validateLogin } from "../lib/validation";

export default function Login() {
  const dispatch = useAppDispatch();
  const form = useAuthForm({ identifier: "", password: "" }, validateLogin);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.validateAll()) return;

    setLoading(true);
    const result = await dispatch(
      login({ identifier: form.values.identifier.trim(), password: form.values.password }),
    );

    // Success par GuestRoute khud sahi page par bhej deta hai
    if (login.rejected.match(result)) {
      const error = result.payload;
      if (error?.code === "INVALID_CREDENTIALS") {
        form.setServerErrors({ password: error.message });
      } else {
        setFormError(error?.message ?? "Something went wrong. Please try again.");
      }
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to join your rooms.">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <TextField
          {...form.fieldProps("identifier")}
          label="Email or username"
          autoComplete="username"
          autoCapitalize="none"
        />
        <TextField
          {...form.fieldProps("password")}
          label="Password"
          type="password"
          autoComplete="current-password"
        />

        <div className="text-right text-sm">
          <Link to="/forgot-password" className="text-action underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth loading={loading} loadingText="Logging in...">
          Log in
        </Button>

        <p className="text-center text-sm text-muted">
          New here?{" "}
          <Link to="/signup" className="text-action underline">
            Create account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
