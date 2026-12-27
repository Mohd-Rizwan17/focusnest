import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import { calculateAge } from "../utils/age";
import { toPublicUser } from "../utils/publicUser";
import type { OnboardingInput } from "../validators/onboarding";
import { deleteUserData } from "./user.service";

const STEP_ORDER = ["role", "details", "terms", "done"] as const;
type Step = (typeof STEP_ORDER)[number];

const MIN_AGE = 18;
const indexOf = (step: Step) => STEP_ORDER.indexOf(step);
const furthest = (a: Step, b: Step): Step => (indexOf(a) >= indexOf(b) ? a : b);

export async function submitOnboardingStep(
  userId: string,
  input: OnboardingInput,
) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "Login required");

  const current: Step = user.onboarding?.step ?? "role";
  if (current === "done")
    throw new ApiError(409, "CONFLICT", "Onboarding already complete");
  if (indexOf(input.step) > indexOf(current)) {
    throw new ApiError(409, "CONFLICT", "Complete the previous step first");
  }

  if (input.step === "role") {
    if (input.role === "school") {
      throw new ApiError(
        403,
        "SCHOOL_NOT_SUPPORTED_YET",
        "School students are not supported yet",
      );
    }
    user.set({
      "profile.role": input.role,
      "onboarding.step": furthest(current, "details"),
    });
  }

  if (input.step === "details") {
    const role = user.profile?.role;
    if (!role)
      throw new ApiError(409, "CONFLICT", "Complete the previous step first");

    if (role === "college" && !input.year) {
      throw new ApiError(400, "VALIDATION_ERROR", "Invalid request data", [
        { field: "year", message: "Enter your year (for example, 2)" },
      ]);
    }

    if (calculateAge(input.dateOfBirth) < MIN_AGE) {
      await deleteUserData(userId);
      throw new ApiError(
        403,
        "UNDERAGE",
        "FocusNest is currently for ages 18 and above",
      );
    }

    user.set({
      "profile.institutionName": input.institutionName,
      "profile.course": input.course,
      "profile.year": input.year,
      "profile.purposes": input.purposes,
      dateOfBirth: input.dateOfBirth,
      "onboarding.step": furthest(current, "terms"),
    });
  }

  if (input.step === "terms") {
    if (current !== "terms")
      throw new ApiError(409, "CONFLICT", "Complete the previous step first");

    const now = new Date();
    user.set({
      termsAcceptedAt: now,
      termsVersion: input.termsVersion,
      "onboarding.step": "done",
      "onboarding.completedAt": now,
    });
  }

  await user.save();
  return toPublicUser(user);
}
