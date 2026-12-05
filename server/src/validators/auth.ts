import { z } from "zod";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from "../config/auth";
import { SECURITY_QUESTION_IDS } from "../config/securityQuestions";

export const passwordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `Password kam se kam ${PASSWORD_MIN_LENGTH} characters ka ho`,
  )
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= PASSWORD_MAX_BYTES,
    `Password ${PASSWORD_MAX_BYTES} bytes se zyada nahi ho sakta`,
  );

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,20}$/,
    "Username 3 se 20 characters ka ho (a-z, 0-9, _)",
  );

export const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters long")
      .max(50),
    username: usernameSchema,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Valid email required")
      .max(254),
    password: passwordSchema,
    confirmPassword: z.string(),
    securityQuestionId: z.enum(SECURITY_QUESTION_IDS),
    securityAnswer: z
      .string()
      .trim()
      .min(2, "Security answer must be at least 2 characters long")
      .max(60),
    humanToken: z.string().min(1).max(2048),
  })
  .strict()
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const loginSchema = z
  .object({
    identifier: z.string().trim().toLowerCase().min(1).max(254),
    password: z.string().min(1).max(200),
  })
  .strict();

export const recoveryQuestionSchema = z
  .object({ identifier: z.string().trim().toLowerCase().min(1).max(254) })
  .strict();

export const recoveryResetSchema = z
  .object({
    identifier: z.string().trim().toLowerCase().min(1).max(254),
    answer: z.string().trim().min(1).max(60),
    newPassword: passwordSchema,
  })
  .strict();

export const usernameQuerySchema = z.object({ u: usernameSchema });

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RecoveryQuestionInput = z.infer<typeof recoveryQuestionSchema>;
export type RecoveryResetInput = z.infer<typeof recoveryResetSchema>;
