# FocusNest: Testing

Version 0.1 | 26 Nov 2026
Related docs: phases.md (Phase 8), api.md, architecture.md, security-risk.md, deployment.md

---

## 1. Strategy

Coverage % ke peeche mat bhaago. Un cheezon ko test karo jo tut'ne par user ya paisa nuksan karti hain:

1. **Auth aur tokens** (login, refresh rotation, logout)
2. **Timer** (formula, owner-only, phase change, restart ke baad)
3. **Permissions** (member vs owner, non-member)
4. **Limits** (plan, rate limit, AI daily)
5. **Data ki sahi ginti** (focus time, streak)

UI ke chhote visual details ke liye automated test zaruri nahi, manual QA kaafi hai.

### Testing pyramid (kya zyada, kya kam)

| Layer | Tool | Kitne | Kya test |
|---|---|---|---|
| Unit | Vitest | Zyada | Pure functions: `getRemainingMs`, `getSkyPeriod`, room code, streak, limits |
| API (integration) | Vitest + Supertest + mongodb-memory-server | Beech | Endpoints, validation, permissions, limits |
| Socket | Vitest + socket.io-client | Kam par zaruri | Timer events, chat, permissions, reconnect |
| Frontend component | Vitest + React Testing Library | Kam | Forms, error states, owner vs member buttons |
| Manual QA | Checklist (section 8) | Har release | Poora flow, devices |
| E2E (Playwright) | Optional | v1.1 | Login to room to timer |

## 2. Tools

| Tool | Kyun |
|---|---|
| **Vitest** (client aur server dono) | Vite ke saath native. ES modules (`"type": "module"`) par Jest ko extra setup chahiye, Vitest ko nahi. Ek hi tool dono jagah. (Tumne "Jest ya Vitest" kaha tha, meri recommendation Vitest.) |
| **Supertest** | Express app ko bina port khole call karta hai. Isliye `app.js` aur `server.js` alag rakhe hain (architecture.md) |
| **mongodb-memory-server** | Asli MongoDB jaisi memory DB, har test run mein saaf |
| **socket.io-client** | Socket tests ke liye |
| **React Testing Library** | Component behaviour (user jaisa click/type) |
| **Postman** | Manual API testing aur ek collection (nice to have). Automated tests ka substitute nahi |
| `vi.useFakeTimers()` | Timer aur phase end tests bina asli intezar ke |
| **axe DevTools / Lighthouse** | Accessibility |

Third-party calls (AI provider) tests mein hamesha **mock**. Asli API key tests mein kabhi nahi.

## 3. Test files kahan

```
server/
  src/ ...
  tests/
    unit/         timer.utils.test.js, roomCode.test.js, limits.test.js
    api/          auth.test.js, rooms.test.js, doubts.test.js, notes.test.js, stats.test.js
    socket/       timer.socket.test.js, chat.socket.test.js
    helpers/      testApp.js, createUser.js, createRoom.js
client/
  src/
    features/**/ *.test.jsx   // component ke paas
    lib/          format.test.js
```

## 4. Must have tests (Phase 8 ki "done" shart)

### Auth

- [ ] Signup success, password hash DB mein plain nahi
- [ ] Duplicate email `409 EMAIL_TAKEN`
- [ ] Password 8 se chhota / 72 bytes se bada reject
- [ ] `acceptTerms` false reject
- [ ] Login galat password aur galat email: **same** error message
- [ ] 11vi login attempt `429`
- [ ] Refresh: naya token aata hai, purana revoke
- [ ] **Revoked refresh token dobara use** to poori family revoke (reuse detection)
- [ ] Logout ke baad refresh `401`
- [ ] Bina token protected route `401`, expired token `TOKEN_EXPIRED`
- [ ] Response mein `passwordHash` kabhi nahi

### Timer sync (sabse zaruri)

