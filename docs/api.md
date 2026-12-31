# FocusNest: API

Version 0.1 | 26 Nov 2026
Related docs: architecture.md (models, timer, socket flow), rule.md (error codes, limits), security-risk.md

Base URL: `/api/v1`
Socket.io: same server, path `/socket.io`

---

## 1. Conventions

### Auth

- Protected endpoints par header: `Authorization: Bearer <accessToken>`
- Access token 15 min ka. Refresh token 7 din ka, httpOnly cookie `fn_refresh` (path `/api/v1/auth`)
- Auth column: **No** = public, **Yes** = login chahiye, **Member** = us room ka member, **Owner** = us room ka owner

### Response shape

```json
{ "success": true, "data": { } }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "email", "message": "..." }] } }
```

Success ke saath `204 No Content` par body nahi hoti.

### Rate limit column

| Code | Matlab                                            |
| ---- | ------------------------------------------------- |
| G    | Global (100 / 15 min per IP, abhi decided number) |
| A    | Auth limiter (10 / 15 min)                        |
| J    | Join-by-code limiter (20 / 15 min, recommended)   |
| AI   | AI burst (3 / min) + daily limit (plan se)        |

Har endpoint par G lagta hai. Neeche sirf extra limiter likha hai.

### Common errors (har endpoint par ho sakte hain)

`400 VALIDATION_ERROR`, `401 UNAUTHORIZED` / `TOKEN_EXPIRED`, `429 RATE_LIMITED`, `500 INTERNAL_ERROR`. Poori list rule.md mein.

### Pagination

Lists mein `?limit=20&cursor=<id>`. Default 20, max 50. Response: `{ "items": [], "nextCursor": "..." | null }`.

### IDs, time

IDs Mongo ObjectId strings. Time ISO string (`2026-11-26T10:30:00.000Z`). Timer ke fields epoch milliseconds mein (`startedAt`, `serverNow`).

### Shapes

**User** (public): `{ id, name, username, email, plan, dailyGoalMin, settings: { showInLeaderboard, theme }, stats: { currentStreak, longestStreak }, onboarding: { step }, profile: { role, institutionName, classLevel, course, year, purposes }, cooldownUntil, createdAt }`

**Member**: `{ userId, name, role: "owner"|"member", subject, joinedAt }`

**Timer**: `{ status: "idle"|"running"|"paused", phase: "focus"|"break", startedAt, durationMs, remainingMs, phaseTotalMs, cycle }`

**Room**: `{ id, name, code, visibility: "public"|"private", joinPolicy: "open"|"approval", ownerId, settings: { focusMin, breakMin }, status, memberCount, timer, createdAt }`

**Doubt**: `{ id, roomId, author: { id, name }, title, subject, attachment, status, solvedBy, acceptedReplyId, replies: [{ id, author, body, createdAt }], aiAnswer: { text, provider, createdAt, votes: { right, wrong }, myVote, checkedBy } | null, createdAt }`

**Note**: `{ id, kind: "note"|"link", title, body, url, linkType, subject, roomId, sourceDoubtId, addedBy, updatedAt }`

---

## 2. REST: Health

### GET /health

Auth: No. Rate limit: G se bahar (monitor ke liye).

200: `{ "success": true, "data": { "status": "ok", "time": 1764151800000 } }`

---

## 3. REST: Auth

### POST /auth/signup

Auth: No. Limiter: A.

Request:

```json
{
  "name": "Mohd Rizwan",
  "username": "rizwan_dev",
  "email": "rizwan@college.edu",
  "password": "min 8 chars",
  "confirmPassword": "same as password",
  "securityQuestionId": "first-school",
  "securityAnswer": "...",
  "humanToken": "<Cloudflare Turnstile token>"
}
```

Rules: name 2 se 50, username 3 se 20 (`a-z 0-9 _`, lowercase, unique), email valid (lowercase), password 8 se 72 bytes, `confirmPassword` same (server bhi check karta hai), `securityQuestionId` config ki list se, `securityAnswer` 2 se 60 chars, `humanToken` server par Turnstile se verify. Terms ab onboarding ke aakhri step mein accept hoti hain.

Response mein `user.onboarding.step = "role"`.

201: `{ "user": User, "accessToken": "..." }` aur `Set-Cookie: fn_refresh=...`

