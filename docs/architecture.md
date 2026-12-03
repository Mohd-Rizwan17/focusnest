# FocusNest: Architecture

Version 0.1 | 26 Nov 2026
Related docs: prd.md, api.md, rule.md, security-risk.md, deployment.md

---

## 1. System overview

```
 Browser (React + Vite)                         Render (Node + Express)                MongoDB Atlas
 ----------------------                         -----------------------                -------------
 Redux Toolkit store                            REST  /api/v1/*   ----------------->   Users, Rooms,
 Axios (REST + refresh)  <------ HTTPS ------>  Socket.io (same server)               Sessions, Doubts,
 Socket.io client        <---- WebSocket ---->  Timer service (+ in-memory timeouts)   Notes, Messages,
 Vercel (static hosting)                        AI service  ---------> AI provider     AiUsage, RefreshTokens
                                                                       (Open decision)
```

Ek hi Node process REST aur Socket.io dono chalata hai (v1 mein single instance). **Truth hamesha MongoDB mein hai.** Memory mein sirf do cheezein rehti hain: kaun connected hai (presence) aur chalte timers ke `setTimeout` handles. Server restart ya Render sleep ke baad ye dono DB se wapas ban jaate hain.

**REST vs Socket ka rule:**

| Kaam | Kaise |
|---|---|
| Data padhna, banana, badalna (rooms, doubts, notes, stats, auth) | REST |
| Live cheezein (timer, chat, presence) | Socket.io |
| REST se hua change dusre members ko dikhana (naya doubt, room rename) | REST controller ke baad `io.to(room).emit(...)` |

## 2. Tech stack

| Layer | Choice | Kyun |
|---|---|---|
| Client | React + Vite, TypeScript (strict) | Decided (28 Nov) |
| Styling | Tailwind CSS + CSS variables (colors design.md se) | Decided |
| State | Redux Toolkit (RTK Query use nahi, Axios + createAsyncThunk) | Decided, Axios already stack mein hai |
| Routing | React Router, `createBrowserRouter` + `RouterProvider` | Decided |
| HTTP | Axios (interceptor se token refresh) | Decided |
| Realtime | Socket.io (client + server) | Decided |
| Server | Node.js LTS + Express | Decided |
| DB | MongoDB Atlas + Mongoose | Decided |
| Auth | JWT access + refresh, bcrypt | Decided |
| Validation | Zod (server: REST + socket payloads) | **Meri recommendation.** express-validator sirf HTTP par chalta hai, socket events ke liye alag cheez chahiye hoti. Zod dono jagah chalta hai |
| Security middleware | helmet, cors, express-rate-limit | rule.md |
| UI helpers | react-hot-toast, lucide-react, react-hook-form | Chhoti aur common libraries |
| Charts | Koi library nahi. Bars aur heatmap simple div/CSS se | Kam dependency |
| Language | TypeScript (strict), client aur server dono | Decided (28 Nov) |

> **TypeScript:** socket events aur API response ke shapes ke types bante hain (`ErrorCode` union, event payloads). Files `.ts` / `.tsx` hain (is doc ke `.js` / `.jsx` naam TypeScript mein `.ts` / `.tsx` padho).

## 3. Folder structure

### Client