Unit (`getRemainingMs`, fake timers):
- [ ] Running: `duration - (serverNow - startedAt)`
- [ ] Paused: `remainingMs` wahi rehta hai chahe time guzre
- [ ] Idle: `phaseTotalMs`
- [ ] Time khatam hone par 0 (negative nahi)
- [ ] Resume ke baad `startedAt` naya, `durationMs` = bacha hua time, formula sahi
- [ ] Phase khatam: focus to break (apne aap), break to idle
- [ ] `resolveTimer` agar server so gaya tha aur phase guzar chuka: sahi phase par aur sahi bacha hua time
- [ ] Client offset: `serverNow` aur ghadi ka farq 5 minute ho, tab bhi timer sahi dikhe

Socket:
- [ ] Owner `timer-start` karta hai to room ke sab clients ko `timer-update`
- [ ] **Member `timer-start` bheje to `NOT_ROOM_OWNER`**, timer nahi badalta
- [ ] Non-member `join-room` reject
- [ ] Late joiner ko `join-room` ack mein sahi timer + `serverNow`
- [ ] Do clients ka `getRemainingMs` 1 second ke andar
- [ ] `idle` mein `timer-pause` `TIMER_BAD_STATE`
- [ ] Server restart simulate (naya app instance, wahi DB): chalta timer sahi time dikhaye aur phase end par event aaye

### Permissions

- [ ] Non-member `GET /rooms/:id`, messages, doubts: `403 NOT_ROOM_MEMBER`
- [ ] Member `PATCH` / `DELETE` room: `403`
- [ ] Member doosre ka doubt Solved/delete nahi kar sakta, author aur owner kar sakte hain
- [ ] Doosre ka private note: `404` (`GET`, `PATCH`, `DELETE`)
- [ ] Removed member ke events band (`member-removed` ke baad `chat-message` reject)
- [ ] Private room `GET /rooms/public` mein nahi aata

### Limits aur rate limit

- [ ] 4th room create / join: `PLAN_LIMIT_REACHED` (free)
- [ ] `ROOM_FULL` max members par
- [ ] 51st note `PLAN_LIMIT_REACHED`
- [ ] Join-by-code limiter: 21vi attempt `429`
- [ ] Chat: 1 second mein 4 message bhejo, chautha `RATE_LIMITED`
- [ ] Plan `pro` par limits badh jaati hain (`config/limits.js` se, code mein hardcode nahi)

### AI

(Provider mock)
- [ ] Doubt par AI jawab aata hai, label field saath
- [ ] 6th request `AI_LIMIT_REACHED`, **doubt phir bhi post**
- [ ] Provider error par `AI_UNAVAILABLE` aur count wapas
- [ ] `AI_ENABLED=false` par AI call nahi hota
- [ ] Do parallel requests (race): count limit se upar nahi jaata
- [ ] Doosri baar AI par `409 AI_ALREADY_ANSWERED`
- [ ] Vote: ek user ka ek hi vote, dobara bhejne par badalta hai
- [ ] AI key kisi response ya log mein nahi

### Join request, ban, presence check, chat cap, onboarding

