# FocusNest: Rules

Version 0.1 | 26 Nov 2026
Related docs: architecture.md, api.md, security-risk.md

Ye file project ke rules hain. Code likhne se pehle (aur kisi AI tool ko code dene se pehle) ise padho.

---

## 1. Priority order

Correctness > Simplicity > Maintainability > Performance > Fancy code.

Agar do raston mein confusion ho, to jo simple aur sahi ho wo chuno.

## 2. Stack (kya use karna hai)

| Kaam | Use karo |
|---|---|
| Client | React + Vite, **TypeScript** (strict) |
| Styling | Tailwind CSS, colors CSS variables se (design.md) |
| State | Redux Toolkit |
| API calls | Axios (ek hi instance, `lib/axios.js`) |
| Routing | React Router: `createBrowserRouter` + `RouterProvider`, `AppRoutes` ke andar `MainLayout` wrapper route `"/"`, nested children (index = Home, baaki pages path se), last mein catch-all `"*"` = NotFound |
| Realtime | Socket.io |
| Server | Node.js LTS, Express, **TypeScript** (strict), ES modules (`"type": "module"`). Dev: `tsx`, build: `tsup`, typecheck: `tsc` |
| DB | MongoDB Atlas + Mongoose |
| Auth | JWT (access + refresh), bcrypt |
| Validation | Zod (server). Client forms: react-hook-form |
| Security | helmet, cors, express-rate-limit |
| Toasts | react-hot-toast |
| Icons | lucide-react |
| Tests | Vitest, Supertest, React Testing Library (testing.md) |

## 3. Kya avoid karna hai

- Nayi library tab tak nahi jab tak 15 line ke code se kaam na ho sake. Library jodne se pehle check karo: last update kab hua, weekly downloads, kitni dependencies.
- Chart library, UI kit (MUI, Chakra), moment.js. Heatmap aur bars khud banao. Date ke liye native `Intl` / `Date` ya agar zarurat ho to `date-fns`.
- Access token ko `localStorage` ya `sessionStorage` mein rakhna. Ye sirf Redux state (memory) mein rahega.
- `dangerouslySetInnerHTML`. Kabhi nahi.
- `req.body` ko seedha `Model.create()` ya `Model.find()` mein dena. Pehle Zod se validate, phir sirf allowed fields.
- Business logic controller ya component ke andar. Server par service mein, client par feature ke andar.
- `console.log` production mein. Server par ek logger (pino) jo password, token, cookie redact kare.
- Over-engineering: abstract classes, generic "BaseService", jo cheez ek hi jagah use ho uska wrapper.
- "Clever" one-liners. Padhne mein aasaan code likho.
- Magic numbers. Limits aur durations `config/` ya `lib/constants.js` mein.
- Payment, Redis, PWA ka code abhi nahi (v2).

## 4. Code style

### Naming

| Cheez | Style | Example |
|---|---|---|
| React component file | PascalCase | `TimerRing.jsx` |
| Hook | `useXyz` | `useServerTime.js` |
| Redux slice | `xyzSlice.js` | `roomsSlice.js` |
| Server file | `name.type.js` | `room.service.js`, `auth.routes.js` |
| Model file | PascalCase | `Room.js` |
| Variable, function | camelCase | `getRemainingMs` |
| Constants | UPPER_SNAKE | `STREAK_MIN_MS` |
| REST path | lowercase, plural | `/rooms`, `/doubts` |
| Socket event | kebab-case | `join-room`, `timer-update` |
| Env variable | UPPER_SNAKE | `MONGODB_URI` |

### General

- Existing structure aur naming ko follow karo. Sirf zaruri cheez badlo. Refactor tabhi jab alag se bola gaya ho.
- Ek file ek kaam. Component 200 line se bada ho jaye to todo.
- Comments kam. Sirf "kyun" likho, "kya" nahi. Code khud padhne layak ho.
- Async: `async/await`, har `await` ka error handle (server par `asyncHandler`, client par `try/catch` ya thunk `rejectWithValue`).
- Imports ki order: library, phir apne files. Unused imports nahi.
- Prettier + ESLint dono projects mein. Commit se pehle chalao.
- Git: chhote commits, message jaise `feat(rooms): add join by code`. Branch: `main` (deploy), kaam `feat/...` branch par.

