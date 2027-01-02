# FocusNest: Memory

Ye file project ka "yaad-dasht" hai. **Har session ke end mein update hoti hai.** Naya session (ya naya AI chat) shuru karte waqt pehle ye file padho, taaki sab wahin se chale jahan chhoda tha.

Last updated: 28 Nov 2026

---

## 1. Purpose

FocusNest ek virtual co-study platform hai (rooms, synced Pomodoro, chat, doubt board, AI helper, notes, stats). Ye real product hai, practice nahi. Pehle target: coding aur placement prep wale students. Baad mein freemium (Pro plan) se income.

Ye file in sawalon ka jawab deti hai: kya ho chuka, abhi kya chal raha hai, kya pending hai, agla step kya hai.

Saari docs ka index `README.md` mein hai.

## 2. Kya ho chuka hai

- [x] Idea aur scope tay hua (rooms, synced timer, chat, doubts, AI, notes, stats)
- [x] Stack decide: React + Vite, Tailwind, Redux Toolkit, Axios, React Router, Node + Express, Socket.io, MongoDB Atlas + Mongoose, JWT (access + refresh), bcrypt
- [x] Deploy plan: Vercel (frontend), Render (backend), Atlas (DB)
- [x] Design blueprint bana (12 pages: landing, login, dashboard, room, doubts, notes, stats, profile, create-room, mobile menu, greeting sky)
- [x] Rate limits aur plan limits tay hue
- [x] Timer sync ka tareeka tay hua (server `startedAt` + `duration`)
- [x] 10 project docs likhna shuru kiya (26 Nov 2026)

## 3. Abhi kya chal raha hai

**Docs likhne ka phase.** 20 docs ki list (sab `docs/` folder mein):

| # | Doc | Status |
|---|---|---|
| 1 | prd.md | Draft v0.2 |
| 2 | architecture.md | Draft v0.2 |
| 3 | rule.md | Draft v0.2 |
| 4 | phases.md | Draft v0.2 |
| 5 | design.md | Draft v0.2 |
| 6 | memory.md (ye file) | Draft v0.2 |
| 7 | api.md | Draft v0.2 |
| 8 | authentication-security.md | Draft v0.2 |
| 9 | security-risk.md | Draft v0.2 |
| 10 | database.md | Draft v0.2 |
| 11 | env-example.md | Draft v0.2 |
| 12 | folder-file-structure.md | Draft v0.2 |
| 13 | feature-development.md | Draft v0.2 |
| 14 | debugging.md | Draft v0.2 |
| 15 | error.md | Draft v0.2 |
| 16 | testing.md | Draft v0.2 |
| 17 | deployment.md | Draft v0.2 |
| 18 | future-planning-decisions.md | Draft v0.2 |
| 19 | project-implement.md | Draft v0.2 |
| 20 | README.md | Draft v0.2 |

**Code:** Phase 0 ban gaya (`focusnest/`: `server/` aur `client/`, dono TypeScript). Typecheck, lint, tests aur build pass. Agla: Phase 1 (auth + onboarding).

## 4. Decisions (tay ho chuke)

| Cheez | Faisla |
|---|---|
| Language | **TypeScript (strict)**, client aur server dono (28 Nov) |
| Routing | `createBrowserRouter` + `RouterProvider`, `AppRoutes` mein `MainLayout` wrapper `"/"`, nested children, catch-all `"*"` |
| Timer | Server `startedAt` + `durationMs`. `remaining = duration - (serverNow - startedAt)`. Sirf owner control karta hai |
| Chat | Timer se alag |
| Refresh cookie | `sameSite: "none"`, `secure: true`, CORS `credentials: true` |
| Rate limits | Global 100 / 15 min per IP, login/signup 10 / 15 min, chat 3 msg/sec, AI 5 per din (MongoDB), max 3 active rooms |
| Plan limits | `config/limits.js`: free `{ aiPerDay 5, activeRooms 3, notes 50 }`, pro `{ 100, 20, 1000 }`. `User.plan = "free"`. Payment abhi nahi |
| AI | Label "AI answer, not verified", daily limit, key sirf `.env` |
| Dark mode | Tokens v1 se, toggle v1.1 |
| Mobile | Bottom nav nahi, top-right 3-dot glass menu |

### 28 Nov ke faisle: Rizwan ka idea vs docs ka version

