import { SECURITY_QUESTIONS } from "./constants";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72;

export const isValidUsername = (value: string) => USERNAME_PATTERN.test(value.trim().toLowerCase());

function passwordError(value: string): string | undefined {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`;
  }
  if (new TextEncoder().encode(value).length > PASSWORD_MAX_BYTES) {
    return `Password is not more than ${PASSWORD_MAX_BYTES} bytes`;
  }
  return undefined;
}

function compact<K extends string>(errors: FieldErrors<K>): FieldErrors<K> {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message),
  ) as FieldErrors<K>;
}

export interface SignupValues {
  name: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  securityQuestionId: string;
  securityAnswer: string;
  [key: string]: string;
}

export function validateSignup(values: SignupValues): FieldErrors<keyof SignupValues & string> {
  const name = values.name.trim();
  const answer = values.securityAnswer.trim();

  return compact({
    name: name.length < 2 || name.length > 50 ? "Name must be between 2 and 50 characters long" : undefined,
    username: isValidUsername(values.username)
      ? undefined
      : "Username must be between 3 and 20 characters long (a-z, 0-9, _)",
    email: EMAIL_PATTERN.test(values.email.trim()) ? undefined : "Please enter a valid email address",
    password: passwordError(values.password),
    confirmPassword:
      values.confirmPassword === values.password ? undefined : "Passwords do not match",
    securityQuestionId: SECURITY_QUESTIONS.some((q) => q.id === values.securityQuestionId)
      ? undefined
      : "Please select a security question",
    securityAnswer:
      answer.length < 2 || answer.length > 60 ? "Security answer must be between 2 and 60 characters long" : undefined,
  });
}

export interface LoginValues {
  identifier: string;
  password: string;
  [key: string]: string;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues & string> {
  return compact({
    identifier: values.identifier.trim() ? undefined : "Please enter your email or username",
    password: values.password ? undefined : "Please enter your password",
  });
}

export interface RecoveryIdentifierValues {
  identifier: string;
  [key: string]: string;
}

export function validateRecoveryIdentifier(
  values: RecoveryIdentifierValues,
): FieldErrors<"identifier"> {
  return compact({ identifier: values.identifier.trim() ? undefined : "Please enter your email or username" });
}

export interface ResetValues {
  answer: string;
  newPassword: string;
  confirmPassword: string;
  [key: string]: string;
}

export function validateReset(values: ResetValues): FieldErrors<keyof ResetValues & string> {
  return compact({
    answer: values.answer.trim() ? undefined : "Please enter your security answer",
    newPassword: passwordError(values.newPassword),
    confirmPassword:
      values.confirmPassword === values.newPassword ? undefined : "Passwords do not match",
  });
}
