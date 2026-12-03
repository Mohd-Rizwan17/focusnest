# FocusNest: Phases

Version 0.1 | 26 Nov 2026
Related docs: prd.md, architecture.md, testing.md, deployment.md

Har phase ka ek goal hai aur ek "done" ki shart. Done ki shart poori hone se pehle agla phase shuru nahi karna.

**Time ka andaza** (part-time kaam, seekhte hue) sirf ek rough guess hai. Apni speed dekh kar badlo.

---

## Overview

| Phase | Naam | Andaza |
|---|---|---|
| 0 | Setup aur foundation | 2 se 4 din |
| 1 | Auth + pehla deploy | 1 se 2 hafte |
| 2 | Rooms aur synced timer | 2 se 3 hafte |
| 3 | Chat | 3 se 5 din |
| 4 | Doubt board | 1 se 2 hafte |
| 5 | AI helper | 3 se 5 din |
| 6 | Notes aur stats | 1 se 2 hafte |
| 7 | Polish | 1 se 2 hafte |
| 8 | Testing aur QA | 1 hafta |
| 9 | Deployment aur maintenance | 3 se 5 din, phir chalta rahega |

> **Ek zaruri salah:** deploy sirf aakhir mein mat karo. Cookie, CORS aur WebSocket ki dikkatein sirf asli Vercel + Render par dikhti hain, laptop par nahi. Isliye Phase 1 ke end mein hi login wala chhota version deploy kar do. Phase 9 final hardening ke liye hai.

---

## Phase 0: Setup aur foundation

**Goal:** dono projects (client, server) chalne layak, rules fix.

**Kaam:**
- Git repo, `client/` aur `server/` folders (architecture.md ki structure)
- Client: Vite + React, Tailwind, design tokens CSS variables mein (design.md), Inter + JetBrains Mono fonts
- Server: Express, `env.js` (env check), `db.js`, error middleware, `GET /api/v1/health`
- ESLint + Prettier, `.env.example` dono mein, `.gitignore` mein `.env`
- `config/limits.js` (plan + rate limit numbers)
- MongoDB Atlas cluster, Render aur Vercel ke account
- TypeScript setup (tay ho chuka, D-15): strict mode, `tsx`, `tsup`, `tsc`

**Done ki shart:**
- `npm run dev` se dono chalte hain, client `/health` call karke "ok" dikhata hai
- `.env` git mein nahi hai, `.env.example` mein sab naam hain
- Server band-DB ya galat env par saaf error ke saath ruk jata hai

---

## Phase 1: Auth + pehla deploy

**Goal:** user signup, login, logout kar sake. Refresh ke baad bhi login rahe. Live site par chale.

**Kaam:**
- Models: User, RefreshToken
- Endpoints: signup, login (email ya username), refresh, logout, `GET/PATCH/DELETE /users/me`, `username-available`, `recovery/question` aur `recovery/reset`, `PATCH /users/me/onboarding` (api.md)
- bcrypt (cost 12), access token 15 min, refresh token 7 din httpOnly cookie, rotation (authentication-security.md)
- Auth limiter (10 / 15 min), global limiter, `trust proxy`
- Client: Login, Signup pages (label, validation, error states), authSlice, Axios interceptor (401 par refresh), `ProtectedRoute`, `AppRoutes` ka structure, NotFound
- Register form (full name, username, email, password + confirm, security question) aur Turnstile bot check
- Onboarding 3 steps: role cards, details + DOB, Terms popup (scroll karke checkbox). 18 se kam par account delete, School card disabled
- `ONBOARDING_REQUIRED` guard aur client ka `/onboarding` redirect
- **Pehla deploy:** Vercel (vercel.json SPA rewrite) + Render + Atlas, cookie `sameSite none` + `secure` (deployment.md)

**Done ki shart:**
- Signup, login, logout, refresh-token rotation kaam karta hai
- Page refresh par user login rehta hai (silent refresh)
- Galat password par "Wrong email or password" (dono ke liye ek hi message)
- 11vi login attempt par 429
- **Live URL par** login chalta hai, **iPhone Safari par bhi** (cookie test)
- Onboarding beech mein chhodo aur wapas aao: wahin se. 18 se kam DOB par account hat jata hai
- Security answer se password reset chalta hai, galat answer par ek hi error