Docs mein jahan maine apna alag suggestion diya, wahi likha hai. Original chahiye to bolo, badal denge.

| Topic | Rizwan ka idea | Docs mein kya likha | Kyun |
|---|---|---|---|
| Join | Har room mein admin approval | Room par on/off (`joinPolicy`), 10 min expiry | Owner offline ho to koi aa nahi sakta |
| Khud leave kiya | Block + code change | Koi block nahi, code nahi badalta | Galti se leave dabne wale ko saza nahi |
| Owner ne remove kiya | Dobara join nahi, code change, request se aa sakta | Waisa hi: ban list + naya code + sirf request | Same idea |
| Presence popup miss | Room band + public tag + 2 se 4 ghante penalty | 1st miss inactive, 2nd miss room se hatna (ban nahi), din ki 3rd miss par 30 min cooldown. Tag sirf owner ko | Ek insaan ki galti se baaki members ka room band nahi hona chahiye |
| Min break | 1 ghante ke timer par 5 min | Focus 60+ to break 5+ | Same idea |
| Chat gap | 3 se 4 sec | 1 sec gap, spam par 4 sec slow mode | Normal baat dheemi lagti hai |
| Chat cap | 100 messages, rolling | Waisa hi | Same idea |
| Register | Email, password, confirm, show/hide, security question, name, username | Waisa hi. Answer hash hota hai. Turnstile signup par | Sirf checkbox bot nahi rokta |
| Onboarding | Role cards, details, DOB, purpose, human check, Terms popup (scroll) | Waisa hi. Step server par save hota hai, onboarding tak dashboard band | Terms accept karna zaruri hai |
| Minors | School/college/institute, DOB | v1 mein 18+ only, School card disabled, 18 se kam ka account delete | Parental consent bada kaam, v1.1 |
| Password recovery | (pucha nahi) | Security question se (email provider nahi chahiye), email reset v1.1 | Email provider pending |
| Render wait | Dino jaisa game | Pehle chhota animation, game Phase 7 mein, sirf 3 sec se zyada wait par | Game bahana hai, asli hal paid Render |
| AI usage | Din mein 2 se 3 baar | Abhi 5 (config mein), usage dekh kar kam karo | Free se cheez wapas lena mushkil |

**Docs likhte waqt maine jo defaults chune (tum badal sakte ho):**

- Teen support models jode: Message (chat history, TTL), AiUsage (daily AI count), RefreshToken (rotation)
- Validation ke liye Zod (REST aur socket dono)
- Focus ke baad break auto start, break ke baad timer idle
- Owner room chhode to ownership sabse purane member ko
- Streak ke liye din ka kam se kam 10 minute focus
- Chat ka retention 14 din, max room members 12
- Join-by-code par alag limiter (20 / 15 min), AI burst limiter (3 / min)
- "My tasks" v1.1 mein
- Login ke baad rate limit user se key ho (recommended, abhi decided nahi)

## 5. Pending decisions

| # | Sawal | Kab tak | Meri recommendation |
|---|---|---|---|
| 1 | ~~TypeScript ya JavaScript~~ | Tay: **TypeScript** (28 Nov) | Done |
| 2 | AI provider | Phase 5 se pehle | Gemini free tier se shuru theek, par uski data policy padh lo (students ka text jata hai). `askAi` abstract rakho |
| 3 | Email provider (email se password reset ke liye) | v1.1 | Resend ya Brevo free tier. v1 mein security question se recovery |
| 4 | DOB ya sirf "18+ confirmed" flag store karna, DPDP lawyer se confirm | Phase 1 se pehle | v1 mein 18+ only. Parental consent v1.1 |
| 5 | Domain naam | Deployment se pehle | Lo. Cookie problem (iPhone Safari) isse solve hoti hai, deployment.md dekho |
| 6 | Vercel Hobby plan commercial use ke liye nahi | Income se pehle | Free launch tak theek. Paise aane se pehle Vercel Pro ya alag host. Vercel ke current terms check karo |
| 7 | Atlas M0 mein proper backup nahi | Real users se pehle | Upgrade ya `mongodump` ka routine |
| 8 | Global rate limit ka final number | Launch se pehle | Logged-in user ko 600 / 15 min |
| 9 | Pro ka price | v2 | Data dekh kar |
| 10 | Dark tokens (muted, danger, tints) ka final | Phase 7 | Contrast check ke baad |
| 11 | Error monitoring (Sentry free tier?) | Phase 9 | Optional, par useful |

