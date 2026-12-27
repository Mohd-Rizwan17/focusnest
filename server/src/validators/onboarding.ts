import { z } from "zod";
import { TERMS_VERSION } from "../config/terms";
import { PROFILE_ROLES } from "../models/User";
import { calculateAge } from "../utils/age";

export const PURPOSES = ["exam-prep", "skills", "placement", "other"] as const;

const MAX_AGE = 100;
const INVALID_DATE = "Enter a valid date (YYYY-MM-DD)";

const dateOfBirthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, INVALID_DATE)
  .transform((value, ctx) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    const isRealDate =
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value;

    if (!isRealDate || date > new Date() || calculateAge(date) > MAX_AGE) {
      ctx.addIssue({ code: "custom", message: INVALID_DATE });
      return z.NEVER;
    }
    return date;
  });

const roleStep = z.strictObject({
  step: z.literal("role"),
  role: z.enum(PROFILE_ROLES),
});

const detailsStep = z.strictObject({
  step: z.literal("details"),
  institutionName: z
    .string()
    .trim()
    .min(2, "College or institute name must be at least 2 characters")
    .max(100),
  course: z
    .string()
    .trim()
    .min(2, "Course must be at least 2 characters")
    .max(60),
  year: z.string().trim().min(1).max(20).optional(),
  dateOfBirth: dateOfBirthSchema,
  purposes: z
    .array(z.enum(PURPOSES))
    .min(1, "Select at least one purpose")
    .max(PURPOSES.length)
    .refine(
      (values) => new Set(values).size === values.length,
      "Purposes must not repeat",
    ),
});

const termsStep = z.strictObject({
  step: z.literal("terms"),
  acceptTerms: z.literal(true, "You must accept the Terms"),
  termsVersion: z.literal(
    TERMS_VERSION,
    "The Terms have changed, please refresh the page",
  ),
});

export const onboardingSchema = z.discriminatedUnion("step", [
  roleStep,
  detailsStep,
  termsStep,
]);

export type OnboardingInput = z.infer<typeof onboardingSchema>;
