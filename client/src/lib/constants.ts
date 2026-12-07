// Server ke config/securityQuestions.ts ki list, dono jagah same rakhna
export const SECURITY_QUESTIONS = [
  { id: "first-school", text: "What was the name of your first school?" },
  { id: "first-pet", text: "What was the name of your first pet?" },
  { id: "birth-city", text: "In which city were you born?" },
  { id: "favourite-teacher", text: "What is the name of your favourite teacher?" },
  { id: "childhood-friend", text: "What is the name of your childhood friend?" },
  { id: "first-phone", text: "What was the brand of your first phone?" },
] as const;

export const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: "Some fields are invalid.",
  HUMAN_CHECK_FAILED: "Please complete the human verification.",
  UNAUTHORIZED: "Please log in first.",
  TOKEN_EXPIRED: "Your session has expired. Please log in again.",
  INVALID_CREDENTIALS: "Invalid email or password. Please try again.",
  REFRESH_INVALID: "Your session has expired. Please log in again.",
  RECOVERY_FAILED: "The answer or account is incorrect.",
  FORBIDDEN: "You are not allowed to perform this action.",
  EMAIL_TAKEN: "An account with this email already exists.",
  USERNAME_TAKEN: "This username is already taken.",
  CONFLICT: "There is a conflict with your request.",
  RATE_LIMITED: "You have made too many requests. Please try again later.",
  NETWORK_ERROR: "Unable to connect to the server. Please check your internet connection and try again.",
  INTERNAL_ERROR: "An unexpected error occurred. Please try again later.",
};