Errors: `400 VALIDATION_ERROR`, `400 HUMAN_CHECK_FAILED`, `409 EMAIL_TAKEN`, `409 USERNAME_TAKEN`.

### POST /auth/login

Auth: No. Limiter: A.

Request: `{ "identifier": "email ya username", "password": "..." }`

200: `{ "user": User, "accessToken": "..." }` aur cookie.

Errors: `401 INVALID_CREDENTIALS` (email galat ya password galat, message ek hi: "Wrong email or password").

### POST /auth/refresh

Auth: cookie. Body nahi.

200: `{ "user": User, "accessToken": "..." }`, nayi refresh cookie (rotation, purani revoke).

Errors: `401 REFRESH_INVALID` (cookie nahi, expired, revoked). Agar revoked token dobara use hua (reuse) to us user ki poori token family revoke (authentication-security.md).

### POST /auth/logout

Auth: cookie. 204. Cookie clear aur token revoke. Cookie na ho tab bhi 204.

### GET /auth/username-available

Auth: No. Limiter: A. Query `?u=rizwan_dev`. 200: `{ "available": true }`. Signup form mein live check ke liye.

### POST /auth/recovery/question

Auth: No. Limiter: A. Request: `{ "identifier": "email ya username" }`. 200: `{ "questionId": "first-school", "question": "Mera pehla school kaunsa tha?" }`. Account na ho to bhi 200 aur ek fixed decoy question (taaki pata na chale account hai ya nahi).

### POST /auth/recovery/reset

Auth: No. Limiter: A (strict: 5 attempts / 15 min per identifier + IP). Request: `{ "identifier": "...", "answer": "...", "newPassword": "..." }`. 200. Sab refresh tokens revoke.

Errors: `400 VALIDATION_ERROR`, `401 RECOVERY_FAILED` (galat answer ya account nahi, ek hi message).

Email se reset (token link) v1.1 mein, email provider tay hone par.

---

## 4. REST: Users

### GET /users/me

Auth: Yes.

200:

```json
{
  "user": {},
  "limits": { "plan": "free", "aiPerDay": 5, "activeRooms": 3, "notes": 50 },
  "usage": { "aiToday": 3, "activeRooms": 2, "notes": 12 }
}
```

Dashboard ka "AI answers today: 3 of 5 used" yahin se.

### PATCH /users/me

Auth: Yes. Request (sab optional): `{ "name": "...", "dailyGoalMin": 120, "settings": { "showInLeaderboard": true, "theme": "system" } }`

Rules: `dailyGoalMin` 30 se 480. Email, plan, stats is endpoint se nahi badalte. 200: `{ "user": User }`.

### DELETE /users/me

Auth: Yes. Request: `{ "password": "..." }`. 204.

Kya hota hai: User, RefreshTokens, Notes, Sessions, AiUsage delete. Rooms jinke owner the: ownership transfer ya room close. Doubts aur replies mein author "Deleted user" ho jata hai. Errors: `401 INVALID_CREDENTIALS`.

### PATCH /users/me/onboarding

Auth: Yes. Har call ek step save karti hai. User wapas aaye to `user.onboarding.step` se wahin se shuru.

Request, step `role`: `{ "step": "role", "role": "college" }`. `role`: `school` | `college` | `institute`. v1 mein `school` par `403 SCHOOL_NOT_SUPPORTED_YET`.

Request, step `details`:

```json
{
  "step": "details",
  "institutionName": "ABC College",
  "course": "B.Com",
  "year": "2",
  "dateOfBirth": "2004-03-14",
  "purposes": ["exam-prep", "placement"]
}
```

Rules: institutionName 2 se 100, course 2 se 60, `purposes` 1 se 4 (`exam-prep`, `skills`, `placement`, `other`), dateOfBirth valid date. **18 se kam:** `403 UNDERAGE` aur account turant delete (v1).

Request, step `terms`: `{ "step": "terms", "acceptTerms": true, "termsVersion": "2026-11" }`. `onboarding.step` = `"done"`.

200: `{ "user": User }`. Errors: `400 VALIDATION_ERROR`.

Onboarding poora hone se pehle rooms, doubts, notes, stats ke endpoints `403 ONBOARDING_REQUIRED` dete hain.

### PATCH /users/me/password (v1.1, planned)

---

## 5. REST: Rooms

### POST /rooms

Auth: Yes.

Request:

```json
{
  "name": "DSA Grind",
  "visibility": "private",
  "joinPolicy": "approval",
  "timer": { "focusMin": 25, "breakMin": 5 }
}
```

Rules: name 3 se 40, visibility `public`|`private`, joinPolicy `open`|`approval` (default `open`), focusMin 5 se 120, breakMin 1 se 30. **Agar focusMin 60 ya usse zyada ho to breakMin kam se kam 5** (`400 VALIDATION_ERROR`).

201: `{ "room": Room }` (owner pehla member, 6-digit code mila).

Errors: `403 PLAN_LIMIT_REACHED` (3 active rooms ho chuke).

### GET /rooms

Auth: Yes. Mere active rooms.

200: `{ "items": [Room + { "live": { "online": 3, "onBreak": 1 } }] }`

### GET /rooms/public

Auth: Yes. Public active rooms (jinmein jagah hai), `lastActivityAt` se sorted. Pagination.

200: `{ "items": [Room], "nextCursor": null }`. Public room ka `code` list mein aata hai (public ka matlab hi yahi hai). "Join" button isi code se `POST /rooms/join` call karta hai. Private rooms is list mein kabhi nahi aate.

### POST /rooms/join

Auth: Yes. Limiter: J.

Request: `{ "code": "482916" }` (6 digits).

**200** (room `open` hai aur user banned nahi): `{ "status": "joined", "room": Room }`. Pehle se member ho to bhi 200 (idempotent).

**202** (room `approval` hai, ya user ko pehle hataya gaya tha): `{ "status": "pending", "requestId": "...", "expiresAt": 1764152400000 }`. Owner ko request jati hai, 10 min mein expire.

Errors: `404 ROOM_NOT_FOUND` (galat ya band code, dono ke liye ek hi jawab), `403 ROOM_FULL`, `403 PLAN_LIMIT_REACHED`, `403 COOLDOWN_ACTIVE` (presence check ki cooldown), `409 JOIN_REQUEST_PENDING` (is room mein request pehle se pending), `429 RATE_LIMITED` (user ki 5 pending ya room ki 20 pending se zyada).

### GET /rooms/:roomId

Auth: Member.

200: `{ "room": Room, "members": [Member + { "state": "focusing"|"break"|"offline" }], "serverNow": 1764151800000 }`. Timer lazily resolve hota hai (architecture.md).

Errors: `404 ROOM_NOT_FOUND`, `403 NOT_ROOM_MEMBER`.

### PATCH /rooms/:roomId

Auth: Owner. Request (optional): `{ "name": "...", "visibility": "...", "joinPolicy": "open|approval", "timer": { "focusMin": 50, "breakMin": 10 } }`. `timer` sirf jab timer `idle` ho (warna `409 TIMER_BUSY`).

200: `{ "room": Room }`. Socket: `room-updated`.

### PATCH /rooms/:roomId/me

Auth: Member. Request: `{ "subject": "React" }` (DSA, React, Node, JavaScript, Other). 200: `{ "member": Member }`. Socket: `presence-update`.

### POST /rooms/:roomId/leave

Auth: Member. 204. Owner chhode to ownership sabse purane member ko, koi na bacha to room close. Socket: `member-left`, `owner-changed` ya `room-closed`.

### DELETE /rooms/:roomId/members/:userId

Auth: Owner. 204. Member room se hata, **ban list mein jata hai** aur room ka **code naya ban jata hai** (purana code aur invite link band). Khud ko remove nahi kar sakta (`leave` use karo): `400 VALIDATION_ERROR`. Hataya hua user seedha join nahi kar sakta, sirf `POST /rooms/join` se request (`wasRemoved: true`) bhej sakta hai. Socket: `member-removed` (us user ko `user:<id>` par), `member-left` aur `room-updated` (naya code) baaki ko.

### DELETE /rooms/:roomId

Auth: Owner. 204. Room `closed`, code free. Socket: `room-closed`.

### GET /rooms/:roomId/join-requests

Auth: Owner. Pending requests. 200: `{ "items": [{ "id", "user": { "id", "name", "username", "role", "institutionName" }, "wasRemoved", "createdAt", "expiresAt" }] }`.

### POST /rooms/:roomId/join-requests/:requestId/accept

Auth: Owner. 200: `{ "member": Member }`. User ko banned list se hata deta hai. Errors: `403 ROOM_FULL`, `403 PLAN_LIMIT_REACHED` (requester ka), `404 JOIN_REQUEST_NOT_FOUND` (expire ya pehle decide ho chuki). Socket: `join-request-decided` requester ko, `member-joined` baaki ko.