---

## Phase 2: Rooms aur synced timer

**Goal:** room banao, code se join karo, shared timer sabke liye ek jaisa chale.

**Kaam:**
- Models: Room (timer ke saath), Session (checkpoint logic yahin se shuru)
- Endpoints: create, list mine, list public, join by code, get, patch, leave, remove member, close
- Plan limits: max 3 active rooms (create aur join), max members
- Join policy (`open` / `approval`), JoinRequest model, request accept / decline / cancel, 10 min expiry
- Remove par ban list + code change, `code/regenerate`, banned user ke liye request flow
- Min break rule (`focusMin >= 60` to `breakMin >= 5`)
- Presence check (60 min+ phase): popup, miss ladder, cooldown (timer chalne ke baad banao)
- Socket.io setup, handshake auth, `join-room`, presence, `time-sync`
- Timer: start, pause, resume, reset (sirf owner), phase end, break auto-start, boot par timers dobara lagana, lazy resolve
- Client: Rooms page, Create-room modal, JoinByCode page, Room page (People, Timer, header with Invite aur Leave), `TimerRing`, `useServerTime`, `useSocket`, owner ko hi controls dikhna
- Basic Dashboard (live rooms list, greeting)
- Presence: online/break dots, subject set karna

**Done ki shart:**
- 2 alag browsers (ya ek normal + ek incognito) mein same room: timer dono mein 1 second ke andar
- Page refresh par aur beech mein late join par sahi countdown
- Member owner ke buttons nahi dekhta, aur manually event bhejne par bhi server `NOT_ROOM_OWNER` deta hai
- Server restart ke baad chalta hua timer sahi time dikhata hai
- 4th room banane par `PLAN_LIMIT_REACHED`
- `approval` room mein request owner ko turant dikhti hai, accept par room khulta hai
- Hataya hua user purane code se join nahi kar sakta, naya code sabko dikhta hai
- 60 min ke timer mein presence check aata hai, miss ladder sahi chalti hai, poora room kabhi band nahi hota
- Focus ke dauran Session mein `focusMs` badhta hai (DB mein dekho)

---

## Phase 3: Chat

**Goal:** room mein live chat, timer se alag.

**Kaam:**
- Model: Message (TTL index)
- `chat-message` socket event, Zod validation, 1 sec gap + spam slow mode (4 sec), rolling 100 message cap, `GET /rooms/:id/messages` (history)
- Client: ChatPanel, apne aur dusron ke messages alag side, auto-scroll, empty state, "Rate limited" toast

**Done ki shart:**
- Message sabko turant dikhta hai, refresh par purane 50 aate hain
- 1 second ke andar doosra message reject (`CHAT_TOO_FAST`), same text 3 baar bhejne par slow mode
- 101st message par sabse purana delete, chat mein 100 hi bachte hain
- 500 chars se bada message reject, non-member message nahi bhej sakta
- Timer pause ho to bhi chat chalti hai

---

## Phase 4: Doubt board

**Goal:** doubts post karo, jawab do, solved mark karo, offline dost baad mein dekh sake.

**Kaam:**
- Model: Doubt
- Endpoints: list (room aur sab), create, get, reply, status change, delete
- `doubt-created` / `doubt-updated` socket emit
- Client: Doubts page (All / Open / Solved filters, subject chips), DoubtCard, AskDoubtForm (title, subject, code ya link), reply form, link validation (sirf http/https), room ke chat header par Open doubts ka count

**Done ki shart:**
- Doubt turant dusre members ko dikhta hai
- Offline member wapas aakar pending doubts dekh sakta hai
- Sirf author ya room owner Solved mark kar sakta hai
- `javascript:` wala link reject hota hai
- Code snippet text ki tarah dikhta hai, HTML ki tarah nahi (XSS test)

---

## Phase 5: AI helper

**Goal:** doubt par AI ka pehla jawab, label aur limit ke saath.