```
client/
  public/
  src/
    app/
      store.js
      AppRoutes.jsx          // createBrowserRouter + RouterProvider
    layouts/
      MainLayout.jsx         // "/" ka wrapper, <Outlet />
      AppShell.jsx           // sidebar + topbar (logged-in pages), mobile 3-dot menu
    pages/
      Home.jsx               // landing page (index route)
      Login.jsx
      Signup.jsx
      Dashboard.jsx
      Rooms.jsx
      Room.jsx               // study room (/rooms/:roomId)
      JoinByCode.jsx         // /join/:code
      Onboarding.jsx         // /onboarding: role, details, terms (steps)
      Doubts.jsx
      Notes.jsx
      Stats.jsx
      Profile.jsx
      NotFound.jsx
    features/
      auth/        authSlice.js, authApi.js, ProtectedRoute.jsx
      rooms/       roomsSlice.js, roomsApi.js, CreateRoomModal.jsx, ...
      timer/       timerSlice.js, TimerRing.jsx, useServerTime.js
      chat/        chatSlice.js, ChatPanel.jsx
      doubts/      doubtsSlice.js, doubtsApi.js, DoubtCard.jsx, AskDoubtForm.jsx
      notes/       notesSlice.js, notesApi.js
      stats/       statsSlice.js, Heatmap.jsx, Leaderboard.jsx
      sky/         GreetingSky.jsx, getSkyPeriod.js
    components/
      ui/          Button.jsx, Input.jsx, Chip.jsx, Modal.jsx, Skeleton.jsx, EmptyState.jsx
    hooks/         useReducedMotion.js, useSocket.js
    lib/           axios.js, socket.js, format.js, constants.js
    styles/        index.css  // CSS variables, Tailwind
    main.jsx
  vercel.json
  .env.example
```

**Routes (tumhare rule ke hisaab se):** `AppRoutes` ke andar `MainLayout` ek wrapper route `"/"` hai. Uske children: index route `Home`, `login`, `signup`, ek pathless `ProtectedRoute` + `AppShell` jiske andar `dashboard`, `rooms`, `rooms/:roomId`, `doubts`, `notes`, `stats`, `profile`, aur `join/:code`. Sabse last mein catch-all `"*"` jo `NotFound` dikhata hai. `ProtectedRoute` ke andar ek check: `user.onboarding.step !== "done"` ho to `/onboarding` par bhejo (wahin se jahan chhoda tha). `AppShell` ek pathless layout route hai, isliye "MainLayout wrapper + nested children" wala rule toot'ta nahi.

### Server

```
server/
  src/
    config/
      env.js                 // env padhna + check
      db.js                  // Mongoose connect
      limits.js              // plan limits + rate limit numbers
      cors.js
    models/
      User.js  Room.js  Session.js  Doubt.js  Note.js
      Message.js  AiUsage.js  RefreshToken.js  JoinRequest.js
    routes/
      index.js  auth.routes.js  users.routes.js  rooms.routes.js
      doubts.routes.js  notes.routes.js  stats.routes.js
    controllers/             // req/res, patla
    services/                // asli logic
      auth.service.js  room.service.js  timer.service.js
      session.service.js  doubt.service.js  ai.service.js
      note.service.js  stats.service.js
    validators/              // Zod schemas (REST + socket)
    middleware/
      auth.middleware.js  validate.js  rateLimit.js  error.js  notFound.js
    sockets/
      index.js               // io setup, auth handshake
      room.handlers.js  timer.handlers.js  chat.handlers.js
      presence.js            // in-memory presence
    utils/
      ApiError.js  asyncHandler.js  roomCode.js  time.js  timer.utils.js
    app.js                   // express app
    server.js                // http server + io + listen
  .env.example
  package.json               // "type": "module"
```

**Layering:** `route -> controller -> service -> model`. Controller sirf request padhta hai aur response bhejta hai. Business logic service mein. Socket handlers bhi wahi services call karte hain, taaki REST aur socket mein ek hi logic ho.

## 4. Data models

Sab models mein `createdAt` aur `updatedAt` (`timestamps: true`). Tumne 5 models bole the (User, Room, Session, Doubt, Note). Chaar chhote support models maine jode hain: **Message, AiUsage, RefreshToken, JoinRequest**. Inke bina chat history, AI daily count (tumne bola MongoDB mein) aur safe refresh tokens kaam nahi karenge.

### User

