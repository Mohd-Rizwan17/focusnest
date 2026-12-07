// Server ke config/securityQuestions.ts ki list, dono jagah same rakhna
export const SECURITY_QUESTIONS = [
  { id: "first-school", text: "Mera pehla school kaunsa tha?" },
  { id: "first-pet", text: "Mere pehle pet ka naam kya tha?" },
  { id: "birth-city", text: "Main kis sheher mein paida hua?" },
  { id: "favourite-teacher", text: "Mere sabse pasandida teacher ka naam kya hai?" },
  { id: "childhood-friend", text: "Mere bachpan ke sabse achhe dost ka naam kya hai?" },
  { id: "first-phone", text: "Mere pehle phone ka brand kaunsa tha?" },
] as const;

export const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: "Kuch fields sahi nahi hain.",
  HUMAN_CHECK_FAILED: "Human check dobara karo.",
  UNAUTHORIZED: "Pehle login karo.",
  TOKEN_EXPIRED: "Session khatam ho gaya, dobara login karo.",
  INVALID_CREDENTIALS: "Wrong email or password. Try again.",
  REFRESH_INVALID: "Session khatam ho gaya, dobara login karo.",
  RECOVERY_FAILED: "Jawab ya account sahi nahi.",
  FORBIDDEN: "Ye kaam aap nahi kar sakte.",
  EMAIL_TAKEN: "Is email se account pehle se hai.",
  USERNAME_TAKEN: "Ye username le liya gaya hai.",
  CONFLICT: "Kuch gadbad hui, dobara try karo.",
  RATE_LIMITED: "Bahut zyada requests. Thodi der baad try karo.",
  NETWORK_ERROR: "Server se connect nahi ho paya. Internet check karo ya 30 second baad try karo.",
  INTERNAL_ERROR: "Kuch gadbad hui. Dobara try karo.",
};
