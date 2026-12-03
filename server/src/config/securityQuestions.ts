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
  "first-school": "Mera pehla school kaunsa tha?",
  "first-pet": "Mere pehle pet ka naam kya tha?",
  "birth-city": "Main kis sheher mein paida hua?",
  "favourite-teacher": "Mere sabse pasandida teacher ka naam kya hai?",
  "childhood-friend": "Mere bachpan ke sabse achhe dost ka naam kya hai?",
  "first-phone": "Mere pehle phone ka brand kaunsa tha?",
};