- [ ] `approval` room mein join `202 pending`, owner ko `join-request-created`
- [ ] Owner accept par member ban jata hai, ROOM_FULL ya plan limit par accept fail
- [ ] Request 10 min baad expire (fake timers), 6th pending request `429`
- [ ] Hataya hua user seedha join nahi kar sakta, request `wasRemoved: true`, accept par ban hat jata hai
- [ ] Remove par room ka code badalta hai, purana code `ROOM_NOT_FOUND`
- [ ] Khud `leave` par ban nahi, code wahi
- [ ] `focusMin 60` aur `breakMin 3`: `VALIDATION_ERROR`. `focusMin 60`, `breakMin 5`: ok
- [ ] Presence check sirf `focusMin >= 60` rooms mein, sirf focusing members ko (fake timers)
- [ ] 1st miss `inactive` (focus count ruk jata hai), ack se wapas active
- [ ] Wapas aakar phir miss: room se hata, ban nahi
- [ ] Din ki 3rd miss: `cooldownUntil` set, room create/join `COOLDOWN_ACTIVE`
- [ ] Disconnect par penalty nahi
- [ ] Chat: 1 sec se pehle dobara message `CHAT_TOO_FAST`, same text 3 baar `CHAT_SLOW_MODE` (4 sec gap, 30 sec)
- [ ] Room mein 101 message: sabse purana delete, kul 100 bache, poori chat delete nahi
- [ ] Signup: password aur confirm alag to reject, username duplicate `USERNAME_TAKEN`, username `username-available` sahi
- [ ] Security answer hash mein, plain nahi. Galat answer aur galat account dono `RECOVERY_FAILED`
- [ ] Onboarding: step order, beech mein chhod kar wapas aana wahin se, `ONBOARDING_REQUIRED` baaki endpoints par
- [ ] DOB 18 se kam: `UNDERAGE`, account aur tokens delete. `school` role `SCHOOL_NOT_SUPPORTED_YET`
- [ ] Terms popup: checkbox scroll poora hone tak disabled (component test)

### Input validation (authentication-security.md se)

- [ ] `{"email": {"$gt": ""}}` login mein reject (NoSQL injection)
- [ ] Unknown field body mein: reject
- [ ] Link `javascript:alert(1)` reject
- [ ] Bahut lamba title / chat / code reject
- [ ] Galat ObjectId `400`
- [ ] Doubt mein `<script>` daalo: DB mein text, UI par text dikhe (component test)

### Stats

- [ ] Focus checkpoint se `Session.focusMs` badhta hai, sirf jab timer running + phase focus
- [ ] Break phase aur user `break` state mein focus count nahi hota
- [ ] Din badalne par (IST) naya `Session` document
- [ ] Streak: 10 minute se kam par nahi badhti, kal ka din chhute to reset
- [ ] Heatmap, subject, leaderboard ke numbers `Session` se match
- [ ] `showInLeaderboard: false` wala user list mein nahi

### Frontend (component)

- [ ] Login: error message (galat password), button loading mein disabled
- [ ] Form: label dikhta hai, validation error field ke neeche
- [ ] Owner ko Start/Pause/Reset dikhta hai, member ko nahi
- [ ] Loading skeleton, empty state, error + retry har list page par
- [ ] Axios interceptor: 401 par refresh, retry, refresh fail par logout
- [ ] Reduced motion on: sky animation class nahi lagti

## 5. Test likhne ke rules

- Ek test ek baat. Naam saaf: `it("rejects timer-start from a non-owner")`.
- Har test apna data khud banaye (helpers), doosre test par nirbhar nahi.
- Har test se pehle DB saaf.
- Asli time ka intezar nahi, fake timers.
- Bug mila to pehle **us bug ka test likho** (fail karta dikhe), phir fix.
- Test pass karne ke liye code mat badlo, jab tak code galat na ho.

Scripts:

```json
// package.json (dono)
{ "scripts": { "test": "vitest run", "test:watch": "vitest" } }
```

## 6. CI

GitHub Actions (free): har push par `npm ci`, lint, `npm test`, `npm audit --audit-level=high` (dono projects). `main` par tabhi merge jab green. Ye Phase 8 mein ya pehle jodo.

## 7. Performance aur load (halka)

Real load test zaruri nahi, par ek sanity check karo:
- Ek room mein 10 clients (script ya kai tabs) chat aur timer chalate hue, server stable
- 50 rooms ka timer ek saath (memory `setTimeout` aur DB resolve par assert)
- Stats aggregation 1000 session documents par 500 ms se kam
- Bahut zyada kuch ho to pehle indexes (architecture.md) check

## 8. Manual QA checklist

Har release se pehle poora, Chrome mein aur ek phone par.

**Auth**
- [ ] Signup, login, logout, refresh par login rehta hai
- [ ] Galat password ka message
- [ ] Protected page bina login `/login` par bhejta hai, login ke baad wapas wahi page
- [ ] Do tabs: ek mein logout, doosre mein agla action login par bhej de