| Field | Type | Notes |
|---|---|---|
| name | String | 2 se 50 chars |
| email | String | unique, lowercase |
| passwordHash | String | `select: false` |
| plan | String | `"free"` ya `"pro"`, default `"free"` |
| dailyGoalMin | Number | default 120 |
| settings | Object | `{ showInLeaderboard: true, theme: "system" }` |
| timezone | String | default `"Asia/Kolkata"` |
| stats | Object | `{ currentStreak, longestStreak, lastStreakDay }` |
| username | String | unique, lowercase, 3 se 20 chars (`a-z 0-9 _`) |
| securityQuestionId | String | config ki fixed list se (jaise `"first-school"`) |
| securityAnswerHash | String | bcrypt hash (answer lowercase + trim ke baad), `select: false` |
| onboarding | Object | `{ step: "role"/"details"/"terms"/"done", completedAt }` |
| profile | Object | `{ role: "school"/"college"/"institute", institutionName, classLevel, course, year, purposes: [] }` |
| dateOfBirth | Date | sirf 18+ check ke liye |
| termsAcceptedAt, termsVersion | Date, String | Terms accept karne ka time aur version |
| cooldownUntil | Date | presence check ki cooldown (room create/join band) |
| missCount | Object | `{ day, count }` us din ke presence-check miss |

`profile.role = "school"` v1 mein allowed nahi (School card disabled). `classLevel` ka field v1.1 ke liye taiyar hai.

Pro ke fields (`proExpiresAt`, Razorpay ids) abhi nahi banane. Jab payment aaye tab jodo.

### Room

| Field | Type | Notes |
|---|---|---|
| name | String | 3 se 40 chars |
| code | String | 6 digit, `"482916"`. Unique index sirf `status: "active"` wale rooms par (partial index), close hone par code free |
| visibility | String | `"public"` ya `"private"` (UI mein "Anyone" / "Only with code"). Ye batata hai room list mein dikhega ya nahi |
| joinPolicy | String | `"open"` (code se seedha join) ya `"approval"` (owner accept kare). Default `"open"` |
| ownerId | ObjectId | ref User |
| members | Array | `[{ userId, role: "owner"/"member", subject, joinedAt }]` |
| settings | Object | `{ focusMin: 25, breakMin: 5 }` |
| timer | Object | neeche section 5 |
| status | String | `"active"` ya `"closed"` |
| bannedUserIds | Array | Owner ne jinhe hataya. Ye log seedha join nahi kar sakte, sirf request bhej sakte hain |
| lastActivityAt | Date | purane rooms band karne ke liye |

Indexes: `{ code }` (partial unique), `{ "members.userId": 1, status: 1 }`, `{ visibility: 1, status: 1, lastActivityAt: -1 }`.

### Session

Ek document = ek user, ek room, ek din, ek subject. Isse streak, heatmap, subject stats aur leaderboard sab simple aggregation se nikalte hain.

| Field | Type | Notes |
|---|---|---|
| userId, roomId | ObjectId | |
| day | String | `"2026-11-26"` (user ke timezone ka din) |
| subject | String | `"DSA"`, `"React"`, ... |
| focusMs | Number | us din us room mein focus ka time |
| pomodoros | Number | poore hue focus phases |
| byHour | Object | `{ "21": 1800000, ... }`, "Best time" nikalne ke liye |

Unique index: `{ userId, roomId, day, subject }`. Aur `{ userId, day }`, `{ roomId, day }`.

### Doubt

| Field | Type | Notes |
|---|---|---|
| roomId, authorId | ObjectId | |
| title | String | 5 se 150 |
| subject | String | `"DSA"`, `"React"`, `"Node"`, `"JavaScript"`, `"Other"` |
| attachment | Object (optional) | `{ type: "code"/"link", value }`. Code max 3000 chars, link sirf http/https |
| status | String | `"open"` ya `"solved"` |
| solvedBy, acceptedReplyId | ObjectId (optional) | |
| replies | Array | `[{ _id, authorId, body (max 1000), createdAt }]`, max 50 |
| aiAnswer | Object (optional) | `{ text, provider, createdAt, votes: [{ userId, vote: "right"/"wrong" }] }` |

AI label hamesha "AI answer, not verified" rehta hai. Jab kam se kam 2 alag members "right" vote dein aur "wrong" se zyada hon, tab UI "Checked by N friends" dikhata hai. Wo "verified" nahi kehta. Threshold `config/limits.js` mein.