### POST /rooms/:roomId/join-requests/:requestId/decline

Auth: Owner. 204. Socket: `join-request-decided` requester ko.

### DELETE /join-requests/:requestId

Auth: Requester. 204. Apni pending request wapas lena.

### POST /rooms/:roomId/code/regenerate

Auth: Owner. 200: `{ "code": "731904" }`. Purana code band. Socket: `room-updated`.

### GET /rooms/:roomId/messages

Auth: Member. `?limit=50&before=<messageId>`. 200: `{ "items": [{ "id", "author": { "id", "name" }, "body", "createdAt" }], "nextCursor" }` (naye se purane). Room mein maximum aakhri 100 messages hi hote hain (purane auto delete).

---

## 6. REST: Doubts

### GET /rooms/:roomId/doubts

Auth: Member. Query: `status=open|solved`, `subject=DSA`, `limit`, `cursor`. 200: `{ "items": [Doubt], "nextCursor", "counts": { "open": 2, "solved": 5 } }`.

### GET /doubts

Auth: Yes. Mere sab rooms ke doubts. Wahi query. Dashboard ke "Doubts" page ke liye.

### POST /rooms/:roomId/doubts

Auth: Member. Limiter: AI (sirf `useAi: true` hone par).

Request:

```json
{
  "title": "Why does useEffect cleanup run twice?",
  "subject": "React",
  "attachment": { "type": "code", "value": "useEffect(() => { ... })" },
  "useAi": true
}
```

Rules: title 5 se 150, subject enum, attachment optional (code max 3000 chars, link sirf http/https), `useAi` default true.

201:

```json
{ "doubt": Doubt, "ai": { "status": "generated", "remainingToday": 2 } }
```

`ai.status`: `generated` | `skipped` (useAi false) | `limit_reached` | `unavailable`. **Doubt har haal mein post hota hai**, AI fail ho to bhi.

Socket: `doubt-created`.

### GET /doubts/:doubtId

Auth: Member (us doubt ke room ka). 200: `{ "doubt": Doubt }`. Errors: `404 NOT_FOUND`.

### POST /doubts/:doubtId/replies

Auth: Member. Request: `{ "body": "..." }` (1 se 1000). 201: `{ "doubt": Doubt }`. Max 50 replies: `409 CONFLICT`. Socket: `doubt-updated`.

### POST /doubts/:doubtId/ai

Auth: Member. Limiter: AI. Body nahi. Pehle se AI jawab hai to `409 AI_ALREADY_ANSWERED`.

201: `{ "doubt": Doubt, "remainingToday": 2 }`.

Errors: `429 AI_LIMIT_REACHED`, `503 AI_UNAVAILABLE` (is case mein count wapas). Socket: `doubt-updated`.

### PUT /doubts/:doubtId/ai/vote

Auth: Member. Request: `{ "vote": "right" }` ya `"wrong"`. Ek user ka ek hi vote (dobara bhejne par badal jata hai). 200: `{ "doubt": Doubt }`. Errors: `404 NOT_FOUND` (AI jawab nahi hai). Socket: `doubt-updated`.

### PATCH /doubts/:doubtId

Auth: Doubt ka author ya room Owner. Request: `{ "status": "solved", "acceptedReplyId": "..." }` (acceptedReplyId optional) ya `{ "status": "open" }`. 200: `{ "doubt": Doubt }`. Errors: `403 FORBIDDEN`. Socket: `doubt-updated`.

### DELETE /doubts/:doubtId

Auth: Author ya room Owner. 204.

---

## 7. REST: Notes aur study library

### GET /notes

Auth: Yes. Query: `kind=note|link`, `subject`, `q` (search), `roomId` (us room ki shared items), `limit`, `cursor`.

Bina `roomId` ke: sirf apne items. `roomId` ke saath: room ke members ko us room ke shared items dikhte hain. 200: `{ "items": [Note], "nextCursor" }`.

### POST /notes

Auth: Yes.

Request (note):

```json
{
  "kind": "note",
  "title": "useEffect cleanup",
  "body": "...",
  "subject": "React",
  "sourceDoubtId": "..."
}
```

Request (link):

