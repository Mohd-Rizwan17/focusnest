import { calculateAge } from "./age";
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
    return `Password must not exceed ${PASSWORD_MAX_BYTES} bytes`;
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
    name: name.length < 2 || name.length > 50 ? "Name must be between 2 and 50 characters" : undefined,
    username: isValidUsername(values.username)
      ? undefined
      : "Username must be between 3 and 20 characters (a-z, 0-9, _)",
    email: EMAIL_PATTERN.test(values.email.trim()) ? undefined : "Please enter a valid email",
    password: passwordError(values.password),
    confirmPassword:
      values.confirmPassword === values.password ? undefined : "Passwords do not match",
    securityQuestionId: SECURITY_QUESTIONS.some((q) => q.id === values.securityQuestionId)
      ? undefined
      : "Please select a security question",
    securityAnswer:
      answer.length < 2 || answer.length > 60 ? "Answer only 2 to 60 characters" : undefined,
  });
}

export interface LoginValues {
  identifier: string;
  password: string;
  [key: string]: string;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues & string> {
  return compact({
    identifier: values.identifier.trim() ? undefined : "Enter your email or username",
    password: values.password ? undefined : "Enter your password",
  });
}

export interface RecoveryIdentifierValues {
  identifier: string;
  [key: string]: string;
}

export function validateRecoveryIdentifier(
  values: RecoveryIdentifierValues,
): FieldErrors<"identifier"> {
  return compact({ identifier: values.identifier.trim() ? undefined : "Enter your email or username" });
}

export interface ResetValues {
  answer: string;
  newPassword: string;
  confirmPassword: string;
  [key: string]: string;
}

export function validateReset(values: ResetValues): FieldErrors<keyof ResetValues & string> {
  return compact({
    answer: values.answer.trim() ? undefined : "Enter your answer",
    newPassword: passwordError(values.newPassword),
    confirmPassword:
      values.confirmPassword === values.newPassword ? undefined : "Passwords do not match",
  });
}

export interface DetailsValues {
  institutionName: string;
  course: string;
  year: string;
  dateOfBirth: string;
  [key: string]: string;
}

const MAX_AGE = 100;

function dateOfBirthError(value: string): string | undefined {
  const invalid = "Please enter a valid date";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return invalid;

  const date = new Date(`${value}T00:00:00.000Z`);
  const isRealDate = !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  if (!isRealDate || date > new Date() || calculateAge(value) > MAX_AGE) return invalid;
  return undefined;
}

export function validateDetails(
  values: DetailsValues,
  role: "college" | "institute",
): FieldErrors<keyof DetailsValues & string> {
  const institution = values.institutionName.trim();
  const course = values.course.trim();
  const label = role === "college" ? "College" : "Institute";

  return compact({
    institutionName:
      institution.length < 2 || institution.length > 100
        ? `${label} name must be between 2 and 100 characters`
        : undefined,
    course: course.length < 2 || course.length > 60 ? "Course must be between 2 and 60 characters" : undefined,
    year: role === "college" && !values.year ? "Please enter the year" : undefined,
    dateOfBirth: dateOfBirthError(values.dateOfBirth),
  });
}