Indexes: `{ roomId, status, createdAt: -1 }`, `{ authorId }`.

### Note

Notes aur study links ek hi model mein.

| Field | Type | Notes |
|---|---|---|
| ownerId | ObjectId | |
| kind | String | `"note"` ya `"link"` |
| title | String | max 100 |
| body | String | note ke liye, max 5000 |
| url | String | link ke liye, sirf http/https |
| linkType | String | `"video"`, `"pdf"`, `"article"`, `"other"` (url se nikalo) |
| subject | String | |
| roomId | ObjectId (optional) | agar set hai to room ke sab members dekh sakte hain (study library). Nahi to private |
| sourceDoubtId | ObjectId (optional) | "From a solved doubt" |

Indexes: `{ ownerId, updatedAt: -1 }`, `{ roomId, kind }`, text index `title + body` search ke liye.

### JoinRequest

| Field | Type | Notes |
|---|---|---|
| roomId, userId | ObjectId | |
| status | String | `"pending"`, `"accepted"`, `"declined"`, `"cancelled"` |
| wasRemoved | Boolean | user pehle is room se hataya gaya tha (owner ko badge dikhta hai) |
| decidedBy, decidedAt | ObjectId, Date | |
| expiresAt | Date | `createdAt + 10 min`, TTL index (expire hone par document hat jata hai) |

Indexes: unique partial `{ roomId, userId }` jahan `status: "pending"` (ek room mein ek hi pending request), `{ roomId, status }`, `{ userId, status }`.

### Message (chat)

`{ roomId, authorId, body (1 se 500), createdAt }`. Index `{ roomId, createdAt }`. Do cheezein purane messages hatati hain:

- **TTL:** 14 din baad apne aap delete (`CHAT_RETENTION_DAYS`, Open decision)
- **Rolling cap:** har room mein max `CHAT_HISTORY_LIMIT = 100` messages. Naya message save hone ke baad 101st sabse naya message dhundo (`sort createdAt desc, skip(100), limit(1)`) aur `deleteMany({ roomId, createdAt: { $lte: us message ka createdAt } })`. Poori chat kabhi delete nahi hoti. Client bhi apni list ko last 100 par trim karta hai

### AiUsage

`{ userId, day, count, expiresAt }`. Unique `{ userId, day }`. Daily limit check atomic hota hai (section 7). 30 din baad TTL se delete.

### RefreshToken

`{ userId, tokenHash, family, expiresAt, revokedAt, userAgent }`. `expiresAt` par TTL index. Token ka sirf hash store hota hai. Reuse detection authentication-security.md mein.

## 5. Timer sync logic

**Kaam ka rule:** server kabhi "kitna time bacha" nahi bhejta har second. Wo sirf `startedAt` aur `durationMs` rakhta hai. Har client khud nikalta hai.

### Room.timer ka shape

```js
timer: {
  status: "idle" | "running" | "paused",
  phase: "focus" | "break",
  startedAt: Date,        // running ho tab, server ka time
  durationMs: Number,     // running phase ka (ya resume ke baad bacha hua) time
  remainingMs: Number,    // sirf paused ho tab
  phaseTotalMs: Number,   // ring ka poora size (progress % ke liye)
  cycle: Number           // is run mein kitne focus phase poore hue
}
```

### Formula (ek pure function, client aur server dono mein same)

```js
// utils/timer.utils.js
export function getRemainingMs(timer, serverNow) {
  if (timer.status === "running") {
    return Math.max(0, timer.durationMs - (serverNow - timer.startedAt));
  }
  if (timer.status === "paused") return timer.remainingMs;
  return timer.phaseTotalMs; // idle
}
```

Ye tumhara formula hi hai: `remaining = duration - (serverNow - startedAt)`.

### Client ka serverNow

Client ki apni ghadi galat ho sakti hai. Isliye join par offset nikalte hain:

```js
// useServerTime.js
const t0 = Date.now();
socket.emit("time-sync", ({ serverNow }) => {
  const t1 = Date.now();
  offset = serverNow - (t0 + t1) / 2;   // network delay ka aadha hissa hata diya
});
// baad mein
const serverNowEstimate = () => Date.now() + offset;
```

Teen-paanch baar sample lo aur sabse chhote round-trip wala offset rakho. Har 60 second mein dobara sync karo. UI har second `getRemainingMs(timer, serverNowEstimate())` se update hota hai (`setInterval` ya `requestAnimationFrame`).

### Owner ke actions

| Action | Server kya karta hai |
|---|---|
| start (sirf `idle` se) | `status=running`, `phase=focus`, `startedAt=now`, `durationMs = focusMin*60000`, `phaseTotalMs` wahi |
| pause (sirf `running`) | `remainingMs = getRemainingMs(...)`, `status=paused` |
| resume (sirf `paused`) | `startedAt=now`, `durationMs = remainingMs`, `status=running` |
| reset | `status=idle`, `phase=focus`, `cycle=0` |

Har action ke baad `timer-update` poore room ko jata hai. Owner check har event par DB se hota hai.

### Phase khatam hone par

1. Server running timer ke liye `setTimeout(endsAt - now)` lagata hai (memory mein, `Map<roomId, timeout>`).
2. Focus khatam: sab present members ka focus time flush hota hai, `pomodoros++`, `cycle++`, break **apne aap shuru** (`startedAt` = purana `endsAt`, taaki drift na ho).
3. Break khatam: `status=idle`, `phase=focus`. Owner agla focus manually start karta hai. (Ye default hai, Open decision.)
4. `timer-phase-ended` event jata hai (toast aur halki awaaz ke liye).

### Server restart ya Render sleep ke baad

`setTimeout` memory mein hote hain, isliye so jaane par khatam. Isliye:

- **Lazy resolve:** jab bhi koi `join-room` karta hai ya `GET /rooms/:id`, server `resolveTimer(room, now)` chalata hai. Agar `endsAt` nikal chuka hai to phases aage badha deta hai (focus to break to idle) DB mein save karke.
- **Boot par:** server start hote hi `status: "running"` wale rooms query karta hai aur unke `setTimeout` dobara lagata hai.

Isse timer kabhi galat nahi dikhta, chahe server so gaya ho.

## 6. Socket flow

### Connect aur auth

```
client: io(SOCKET_URL, { auth: { token: accessToken } })
server: io.use(authMiddleware)   // JWT verify, socket.data.user = { id, name }
        invalid -> connection reject
```

Access token 15 min ka hai. Axios refresh karke naya token deta hai to client `socket.auth.token` update kar deta hai. Socket connection chalta rehta hai, par agle reconnect par naya token jata hai. Cookie socket ke liye use nahi hoti (cross-site cookie ki dikkat se bachne ke liye, deployment.md dekho).

### Room join

```
client  --join-room {roomId}-->  server
server: 1. user room ka member hai? (DB)    nahi to ack error FORBIDDEN
        2. resolveTimer(room, now)
        3. socket.join("room:<roomId>"), presence update
        4. ack { room, members(+presence), timer, serverNow }
        5. baaki ko emit: member-joined / presence-update
```

Chat history alag se `GET /rooms/:roomId/messages` se aati hai (pehle 50).

### Presence (memory mein)

```js
presence: Map<roomId, Map<userId, { sockets: Set, state: "focusing"|"break", subject, checkpointAt }>>
```

Ek user ke 2 tabs ho to bhi ek hi member gina jata hai. Last socket ke disconnect par member offline dikhta hai.

### Focus time ka hisaab (Session)

Server har member ke liye `checkpointAt` rakhta hai. Ye events par checkpoint hota hai: join, leave, disconnect, pause, phase end, `presence-set`, aur har 60 second ka `setInterval`.

```
checkpoint(member, now):
  agar timer running + phase focus + member.state == "focusing":
     ms = now - member.checkpointAt
     Session upsert ($inc focusMs, byHour[ghanta]) -- ghante ki seema par split
  member.checkpointAt = now
```