```json
{
  "kind": "link",
  "title": "Redux Toolkit crash course",
  "url": "https://...",
  "subject": "React",
  "roomId": "..."
}
```

Rules: title 1 se 100, body max 5000, `url` zaruri (link ke liye), sirf http/https, `roomId` ke liye user us room ka member ho.

201: `{ "note": Note }`. Errors: `403 PLAN_LIMIT_REACHED` (free: 50 items, note + link dono ginti mein).

### GET /notes/:id

Auth: Owner ya (agar `roomId` set hai) us room ka member. 200: `{ "note": Note }`.

### PATCH /notes/:id

Auth: Owner (jisne banaya). Request: koi bhi allowed fields. 200: `{ "note": Note }`.

### DELETE /notes/:id

Auth: Owner. 204.

---

## 8. REST: Stats

Sab Auth: Yes. `range=week|month|year` (default week). Din aur hafte user ke `timezone` (default IST) ke hisaab se. Hafta Monday se shuru.

### GET /stats/overview

200:

```json
{
  "range": "week",
  "totalFocusMs": 224400000,
  "sessions": 48,
  "currentStreak": 6,
  "longestStreak": 9,
  "bestTime": { "startHour": 21, "endHour": 23 },
  "today": { "focusMs": 8100000, "goalMin": 120 },
  "byDay": [{ "day": "2026-11-20", "focusMs": 5400000 }]
}
```

`sessions` = poore hue pomodoros. `bestTime` `byHour` se (sabse zyada focus wali 2-ghante ki window). `byDay` dashboard ke bar chart ke liye (week: 7 entries).

### GET /stats/heatmap

`?weeks=14` (max 52). 200: `{ "days": [{ "day": "2026-11-26", "focusMs": 4500000, "level": 0 }] }`. `level` 0 se 3 (khaali, kam, theek, zyada). Cutoff server tay karta hai.

### GET /stats/subjects

200: `{ "items": [{ "subject": "DSA", "focusMs": 21600000 }] }`.

### GET /stats/leaderboard

`?roomId=<id>&range=week`. Auth: us room ka Member. 200: `{ "items": [{ "rank": 1, "userId", "name", "focusMs", "isMe": false }] }`. Jin users ne `showInLeaderboard` off kiya hai wo nahi aate (khud ko hamesha apni row dikhti hai).

---

## 9. Socket.io events

### Connection

```js
io(SOCKET_URL, { auth: { token: accessToken }, withCredentials: true });
```

Handshake par JWT verify. Galat ya expired token par connect reject (`connect_error`, message `UNAUTHORIZED`). Max payload 10 KB. Rooms ke naam: `room:<roomId>`. Har user apne personal `user:<userId>` room mein bhi hota hai.

**Ack format** (client to server events, callback ke saath):

```js
{ ok: true, data: { ... } }
{ ok: false, error: { code: "NOT_ROOM_OWNER", message: "..." } }
```

### Client to Server

| Event          | Payload                                             | Kaun              | Ack data                              | Errors                                                                                                        |
| -------------- | --------------------------------------------------- | ----------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `time-sync`    | none                                                | Koi bhi connected | `{ serverNow }`                       |                                                                                                               |
| `join-room`    | `{ roomId }`                                        | Member            | `{ room, members, timer, serverNow }` | `NOT_ROOM_MEMBER`, `ROOM_NOT_FOUND`                                                                           |
| `leave-room`   | `{ roomId }`                                        | Member            | `{}`                                  |                                                                                                               |
| `timer-start`  | `{ roomId }`                                        | Owner             | `{ timer, serverNow }`                | `NOT_ROOM_OWNER`, `TIMER_BAD_STATE` (idle nahi hai)                                                           |
| `timer-pause`  | `{ roomId }`                                        | Owner             | `{ timer, serverNow }`                | `NOT_ROOM_OWNER`, `TIMER_BAD_STATE` (running nahi)                                                            |
| `timer-resume` | `{ roomId }`                                        | Owner             | `{ timer, serverNow }`                | `NOT_ROOM_OWNER`, `TIMER_BAD_STATE` (paused nahi)                                                             |
| `timer-reset`  | `{ roomId }`                                        | Owner             | `{ timer, serverNow }`                | `NOT_ROOM_OWNER`                                                                                              |
| `presence-set` | `{ roomId, state?: "focusing"\|"break", subject? }` | Member            | `{}`                                  | `NOT_ROOM_MEMBER`                                                                                             |
| `chat-message` | `{ roomId, body, clientId }`                        | Member            | `{ message }`                         | `NOT_ROOM_MEMBER`, `VALIDATION_ERROR`, `CHAT_TOO_FAST` (1 sec gap), `CHAT_SLOW_MODE` (spam ke baad 4 sec gap) |
| `presence-ack` | `{ roomId, checkId? }`                              | Member            | `{}`                                  | `NOT_ROOM_MEMBER`. `checkId` na ho to inactive se wapas aana                                                  |