**Kaam:**
- Pehle AI provider tay karo (Open decision). API key sirf `.env` mein
- Model: AiUsage. `ai.service.js` (`askAi`), system prompt, timeout, atomic daily limit
- Endpoints: `POST /doubts/:id/ai`, `PUT /doubts/:id/ai/vote`, doubt create par `useAi`
- AI burst limiter, `AI_ENABLED` kill switch
- Client: "AI answer, not verified" card, Looks right / Wrong, "N of 5 AI answers left today", limit khatam par friendly message

**Done ki shart:**
- AI jawab hamesha label ke saath aata hai
- 6th request par `AI_LIMIT_REACHED`, doubt phir bhi post hota hai
- Provider fail ho (galat key ya network band) to count wapas, `AI_UNAVAILABLE`, app crash nahi hota
- `AI_ENABLED=false` par AI band
- API key network tab, client bundle ya logs mein kahin nahi dikhti

---

## Phase 6: Notes aur stats

**Goal:** notes/links save ho, stats sahi dikhein.

**Kaam:**
- Model: Note (text index). Endpoints: CRUD, search, plan limit (50 free)
- "Save as note" (solved doubt se)
- Study library (links, `roomId` se room ke saath share)
- Stats: overview, heatmap, subjects, leaderboard endpoints, streak update logic
- Dashboard ke stat cards, weekly bars
- Client: Notes page, Stats page (heatmap 14 weeks, By subject bars, leaderboard, Week/Month/Year toggle), Profile page (daily goal, details, plan info)

**Done ki shart:**
- 51st note par `PLAN_LIMIT_REACHED`
- Focus session ke baad stats mein time dikhta hai, streak sahi badhti hai
- Din badalne par (IST) naya day ka record
- `showInLeaderboard` off karne par naam leaderboard se hat jata hai
- Doosre user ka private note API se nahi khulta

---

## Phase 7: Polish

**Goal:** app asli product jaisa lage.

**Kaam:**
- Landing page, Greeting sky (time-of-day + reduced motion), mobile 3-dot glass menu
- Loading skeletons, empty states, toasts, form validation har jagah
- Dark mode ke tokens (toggle v1.1)
- Accessibility pass: contrast 4.5:1, 44px touch targets, labels, keyboard, focus rings
- Terms aur Privacy pages
- **Forgot / reset password** (agar email provider tay hua), email service setup
- "Server jag raha hai" waiting state (pehle chhota animation + message, phir Dino-jaisa mini game, sirf 3 sec se zyada wait par)

**Done ki shart:**
- Mobile par poora flow bina bottom nav ke chalta hai, 3-dot menu se sab pages
- `prefers-reduced-motion` on karne par sky ruka hua dikhta hai
- Lighthouse accessibility 90+ aur axe mein critical issue nahi
- Har page par loading, empty aur error state hai

---

## Phase 8: Testing aur QA

**Goal:** critical cheezein tutne par pakadi jayein.

**Kaam:** testing.md ke hisaab se. Auth, timer (pure function), permissions, limits, socket flows ke automated tests. Manual QA checklist poori.

**Done ki shart:**
- testing.md ke "Must have" tests pass
- Manual QA checklist poori, ek bhi blocker bug nahi
- Do-device timer test, iPhone Safari test, Render sleep test ho chuke

---

## Phase 9: Deployment aur maintenance

**Goal:** real users ke liye stable live deploy.

**Kaam:** deployment.md. Env variables, CORS, cookies, domain (agar hai), health check, uptime monitor, backup ka plan, error monitoring (optional), `npm audit`, rate limit numbers final.

**Done ki shart:**
- deployment.md ka post-deploy checklist poora
- Do-teen dost ke saath live par ek poori study session chala
- Backup plan likha hua aur ek baar restore test kiya hua
- Secrets rotate-able aur kahin leak nahi

**Maintenance (chalta rahega):** har hafte `npm audit`, har mahine dependency update, Atlas storage aur AI cost dekhna, bugs ki list, `memory.md` update.

---

## Scope control

- v1.1 aur v2 ki cheezein (prd.md) in phases mein nahi aani chahiye. Mann kare to unhein ek alag "Ideas" list mein daalo.
- Koi phase 30% se zyada late ho to rukkar scope kaato, deadline mat badhao.
