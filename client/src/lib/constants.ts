// Server ke config/securityQuestions.ts ki list, dono jagah same rakhna
export const SECURITY_QUESTIONS = [
  { id: "first-school", text: "What was the name of your first school?" },
  { id: "first-pet", text: "What was the name of your first pet?" },
  { id: "birth-city", text: "In which city were you born?" },
  {
    id: "favourite-teacher",
    text: "What is the name of your favourite teacher?",
  },
  {
    id: "childhood-friend",
    text: "What is the name of your childhood friend?",
  },
  { id: "first-phone", text: "What was the brand of your first phone?" },
] as const;

// Server ke config/terms.ts ka version, dono jagah same rakhna
export const TERMS_VERSION = "2026-11";

export const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: "Please check the form and try again.",
  HUMAN_CHECK_FAILED: "Please complete the human verification",
  UNAUTHORIZED: "Please Login First",
  TOKEN_EXPIRED: "Session has expired. Please login again.",
  INVALID_CREDENTIALS: "Wrong email or password. Try again.",
  REFRESH_INVALID: "Session has expired. Please login again.",
  RECOVERY_FAILED: "Recovery failed. Please check your answer and try again.",
  FORBIDDEN: "You don't have permission to do this.",
  EMAIL_TAKEN:
    "This email is already registered. Please use a different email.",
  USERNAME_TAKEN:
    "This username is already taken. Please choose a different username.",
  CONFLICT: "Something went wrong. Please try again.",
  UNDERAGE: "FocusNest is only for adults.",
  SCHOOL_NOT_SUPPORTED_YET:
    "Coming Soon: For School Students. FocusNest is currently only available for college and institute students.",
  ONBOARDING_REQUIRED: "Please complete the onboarding process.",
  RATE_LIMITED: "You have reached the request limit. Please try again later.",
  PLAN_LIMIT_REACHED: "You have reached your active rooms limit.",
  ROOM_NOT_FOUND: "Room not found. Check the code and try again.",
  ROOM_FULL: "This room is full.",
  JOIN_REQUEST_PENDING:
    "You already asked to join this room. Wait for the owner to reply.",
  JOIN_REQUEST_NOT_FOUND: "This request has expired or was already handled.",
  NOT_ROOM_OWNER: "Only the room owner can do this.",
  NOT_ROOM_MEMBER: "You are not a member of this room.",
  TIMER_BUSY: "Reset the timer before changing its duration.",
  COOLDOWN_ACTIVE:
    "You cannot create or join rooms right now. Please try again later.",
  NETWORK_ERROR: "Network error. Please check your connection and try again.",
  INTERNAL_ERROR: "Something went wrong. Please try again.",
};