## 6. Agla step

1. ~~TypeScript ka faisla~~ (tay: TypeScript). Phase 0 ka code ban raha hai (`focusnest/` folder)
2. `phases.md` ke **Phase 0** se shuru: repo, `client/` aur `server/` setup, `.env.example`, Atlas cluster
3. Phase 1 ke end mein pehla deploy (login live)

## 7. Known problems aur dhyan dene wali baatein

- **Render free:** 15 min baad sota hai. Timer state DB mein hone ki wajah se data safe hai, par pehla request dheema hoga.
- **Cross-site cookie:** Vercel aur Render alag sites hain, to iPhone Safari par refresh cookie block ho sakti hai. Domain ke saath same-site karna sabse achha hal hai (deployment.md).
- **Global rate limit** college WiFi (shared IP) par jaldi toot sakta hai.
- **Express par proxy:** `trust proxy` zaruri, warna rate limit sab ko ek hi IP samjhega.
- **bcrypt limit:** password 72 bytes se zyada na ho (authentication-security.md).

## 8. Session log

Naya entry sabse upar. Format: tareekh, kya hua, kya baaki, agla step.

### 1 Dec 2026
- TypeScript tay hua (D-15). Phase 0 code bana: server (Express 5 + Mongoose, Zod env, error middleware, health, CORS, limits config) aur client (Vite + React + Tailwind v4, tokens, createBrowserRouter, health status).
- Checks: server typecheck + lint + 6 tests + build, client typecheck + lint + 4 tests + build, sab pass.
- Baaki: asli MongoDB Atlas URI se server chalana (abhi sirf supertest se check hua), Phase 1 shuru.

### 28 Nov 2026
- Naye faisle docs mein jode: join request approval, ban list + code change, presence check (anti-cheat), chat 1 sec gap + 100 messages cap, naya register + 3-step onboarding, 18+ only.
- Badle hue docs: prd, architecture, api, security, design, rule (rate rows aur error codes), testing (naye test cases), phases.doc, deployment (Turnstile env), memory.
- Design canvas bana (join request, register, role cards, details + Terms): https://claude.ai/artifact/ThizYDrCJUDSfutsULvpst. Presence popup ka mockup baaki.
- Baaki: TypeScript aur AI provider ka faisla, Phase 0 shuru karna.

### 26 Nov 2026
- 10 docs likhna shuru kiya, design blueprint (PDF) ke hisaab se `design.md`.
- Stack, limits, timer sync, deploy plan docs mein utare.
- Docs ke saath consistency check: models (architecture.md), endpoints aur socket events (api.md), rate limits (rule.md aur security-risk.md).
- Baaki: TypeScript aur AI provider ka faisla, Phase 0 shuru karna.

### 3 Dec 2026
- Step 3 backend onboarding: role, details + DOB, terms; 18 se kam par account delete; requireOnboarded middleware (abhi kisi route par nahi laga, rooms ke saath lagega).
- Baaki Phase 1 backend: password recovery (security answer).

### 4 Dec 2026
- Step 4 backend: password recovery via security answer (recovery/question with decoy for unknown accounts, recovery/reset revokes all refresh tokens), strict limiter (5 failed / 15 min per identifier + IP).
- Phase 1 backend poora. Agla: frontend (signup + login pages), phir Vercel + Render deploy.

### 5 Dec 2026
- Step 5 frontend: signup, login, forgot-password pages; auth slice (token memory mein, refresh cookie se session restore), axios refresh interceptor, ProtectedRoute/GuestRoute, Turnstile widget (dev mein skip).
- Dashboard aur Onboarding placeholder. Agla: test, phir Vercel + Render deploy, phir onboarding UI.

### 12 Dec 2026
- Step 7: onboarding UI (role cards, details + DOB, Terms popup). Phase 1 poora.
- Agla: Phase 2 rooms backend.

### 26 Dec 2026
- Step 8: rooms backend (create, mine, public, join by code, get, leave). Leave ek atomic update hai.
- Baaki: approval join, ban/remove, timer. Agla: Step 9 rooms frontend.

### 26 Dec 2026
- Step 9a: /rooms page (my rooms, create, join by code).
- Agla: Step 9b room page, invite link /join/:code, leave.

