# FocusNest: Errors

Version 0.2 | 28 Nov 2026
Related docs: rule.md (error handling rules), api.md (kis endpoint par kaunsa error), debugging.md

Har error ka ek `code` hota hai. UI `code` dekh kar message dikhata hai, server ka raw message nahi. Ye doc saare codes ek jagah deta hai.

---

## 1. Response shape

```json
{ "success": false, "error": { "code": "ROOM_FULL", "message": "Is room mein jagah nahi hai.", "details": [] } }
```

- `code`: machine ke liye (UI isse decide karta hai)
- `message`: developer ke liye saaf English/Hinglish. User ko dikhane wala text client ke `constants.js` se aata hai
- `details`: sirf `VALIDATION_ERROR` mein: `[{ "field": "email", "message": "Valid email daalo" }]`
- `500` par asli error user ko nahi, sirf `INTERNAL_ERROR`. Asli error logger mein

Socket mein: ack `{ ok: false, error: { code, message } }`, ya server se `server-error` event.

## 2. Error codes

### 400 / 401: request aur login

| Code | HTTP | Kab | User ko dikhao | Developer kya kare |
|---|---|---|---|---|
| `VALIDATION_ERROR` | 400 | Zod fail | Field ke neeche `details` ka message | Schema aur form check |
| `HUMAN_CHECK_FAILED` | 400 | Turnstile token galat | "Human check dobara karo." | Site key / secret key, token expiry |
| `UNAUTHORIZED` | 401 | Token nahi / galat | Login par bhejo | Header `Authorization` |
| `TOKEN_EXPIRED` | 401 | Access token expire | Chupchap refresh karo | Interceptor |
| `INVALID_CREDENTIALS` | 401 | Login galat | "Wrong email or password. Try again." | Kabhi na batao kaun sa galat |
| `REFRESH_INVALID` | 401 | Refresh cookie nahi/expire/revoked | Login par bhejo | Cookie settings, reuse detection |
| `RECOVERY_FAILED` | 401 | Security answer galat ya account nahi | "Jawab ya account sahi nahi." | Limiter, ek hi message |

### 403: permission, limits, onboarding

| Code | HTTP | Kab | User ko dikhao |
|---|---|---|---|
| `FORBIDDEN` | 403 | Aam permission | "Ye kaam aap nahi kar sakte." |
| `NOT_ROOM_MEMBER` | 403 | Us room ka member nahi | "Aap is room mein nahi hain." |
| `NOT_ROOM_OWNER` | 403 | Owner ka kaam member ne kiya | "Sirf room owner ye kar sakta hai." |
| `ROOM_FULL` | 403 | Max members | "Is room mein jagah nahi hai." |
| `PLAN_LIMIT_REACHED` | 403 | Free plan ki limit (rooms 3, notes 50) | "Free plan ki limit poori. Pro jaldi aa raha hai." |
| `COOLDOWN_ACTIVE` | 403 | Presence check ki cooldown | "Thodi der baad try karo ({time} baaki)." |
| `ONBOARDING_REQUIRED` | 403 | Onboarding poora nahi | `/onboarding` par bhejo |
| `UNDERAGE` | 403 | DOB se 18 se kam | "FocusNest abhi 18+ ke liye hai." |
| `SCHOOL_NOT_SUPPORTED_YET` | 403 | School role v1 mein band | "School students ke liye jaldi aa raha hai." |

### 404 / 409: nahi mila, conflict

| Code | HTTP | Kab | User ko dikhao |
|---|---|---|---|
| `NOT_FOUND` | 404 | Cheez nahi mili (ya dikhani nahi) | "Ye nahi mila." |
| `ROOM_NOT_FOUND` | 404 | Galat ya band room code | "Is code ka room nahi mila." |
| `JOIN_REQUEST_NOT_FOUND` | 404 | Request expire ya decide ho chuki | "Ye request ab valid nahi hai." |
| `EMAIL_TAKEN` | 409 | Email pehle se hai | "Is email se account pehle se hai." |
| `USERNAME_TAKEN` | 409 | Username pehle se hai | "Ye username le liya gaya hai." |
| `JOIN_REQUEST_PENDING` | 409 | Is room mein request pehle se pending | "Request pehle se bheji hui hai." |
| `AI_ALREADY_ANSWERED` | 409 | Doubt par AI jawab pehle se hai | "Is doubt par AI jawab aa chuka hai." |
| `TIMER_BUSY` | 409 | Timer chalte hue settings badli | "Timer rok kar settings badlo." |
| `TIMER_BAD_STATE` | 409 | Galat state mein timer action | "Ye action abhi nahi ho sakta." |
| `CONFLICT` | 409 | Baaki conflicts (duplicate key, replies cap) | "Kuch gadbad hui, dobara try karo." |