`clientId` client ka banaya random id hai, taaki client apna bheja message dobara na jode (duplicate se bachne ke liye).

### Server to Client

| Event                  | Payload                                                 | Kab                                                                               |
| ---------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `member-joined`        | `{ roomId, member }`                                    | Koi room join kare (pehla socket)                                                 |
| `member-left`          | `{ roomId, userId }`                                    | Leave, remove, ya last socket disconnect                                          |
| `presence-update`      | `{ roomId, userId, state, subject }`                    | State ya subject badle                                                            |
| `timer-update`         | `{ roomId, timer, serverNow }`                          | Start, pause, resume, reset                                                       |
| `timer-phase-ended`    | `{ roomId, endedPhase, nextPhase, timer, serverNow }`   | Phase khatam. Client toast / awaaz                                                |
| `chat-message`         | `{ roomId, message }`                                   | Naya message. `message = { id, author: { id, name }, body, createdAt, clientId }` |
| `doubt-created`        | `{ roomId, doubt }`                                     | REST se doubt bana                                                                |
| `doubt-updated`        | `{ roomId, doubt }`                                     | Reply, AI jawab, vote, status                                                     |
| `room-updated`         | `{ room }`                                              | Rename, visibility, timer settings                                                |
| `owner-changed`        | `{ roomId, ownerId }`                                   | Owner ne leave kiya                                                               |
| `room-closed`          | `{ roomId }`                                            | Room band                                                                         |
| `member-removed`       | `{ roomId, reason: "removed"\|"inactive" }`             | Sirf us user ko (`user:<id>` par). Client room se bahar                           |
| `presence-check`       | `{ roomId, checkId, expiresAt }`                        | Focusing members ko (60 min+ timer). Client popup dikhata hai, 15 sec             |
| `member-inactive`      | `{ roomId, userId }`                                    | Sirf owner ko, jab koi check miss kare                                            |
| `join-request-created` | `{ roomId, request }`                                   | Owner ko (`user:<ownerId>`)                                                       |
| `join-request-decided` | `{ roomId, requestId, status: "accepted"\|"declined" }` | Requester ko (`user:<id>`)                                                        |
| `server-error`         | `{ code, message }`                                     | Server ki taraf se aaya error (jaise rate limit)                                  |

### Typical flow

```
client                          server
  |-- time-sync ------------------>|   // offset nikalna
  |<-- ack { serverNow } ----------|
  |-- join-room { roomId } ------->|
  |<-- ack { room, members, timer, serverNow }
  |<-- timer-update (jab owner start kare)
  |<-- chat-message
  |-- chat-message { body } ------>|
  |<-- ack { message }             |
```

Reconnect par client phir se `join-room` bhejta hai (state wapas aa jaati hai).

---

## 10. Status codes ka saar

| Code | Kab                                         |
| ---- | ------------------------------------------- |
| 200  | OK                                          |
| 201  | Bana (signup, room, doubt, note, reply, AI) |
| 204  | Kaam hua, body nahi (delete, logout, leave) |
| 400  | Validation                                  |
| 401  | Login nahi / token galat                    |
| 403  | Permission ya plan limit                    |
| 404  | Mila nahi                                   |
| 409  | Conflict (email taken, timer busy)          |
| 429  | Rate limit                                  |
| 503  | AI provider band                            |
| 500  | Server error                                |

## 11. Doc consistency ke liye notes

- Models ke naam aur fields architecture.md ke saath match hain (Room.timer, Doubt.aiAnswer, Note.kind, Session)
- Error codes `rule.md` ke table mein hain. Naya code yahan aaye to wahan bhi jodo
- Plan limits `config/limits.js` se: `PLAN_LIMIT_REACHED` aur `AI_LIMIT_REACHED`
- Jab endpoint badle to `testing.md` ke test cases bhi dekho