**Rooms aur timer (do browsers / do devices)**
- [ ] Room banao, code se doosre browser mein join
- [ ] Owner start: dono mein timer chalta hai, farq 1 second se kam
- [ ] Doosre browser mein refresh: sahi time
- [ ] Teesra member beech mein late join: sahi time
- [ ] Pause, resume, reset sahi
- [ ] Member ko controls nahi dikhte
- [ ] Phase khatam: break aata hai, toast aata hai, rang amber
- [ ] Owner room chhode: ownership aage jaati hai
- [ ] Member remove: usko turant bahar kar diya jaye
- [ ] Laptop ka WiFi band karo aur wapas: reconnect aur sahi timer
- [ ] Browser ki ghadi galat kar do (system time 5 min aage): timer phir bhi sahi
- [ ] 4th room: limit ka message

**Chat aur doubts**
- [ ] Chat live aata hai, refresh par history
- [ ] Tez message bhejne par rate limit ka toast
- [ ] Doubt post, doosre ko turant dikhe
- [ ] AI jawab "AI answer, not verified" ke saath, vote
- [ ] AI limit khatam: friendly message, doubt phir bhi post
- [ ] Solved mark, "Save as note"

**Notes aur stats**
- [ ] Note banao, search, edit, delete, link add
- [ ] Focus session ke baad stats badle, streak sahi
- [ ] Leaderboard

**Responsive aur UI**
- [ ] Mobile (375px): bottom nav nahi, 3-dot glass menu, har page khulta hai
- [ ] Tablet aur desktop layout
- [ ] Loading skeleton, empty state, error state har page par
- [ ] Greeting sky chaaron time period par (system time badal kar)
- [ ] Reduced motion on: sky ruka hua
- [ ] Dark mode tokens (agar toggle hai)

**Accessibility**
- [ ] Sirf keyboard se: login, room join, doubt post
- [ ] Focus ring dikhta hai, modal mein focus fasa
- [ ] Lighthouse accessibility 90+, axe mein critical nahi
- [ ] Touch targets 44px
- [ ] Screen reader se timer har second nahi bolta

**Devices aur browsers**
- [ ] Chrome (desktop + Android), **iPhone Safari (cookie refresh test zaruri)**, Firefox, Edge

**Render sleep**
- [ ] Server 15+ min idle chhodo, phir site kholo: "Server jag raha hai" dikhe, phir sab theek
- [ ] Timer chal raha ho aur server so jaye / restart: wapas aane par sahi time

**Security (manual)**
- [ ] Member apne browser console se `timer-start` emit kare: reject hona chahiye
- [ ] Doosre ka room id ya note id URL mein daalo: access nahi
- [ ] DevTools Network mein: access token `localStorage` mein nahi, cookie `httpOnly`, API key kahin nahi

## 9. Deploy se pehle ka checklist

- [ ] Sab automated tests green, `npm audit` mein high/critical nahi
- [ ] Manual QA poori
- [ ] `.env` aur secrets check (security-risk.md ka release checklist)
- [ ] Production env variables sab set (deployment.md)
- [ ] CORS aur cookie settings production URL ke saath
- [ ] Atlas backup plan
- [ ] Health endpoint chal raha hai, uptime monitor laga
- [ ] AI provider budget alert
- [ ] Terms, Privacy, 18+ checkbox
- [ ] Rollback plan: pichla deploy (Vercel aur Render dono "redeploy previous" kar sakte hain)

## 10. Bugs ka tareeka

Bug mila to: kahan, kaise reproduce, expected vs actual, screenshot ya log (secret hata kar). Ek chhota list rakho (GitHub Issues kaafi hai). Blocker (login, timer, data loss) ko pehle. `memory.md` mein known bugs likho.

## 11. Open decisions

| Decision | Default |
|---|---|
| Vitest vs Jest | Vitest |
| E2E (Playwright) | v1.1 |
| CI kab | Phase 8 se pehle ho to behtar |
