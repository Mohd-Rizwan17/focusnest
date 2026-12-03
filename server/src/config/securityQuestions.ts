export const SECURITY_QUESTION_IDS = [
  "first-school",
  "first-pet",
  "birth-city",
  "favourite-teacher",
  "childhood-friend",
  "first-phone",
] as const;

export type SecurityQuestionId = (typeof SECURITY_QUESTION_IDS)[number];

export const SECURITY_QUESTIONS: Record<SecurityQuestionId, string> = {
  "first-school": "My first school name?",
  "first-pet": "My first pet's name?",
  "birth-city": "In which city was I born?",
  "favourite-teacher": "My favorite teacher's name?",
  "childhood-friend": "My childhood friend's name?",
  "first-phone": "My first phone's brand?",
};