### 429 / 5xx: limits aur server

| Code | HTTP | Kab | User ko dikhao |
|---|---|---|---|
| `RATE_LIMITED` | 429 | Global, auth, join-code, join request limit | "Bahut zyada requests. Thodi der baad try karo." (`Retry-After` header) |
| `AI_LIMIT_REACHED` | 429 | AI daily ya burst limit | "Aaj ke AI answers poore. Doubt phir bhi post hua." |
| `CHAT_TOO_FAST` | 429 | 1 sec se pehle dobara message | Kuch nahi (chupchap rok do) |
| `CHAT_SLOW_MODE` | 429 | Spam ke baad slow mode | "4 second ka gap rakho." |
| `AI_UNAVAILABLE` | 503 | AI provider fail / `AI_ENABLED=false` | "AI abhi available nahi. Doubt post ho gaya." |
| `INTERNAL_ERROR` | 500 | Baaki sab | "Kuch gadbad hui. Dobara try karo." |

### v1.1 mein aayenge

| Code | HTTP | Kab |
|---|---|---|
| `RESET_TOKEN_INVALID` | 400 | Email reset link galat ya expired |

## 3. Client ka mapping (`lib/constants.js`)

```js
export const ERROR_MESSAGES = {
  VALIDATION_ERROR: "Kuch fields sahi nahi hain.",
  INVALID_CREDENTIALS: "Wrong email or password. Try again.",
  NOT_ROOM_OWNER: "Sirf room owner ye kar sakta hai.",
  ROOM_FULL: "Is room mein jagah nahi hai.",
  PLAN_LIMIT_REACHED: "Free plan ki limit poori ho gayi.",
  AI_LIMIT_REACHED: "Aaj ke AI answers poore ho gaye.",
  RATE_LIMITED: "Bahut zyada requests. Thodi der baad try karo.",
  INTERNAL_ERROR: "Kuch gadbad hui. Dobara try karo.",
  // ... baaki codes isi tarah
};

export const getErrorMessage = (err) =>
  ERROR_MESSAGES[err?.response?.data?.error?.code] ?? ERROR_MESSAGES.INTERNAL_ERROR;
```

Naya code aaye to yahan aur `constants.js` mein dono jagah jodo.

### Client ke special cases

| Code | UI action |
|---|---|
| `TOKEN_EXPIRED` | Ek baar `/auth/refresh`, phir request retry |
| `REFRESH_INVALID` | Logout, login page |
| `ONBOARDING_REQUIRED` | `/onboarding` par redirect |
| `NOT_ROOM_MEMBER` | Room se bahar, Rooms page |
| `RATE_LIMITED` | Toast, `Retry-After` tak button disabled |
| Network error / Render sleep | "Server jag raha hai, 30 second mein dobara try karo", auto-retry |
| Internet nahi (offline) | "Internet nahi hai" (alag message) |

## 4. Server mein errors fenkna

```js
// utils/ApiError.js
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status; this.code = code; this.details = details;
  }
}

// service mein
throw new ApiError(403, "NOT_ROOM_OWNER", "Only the room owner can control the timer");
```

Central error middleware (`middleware/error.js`):
- `ApiError` ko format karke bhejta hai
- Zod error ko `VALIDATION_ERROR` + `details`
- Mongoose duplicate key (`11000`) ko `EMAIL_TAKEN` / `USERNAME_TAKEN` / `CONFLICT`
- Baaki sab `500 INTERNAL_ERROR`, asli error logger mein (password/token redact)

## 5. Naya error code jodna

1. `api.md` mein endpoint ke errors mein likho
2. Is file (`error.md`) ki table mein
3. `rule.md` ka error table
4. Client `ERROR_MESSAGES` mein friendly message
5. Test: ye code sahi jagah par aata hai