Isse server crash hone par zyada se zyada 60 second ka focus kam count hota hai. Ye v1 ke liye theek hai. Streak update bhi yahin hota hai: jis din ka focus 10 minute (`STREAK_MIN_MS`, Open decision) cross kare, `User.stats` update.

### Chat

```
client --chat-message {roomId, body, clientId}--> server
server: member check -> Zod validate
        -> gap check: user ke pichhle message se 1 sec (slow mode mein 4 sec)
        -> spam check: same body 30 sec mein 3 baar, ya 10 sec mein 5+ messages
           -> us user ko 30 sec ka slow mode (4 sec gap)
        -> inactive member ho to bhi chat chalti hai
        -> Message.create -> 100 se zyada ho to sabse purane delete
        -> emit chat-message to room -> ack
```

Chat ka timer se koi lena-dena nahi. Timer pause ho ya chale, chat chalti hai.

### Events ki poori list

`api.md` ke "Socket.io events" section mein.

## 7. Doosre flows

### AI helper

```
POST /doubts/:id/ai (ya doubt create par useAi=true)
 1. user room ka member hai
 2. AiUsage.findOneAndUpdate(
       { userId, day, count: { $lt: limit } },     // limit config/limits.js se, user.plan ke hisaab se
       { $inc: { count: 1 } }, { upsert: true })
    limit poora ho to: AI_LIMIT_REACHED (doubt phir bhi post ho jata hai)
 3. ai.service.askAi({ title, subject, attachment })  // provider env se, timeout 20s
 4. provider fail ho to count wapas ghatao (-1) aur AI_UNAVAILABLE
 5. aiAnswer save, "doubt-updated" emit
```

`$lt` wali shart upsert ke saath race condition mein duplicate key de sakti hai. Us case mein ek baar retry karo.

### Active rooms limit

`Room.countDocuments({ status: "active", "members.userId": userId })` ko `limits[plan].activeRooms` se compare karo. Room create aur join dono par check.

### Signup aur onboarding

```
Step 1  POST /auth/signup        full name, username, email, password + confirm, security question + answer,
                                 Turnstile token. Account banta hai, tokens milte hain, onboarding.step = "role"
Step 2  PATCH /users/me/onboarding { step: "role", role }        College ya Institute (School v1 mein band)
Step 3  PATCH /users/me/onboarding { step: "details", ... }      institution, course/year, DOB, purposes
                                 DOB se umar: 18 se kam -> 403 UNDERAGE, account aur data turant delete
Step 4  PATCH /users/me/onboarding { step: "terms", acceptTerms, termsVersion }   onboarding.step = "done"
```

- Har step server par save hota hai. User beech mein band kare to login par wahin se shuru (`onboarding.step`).
- `onboarding.step != "done"` ho to rooms, doubts, notes, stats ke endpoints `403 ONBOARDING_REQUIRED` dete hain. `/users/me`, `/auth/*` aur onboarding endpoint chalte hain.
- Terms popup client par: scroll poora hone par hi checkbox khulta hai, checkbox ke baad hi Submit.
- Password recovery: `POST /auth/recovery/question` aur `/auth/recovery/reset` (security answer se). Email reset v1.1.

### Join request

```
POST /rooms/join { code }
 1. code se room dhundo. Cooldown (User.cooldownUntil) ho to COOLDOWN_ACTIVE
 2. user banned nahi aur room.joinPolicy == "open": seedha member (plan limit, ROOM_FULL check)  -> 200 joined
 3. nahi to JoinRequest banao (wasRemoved = banned ho to true), expiresAt = now + 10 min      -> 202 pending
 4. owner ko socket event `join-request-created` (user:<ownerId>)
Owner accept:  plan limit aur ROOM_FULL dobara check (request ke dauran badal sakte hain), member add,
               bannedUserIds se hatao, requester ko `join-request-decided { status: "accepted" }`
Owner decline: requester ko `join-request-decided { status: "declined" }`
```