### 26 Dec 2026
- Step 9b: room page, invite link /join/:code, leave. Step 9 poora.
- Pending: invite link se signup ke baad wapas lana, UI strings English cleanup.
- Agla: join requests (approval), ban, regenerate code.

### 27 Dec 2026
- Step 1a: server ke validation aur error messages English mein. client/test-errors.txt hataya.
- Agla: Step 1b client strings.

### 27 Dec 2026
- Step 1b: client strings theek kiye (terms label, username hint, password hint). Step 1 poora.
- Agla: Step 2a join requests backend.

### 28 Dec 2026
- Step 2a: JoinRequest model, approval/removed user ko 202 pending, DELETE /join-requests/:id.
- Agla: Step 2b owner list/accept/decline.

### 28 Dec 2026
- Step 2b: owner join requests list/accept/decline, approval room API mein enable.
- Agla: Step 2c client (approval option, waiting screen, owner requests list).

### 29 Dec 2026
- Step 2c-1: client handles 202 join (waiting screen, cancel, 30s polling), join policy select. 94 client tests. Next: 2c-2 owner panel.
- Step 2c done: owner join-request panel (accept/decline, 30s polling). 95 client tests. Next: remove member + ban, regenerate code, room settings/close (backend first).

### 30 Dec 2026
- Remove member + ban (backend) done: DELETE /rooms/:roomId/members/:userId, code rotates. 100 server tests. Next: client remove button.

### 30 Dec 2026
- Remove member + ban done (client + server). 96 client, 100 server tests. Next: regenerate code (backend first).

- Regenerate code (backend) done, client test timeout 15s. 101 server, 96 client tests. Next: regenerate button on Room page.

- Regenerate code done (client + server). 97 client, 101 server tests. Next: room settings + close (backend first).

### 31 Dec 2026
- Room settings + close (backend) done: PATCH and DELETE /rooms/:roomId. joinPolicy is editable; closing a room declines pending requests. 107 server tests. Next: settings UI (client).

- Room settings + close (client) done: owner can edit name, visibility, join policy, timer and close the room. 99 client, 107 server tests. Next: synced timer with Socket.io (backend first).

### 01 Jan 2027
- Socket.io timer (backend) done: token auth, join/leave room, owner timer controls, auto break, restore after restart, removed members are dropped. 114 server tests. Next: presence and focus sessions (backend), then timer UI.

### 2027-01-02
- Socket.io timer backend done (server-side phases, restore on boot).
- Added missing timer unit tests. Server tests: 114.
- Next: presence + focus sessions (backend).

### 2027-01-02 (presence)
- Presence in memory: member-joined, presence-set, presence-update (offline included), owner-changed.
- api.md updated: disconnect sends presence-update, not member-left.
- Server tests: 117. Next: Session model + focus time flush.

### 2027-01-02 (focus sessions)
- Session model. Focus time saved on timer actions, phase end, leave, disconnect, presence change and every 60s.
- Streak update moved to the Stats step.
- Server tests: 120. Next: synced timer UI (client).

### 2027-01-02 (timer UI)
- socket.io-client, synced timer with owner controls, reconnect and live room updates.
- VITE_SOCKET_URL needed locally and on Vercel. Client tests: 101.
- Gap: "new code" does not emit room-updated, so members see the old code until reload.
- Next: online/focus/break status in member list.

### 2027-01-02 (live fixes)
- Paused timer reads remainingMs (was showing 00:00).
- API goes through a Vercel rewrite so the refresh cookie is first-party.
- Pending: confirm TRUST_PROXY, then remove the proxy check log.

## 9. Is file ko update kaise karein

Har session ke end mein:

1. **Kya hua** mein ek entry (session log, upar wali) jodo
2. Section 2 mein jo kaam poore hue unhein `[x]` karo
3. Section 3 mein abhi ka status badlo
4. Pending decisions mein jo tay hue unhein Section 4 mein le jao (tareekh ke saath)
5. Agla step likho. Ek ya do line, saaf
6. Agar koi doc (api.md, architecture.md waghera) badla ho to session log mein likho kaun sa
7. "Last updated" ki tareekh badlo

Naya AI chat shuru karte waqt pehle message mein ye file paste karo, aur `rule.md` ka section 3, 4, 5, 8 bhi.
