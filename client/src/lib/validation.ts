import { SECURITY_QUESTIONS } from "./constants";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72;

export const isValidUsername = (value: string) => USERNAME_PATTERN.test(value.trim().toLowerCase());

function passwordError(value: string): string | undefined {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password kam se kam ${PASSWORD_MIN_LENGTH} characters ka ho`;
  }
  if (new TextEncoder().encode(value).length > PASSWORD_MAX_BYTES) {
    return `Password ${PASSWORD_MAX_BYTES} bytes se zyada nahi ho sakta`;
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
    name: name.length < 2 || name.length > 50 ? "Naam 2 se 50 characters ka ho" : undefined,
    username: isValidUsername(values.username)
      ? undefined
      : "Username 3 se 20 characters ka ho (a-z, 0-9, _)",
    email: EMAIL_PATTERN.test(values.email.trim()) ? undefined : "Valid email daalo",
    password: passwordError(values.password),
    confirmPassword:
      values.confirmPassword === values.password ? undefined : "Passwords match nahi karte",
    securityQuestionId: SECURITY_QUESTIONS.some((q) => q.id === values.securityQuestionId)
      ? undefined
      : "Security question chuno",
    securityAnswer:
      answer.length < 2 || answer.length > 60 ? "Jawab 2 se 60 characters ka ho" : undefined,
  });
}

export interface LoginValues {
  identifier: string;
  password: string;
  [key: string]: string;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues & string> {
  return compact({
    identifier: values.identifier.trim() ? undefined : "Email ya username daalo",
    password: values.password ? undefined : "Password daalo",
  });
}

export interface RecoveryIdentifierValues {
  identifier: string;
  [key: string]: string;
}

export function validateRecoveryIdentifier(
  values: RecoveryIdentifierValues,
): FieldErrors<"identifier"> {
  return compact({ identifier: values.identifier.trim() ? undefined : "Email ya username daalo" });
}

export interface ResetValues {
  answer: string;
  newPassword: string;
  confirmPassword: string;
  [key: string]: string;
}

export function validateReset(values: ResetValues): FieldErrors<keyof ResetValues & string> {
  return compact({
    answer: values.answer.trim() ? undefined : "Apna jawab daalo",
    newPassword: passwordError(values.newPassword),
    confirmPassword:
      values.confirmPassword === values.newPassword ? undefined : "Passwords match nahi karte",
  });
}