Limits: ek room mein max 20 pending requests, ek user ki max 5 pending (alag alag rooms mein). Requester apni request `DELETE /join-requests/:id` se wapas le sakta hai.

### Remove, ban aur code change

Owner `DELETE /rooms/:roomId/members/:userId` kare to:
1. member list se hatao, `bannedUserIds` mein daalo
2. room ka `code` naya (6-digit, unique) banao. Purana code aur purane invite links band
3. us user ko `member-removed { reason: "removed" }`, baaki ko `member-left` aur `room-updated` (naya code)

Khud `leave` karne par na ban, na code change. Owner chahe to `POST /rooms/:roomId/code/regenerate` se code kabhi bhi badal sakta hai.

### Presence check (anti-cheat)

Sirf tab jab chalta hua focus phase `Room.settings.focusMin >= 60` ho. Config `PRESENCE_CHECK = { minFocusMin: 60, everyMin: [20, 30], windowSec: 15, cooldownMin: 30, maxMissesPerDay: 3 }` (`config/limits.js`).

```
Phase shuru hone ke 20 se 30 min baad (aur har 20 se 30 min baad, random) server har "focusing" member ko
  `presence-check { checkId, expiresAt }` bhejta hai.
Member 15 sec mein "Main yahan hoon" dabaye -> `presence-ack { checkId }`. Check pass.
Jawab na aaye (miss):
  1st miss   -> member `inactive` ho jata hai (focus time count rukta hai). Owner ko `member-inactive` jata hai.
                 Wo "Main yahan hoon" (`presence-ack` bina checkId) dabaye to wapas `focusing`.
  2nd miss   -> (inactive se wapas aane ke baad phir miss) member room se hata diya jata hai (ban nahi), `member-removed { reason: "inactive" }`
  din ki 3rd miss (alag alag rooms milakar, IST din) -> `User.cooldownUntil = now + 30 min`, is dauran room create ya join `COOLDOWN_ACTIVE`
```

- **Poora room kabhi band nahi hota.** Koi public tag nahi. Sirf owner ko "Aman inactive hai" dikhta hai.
- Disconnect ya tab band = offline (focus count nahi hota), is par koi penalty nahi. Check sirf connected sockets ko jata hai.
- Check ke scheduling ke `setTimeout` memory mein hote hain. Server restart par chalte hue timer wale rooms ke liye dobara lagte hain (timer rehydrate ke saath).
- Session checkpoint (section 6) `inactive` member ka focus time count nahi karta.
- **Minimum break:** room banate waqt `focusMin >= 60` ho to `breakMin >= 5` (validation).

### Owner room chhodta hai

Owner `leave` kare to ownership sabse purane member ko jati hai (`owner-changed` event). Koi member na bacha to room `closed`. (Open decision, ye default hai.)

### Purane rooms

`lastActivityAt` 14 din se purana aur koi online nahi: room `closed`. Render free par cron nahi chalta, isliye ye check lazy hota hai (room list query ke waqt) ya server uth-ne par.

## 8. Scaling notes

| Abhi (v1) | Aage |
|---|---|
| Ek Render instance, ek Node process | Jab users badhein, instance badhao |
| Presence aur timeouts memory mein | Redis + `@socket.io/redis-adapter`, presence Redis mein |
| `express-rate-limit` memory store (restart par reset) | Redis store |
| Atlas M0 free (512 MB) | Real users se pehle upgrade, backup ke liye bhi (deployment.md) |
| Heatmap ek aggregation se | Zyada data ho to daily rollup collection |
| Sticky sessions ki zarurat nahi (ek instance) | Multiple instances par zaruri ya Redis adapter |

**Ek baat ka dhyan:** Socket.io ko ek se zyada instance par chalane ke liye Redis adapter chahiye, warna alag servers par baithe log ek dusre ke events nahi dekhenge. Isliye v1 mein single instance hi rakho.

Indexes upar model sections mein hain. Har list query par limit (max 50) aur cursor pagination lagao.