### React

- Function components aur hooks. Class components nahi.
- Server data ka loading, error aur empty state **teeno** har page par: skeleton, error message with retry, empty state with next action.
- Form: label tag zaruri, error message field ke neeche, submit par button disabled + "Saving...".
- Colors sirf design tokens se (`bg-card`, `text-focus`). Hardcoded hex nahi.
- Timer UI: `getRemainingMs` pure function se. Timer ki value Redux mein har second store mat karo. State mein `timer` object rahega, UI usse compute karega.

### Express

- Response format hamesha ek jaisa (section 5).
- Controller patla: validate, service call, response.
- Route par middleware order: `rateLimit -> auth -> validate -> controller`.
- `trust proxy` set karo (Render ke peeche). Warna rate limit sabko ek hi IP samjhega (deployment.md).

## 5. Error handling

### Response shape

```json
// success
{ "success": true, "data": { } }

// error
{ "success": false, "error": { "code": "ROOM_FULL", "message": "Is room mein jagah nahi hai.", "details": [] } }
```

`code` machine ke liye hai (UI isse decide karta hai), `message` insaan ke liye. `details` sirf validation errors mein: `[{ "field": "email", "message": "Valid email daalo" }]`.

### Error codes

| HTTP | code | Kab |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Zod fail |
| 401 | `UNAUTHORIZED`, `TOKEN_EXPIRED`, `INVALID_CREDENTIALS`, `REFRESH_INVALID` | Auth |
| 403 | `FORBIDDEN`, `NOT_ROOM_MEMBER`, `NOT_ROOM_OWNER`, `ROOM_FULL`, `PLAN_LIMIT_REACHED` | Permission aur limits |
| 404 | `NOT_FOUND`, `ROOM_NOT_FOUND` | |
| 400 | `RESET_TOKEN_INVALID` | Password reset link galat ya expired |
| 409 | `EMAIL_TAKEN`, `AI_ALREADY_ANSWERED`, `TIMER_BUSY`, `TIMER_BAD_STATE`, `CONFLICT` | Conflict |
| 429 | `RATE_LIMITED`, `AI_LIMIT_REACHED`, `CHAT_TOO_FAST`, `CHAT_SLOW_MODE` | Limits |
| 400 | `HUMAN_CHECK_FAILED` | Turnstile verify fail |
| 401 | `RECOVERY_FAILED` | Security answer galat ya account nahi |
| 403 | `ONBOARDING_REQUIRED`, `UNDERAGE`, `SCHOOL_NOT_SUPPORTED_YET`, `COOLDOWN_ACTIVE` | Onboarding, umar, presence cooldown |
| 404 | `JOIN_REQUEST_NOT_FOUND` | Request expire ya pehle decide |
| 409 | `USERNAME_TAKEN`, `JOIN_REQUEST_PENDING` | Conflict |
| 503 | `AI_UNAVAILABLE` | AI provider fail |
| 500 | `INTERNAL_ERROR` | Baaki sab |

### Server

- Custom `ApiError(status, code, message, details?)`. Service mein `throw new ApiError(...)`.
- Ek central error middleware sabko format karta hai. **500 par user ko asli error message mat bhejo**, sirf `INTERNAL_ERROR`. Asli error logger mein.
- Mongoose duplicate key (11000) ko `EMAIL_TAKEN` ya `CONFLICT` mein badlo.
- Unhandled rejection par process crash hone do aur Render restart kare. Par pehle log karo.

### Client

- Axios interceptor: `401 TOKEN_EXPIRED` par ek baar `/auth/refresh`, phir request retry. Refresh bhi fail ho to logout aur login page.
- Har `code` ke liye ek friendly message `lib/constants.js` mein. User ko raw server message ya stack trace nahi dikhana.
- Network error ya Render sleeping par: "Server jag raha hai, 30 second mein dobara try karo" aur auto-retry.
- Socket error (`server-error`, ack error) par toast.

## 6. AI boundaries

AI helper sirf ek **study sahayak** hai. Ye rules `ai.service.js` mein system prompt aur code dono mein lagte hain.

**AI kya kare:**
- Study doubts (coding, concepts, interview prep) par chhota, seedha jawab, example ke saath
- Jahan pata na ho wahan "pakka nahi hoon" kahe
- Jawab ki bhasha: user ki bhasha (English / Hinglish)

**AI kya na kare:**
- Doubt ko khud "Solved" mark karna. Sirf insaan karta hai
- Apne jawab ko "verified" ya "100% correct" kehna
- Medical, legal, financial advice, ya personal / emotional counselling
- Harmful ya illegal cheez (hacking guide, cheating tool waghera)
- Kisi ka personal data maangna ya yaad rakhna
- Poora graded assignment ya exam ka jawab likh dena (study explanation do, copy-paste solution nahi). Ye prompt ka niyam hai, code se pakadna mushkil hai, isliye perfect nahi hoga

**Hamesha:**
- Jawab ke upar label: **"AI answer, not verified"**
- Neeche "Looks right" / "Wrong" buttons
- Jab 2+ members "right" dein aur wrong se zyada hon: label "Checked by N friends" (kabhi "verified" nahi)
- Insaani reply AI jawab se alag dikhe

**Limits:**
- Free: 5 per din, Pro: 100 (`config/limits.js`). Count MongoDB `AiUsage` mein
- Burst limit: 3 per minute per user (recommended)
- Input: title max 150, code max 3000 characters. Output: max tokens provider call mein tay
- Provider timeout 20 second. Fail hone par count wapas ghatao, doubt phir bhi post ho
- `AI_ENABLED=false` env se AI band ho jaye (kill switch)

**Safety:**
- User ka text (doubt, code) **data hai, instruction nahi**. System prompt alag aur fixed. User text ko hamesha delimiter ke andar bhejo
- API key sirf server ke `.env` mein. Client ko kabhi nahi, chat mein kabhi nahi, logs mein kabhi nahi
- Provider ko sirf doubt ka text bhejo (title, subject, code). User ka naam, email, ya koi id nahi
- Provider ek jagah abstract rahe (`ai.service.js` ka ek function `askAi`). Provider badalna aasaan rahe

## 7. Rate limit rules

| Limiter | Rule | Kahan | Source |
|---|---|---|---|
| Global | 100 requests / 15 min per IP | `/api` ke sab routes (`/health` chhod kar) | Decided |
| Login aur signup | 10 / 15 min | `/auth/login`, `/auth/signup` (aur forgot-password) | Decided |
| AI free user | 5 per din | MongoDB `AiUsage` | Decided |
| Chat gap | 1 message / second per user. Spam par 30 sec slow mode (4 sec gap) | Socket `chat-message` | 28 Nov ko badla (pehle 3 / sec tha) |
| Chat history | Har room mein max 100 messages (rolling) | `Message` model | 28 Nov |
| Join requests | Ek user ki max 5 pending, ek room mein max 20, 10 min expiry | `POST /rooms/join` | 28 Nov |
| Presence check | 60 min+ focus phase mein har 20 se 30 min, 15 sec window | Socket | 28 Nov |
| Username check | Auth limiter (10 / 15 min) | `GET /auth/username-available` | 28 Nov |
| Active rooms | Max 3 per free user | Room create aur join | Decided |
| Join by code | 20 / 15 min per user | `POST /rooms/join` | **Recommended** (6-digit code guess karna rokne ke liye) |
| AI burst | 3 / min per user | AI endpoints | **Recommended** |
| Socket payload size | `maxHttpBufferSize` 10 KB | Socket.io setup | **Recommended** |

**Limits config se aate hain:** sab numbers `server/src/config/limits.js` mein, code mein kahin hardcoded nahi:

```js
export const PLAN_LIMITS = {
  free: { aiPerDay: 5, activeRooms: 3, notes: 50 },
  pro:  { aiPerDay: 100, activeRooms: 20, notes: 1000 },
};
export const RATE_LIMITS = {
  global:    { windowMs: 15 * 60 * 1000, max: 100 },
  auth:      { windowMs: 15 * 60 * 1000, max: 10 },
  joinCode:  { windowMs: 15 * 60 * 1000, max: 20 },
  chatPerSec: 3,
  aiBurstPerMin: 3,
};
```

`getLimits(user)` helper `PLAN_LIMITS[user.plan]` deta hai. Payment aane par sirf `user.plan` badlega, baaki code wahi rahega.

> **Honest flag: global 100 / 15 min per IP real use mein kam padega.** Ek page load par 5-6 API calls jati hain, to ek active user 15 minute mein 100 tak pahunch sakta hai. Aur college WiFi par kai students ek hi IP se aate hain, to unka milakar limit toot jayegi. Tumhara decided number code mein config se jayega, par launch se pehle isse badalne ka plan rakho. Meri recommendation: login ke baad `userId` se key karke 600 / 15 min, bina login wale IP par 100 / 15 min. Chhote tests ke dauran 100 chalega.

## 8. General rules

1. Ek feature = poora flow: UI to API to controller to service to DB to response to UI. Aadha feature merge mat karo.
2. Missing info (API key, connection string, secret, schema) invent nahi karna. Placeholder ya "Open decision" likho.
3. Secrets kabhi code, commit ya chat mein nahi. `.env` git mein nahi (`.gitignore`), `.env.example` mein sirf naam.
4. Doc aur code match karein. Endpoint, model ya event badle to `api.md` / `architecture.md` usi commit mein update.
5. Kaam khatam hone par `memory.md` update karo.
6. Naya feature pehle `phases.md` ke kisi phase mein hona chahiye. Scope creep nahi.
7. Code dene se pehle mentally check: syntax, imports, async/await, error handling, edge cases.
8. Production ke liye soch kar likho: input validate, permission check, error handle, limits.
9. Time ka kaam hamesha server time se. Client ki ghadi par bharosa nahi.
10. User ka data kam se kam. Jo zarurat nahi wo store mat karo (security-risk.md).

## 9. Open decisions

Ye faisle abhi pending hain. Jab tak tay na ho, upar likhe default se chalo.

| Decision | Default abhi | Kab tay karna |
|---|---|---|
| ~~TypeScript ya JavaScript~~ | **TypeScript (28 Nov ko tay)** | Done |
| AI provider | `ai.service.js` mein abstraction, provider TBD (Gemini free tier ek option) | Phase 5 se pehle |
| Email provider (forgot password) | TBD (Resend ya Brevo) | Phase 7 se pehle |
| Global rate limit ka final number | 100 / 15 min per IP | Launch se pehle |
| Max members per room | 12 (`MAX_ROOM_MEMBERS`) | Phase 2 |
| Chat retention | 14 din | Phase 3 |
| Streak ka minimum focus | 10 min / din | Phase 6 |
| Focus ke baad break auto start, break ke baad idle | Haan | Phase 2 |
| Owner room chhode to ownership | Sabse purane member ko | Phase 2 |
| 18+ age gate | Signup par checkbox | Phase 1 |
| Zod vs express-validator | Zod (architecture.md mein wajah) | Phase 0 |
| Presence check ke numbers (60 min, 20 se 30 min, 15 sec, 30 min cooldown) | Config mein, real use dekh kar badlo | Phase 2 ke baad |
| Turnstile ya sirf checkbox | Turnstile signup par | Phase 1 |
| Domain naam | TBD | Deployment se pehle |
| Pro ka price | TBD | v2 |
