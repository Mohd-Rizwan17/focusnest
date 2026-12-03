# FocusNest: Database

Version 0.2 | 28 Nov 2026
Related docs: architecture.md (model fields), api.md, security-risk.md, deployment.md

Models ke fields `architecture.md` mein hain. Ye doc batata hai ki unka aapas ka rishta kya hai, indexes kaun se chahiye, kaun si queries kaise likhni hain, data kab delete hota hai, aur backup kaise lena hai.

---

## 1. Collections ka naksha

```
User ──< RefreshToken            (user ke tokens)
User ──< Session >── Room         (user ka ek room mein ek din ka focus)
User ──< AiUsage                  (din ka AI count)
User ──< Note >── Room (optional) (note/link, room ke saath share ho sakta hai)
User ──< Message >── Room         (chat, max 100 per room)
User ──< JoinRequest >── Room     (pending request)
Room ──< Doubt >── User (author)  (replies, aiAnswer doubt ke andar)
Room.members[]  -> User           (role, subject, joinedAt)
Room.bannedUserIds[] -> User
```

| Collection | Ek document kya hai | Approx size / user |
|---|---|---|
| User | Ek insaan | 1 |
| Room | Ek study room (members aur timer andar) | Kam |
| Session | Ek user, ek room, ek din, ek subject | Roz 1 se 3 |
| Doubt | Ek sawaal (replies aur AI jawab andar) | Kam |
| Note | Ek note ya link | Max 50 (free) |
| Message | Ek chat message | Room ke 100 tak |
| JoinRequest | Ek pending request | 10 min ke liye |
| AiUsage | User ka us din ka count | Roz 1 |
| RefreshToken | Ek login ka token | Ek se kuch |

**Kyun embed kiya, alag collection nahi:** members, replies, aiAnswer votes chhote aur capped hain (members max 12, replies max 50), aur hamesha parent ke saath padhe jaate hain. Isliye andar rakhe. Messages aur Sessions zyada bante hain, isliye alag.

## 2. Indexes

| Collection | Index | Kyun |
|---|---|---|
| User | `{ email: 1 }` unique | Login |
| User | `{ username: 1 }` unique | Login, username check |
| Room | `{ code: 1 }` unique, partial `status: "active"` | Code se join. Close hone par code free |
| Room | `{ "members.userId": 1, status: 1 }` | "Mere rooms", active room count |
| Room | `{ visibility: 1, status: 1, lastActivityAt: -1 }` | Public rooms list |
| Session | `{ userId: 1, roomId: 1, day: 1, subject: 1 }` unique | Upsert, duplicate nahi |
| Session | `{ userId: 1, day: 1 }` | Stats, streak, heatmap |
| Session | `{ roomId: 1, day: 1 }` | Leaderboard |
| Doubt | `{ roomId: 1, status: 1, createdAt: -1 }` | Doubt board |
| Doubt | `{ authorId: 1 }` | Mere doubts, account delete |
| Note | `{ ownerId: 1, updatedAt: -1 }` | Mere notes |
| Note | `{ roomId: 1, kind: 1 }` | Room ki study library |
| Note | text index `title`, `body` | Search |
| Message | `{ roomId: 1, createdAt: -1 }` | Chat history, rolling cap |
| Message | TTL `createdAt`, 14 din | Purane messages auto delete |
| JoinRequest | `{ roomId: 1, userId: 1 }` unique partial `status: "pending"` | Ek room mein ek hi pending |
| JoinRequest | `{ roomId: 1, status: 1 }`, `{ userId: 1, status: 1 }` | Owner ki list, user ki limit |
| JoinRequest | TTL `expiresAt` | 10 min baad auto delete |
| AiUsage | `{ userId: 1, day: 1 }` unique | Atomic count |
| AiUsage | TTL `expiresAt` (30 din) | Safai |
| RefreshToken | `{ tokenHash: 1 }`, `{ userId: 1 }`, `{ family: 1 }` | Rotation, reuse detection |
| RefreshToken | TTL `expiresAt` | Expire |

Rule: naya query likhne se pehle dekho uska index hai ya nahi. Compass mein "Explain plan" se check karo (`COLLSCAN` nahi dikhna chahiye).

## 3. Zaruri queries

### Din ka hisaab (IST)

Session ka `day` user ke timezone se `"YYYY-MM-DD"` string hai. Server par ek helper: `getDay(date, tz)` (`utils/time.js`). Hafta Monday se shuru.

### Focus checkpoint (Session upsert)

```js
await Session.updateOne(
  { userId, roomId, day, subject },
  { $inc: { focusMs: ms, [`byHour.${hour}`]: ms } },
  { upsert: true }
);
```
Agar checkpoint do ghanton ke beech ho to ms ko ghante ki seema par split karo, har ghante ke liye alag `$inc`.

### AI daily limit (atomic)

```js
const doc = await AiUsage.findOneAndUpdate(
  { userId, day, count: { $lt: limit } },
  { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
  { upsert: true, new: true }
);
// doc null ya duplicate key (11000) aaye to limit poori. 11000 par ek baar retry
```

### Chat rolling cap

```js
const msg = await Message.create({ roomId, authorId, body });
const cut = await Message.findOne({ roomId }).sort({ createdAt: -1, _id: -1 }).skip(100).select("createdAt _id");
if (cut) await Message.deleteMany({ roomId, $or: [{ createdAt: { $lt: cut.createdAt } }, { createdAt: cut.createdAt, _id: { $lte: cut._id } }] });
```

### Active rooms ginti

```js
Room.countDocuments({ status: "active", "members.userId": userId });
```

### Streak (Session se)

`$group` by `day` with `$sum focusMs`, jin dino ka total `>= STREAK_MIN_MS` hai unki list banao, aaj (ya kal) se peeche consecutive din ginti karo. Roz poori ginti karne ke bajaye `User.stats` mein `currentStreak`, `longestStreak`, `lastStreakDay` update karo jab us din ka focus threshold cross kare.

### Heatmap (14 hafte)

```js
Session.aggregate([
  { $match: { userId, day: { $gte: startDay } } },
  { $group: { _id: "$day", focusMs: { $sum: "$focusMs" } } },
]);
```
`level` (0 se 3) server tay karta hai (jaise 0, <30 min, <90 min, 90+ min).

### Best time

Sab Sessions ke `byHour` ko hour-wise jodo, 24 ghante ka circular 2-ghante ka sabse zyada window chuno.

### Leaderboard (room ke members)

```js
Session.aggregate([
  { $match: { roomId, day: { $gte: weekStartDay } } },
  { $group: { _id: "$userId", focusMs: { $sum: "$focusMs" } } },
  { $sort: { focusMs: -1 } }, { $limit: 20 },
]);
```
Phir `showInLeaderboard: false` wale users hatao (apni row ko chhodkar).

### Subject stats

`$group` by `subject`, `$sum focusMs`.

## 4. Rules (data ke liye)

- `projection` se sirf zaruri fields lo. `passwordHash` aur `securityAnswerHash` `select: false`.
- `lean()` read-only queries par.
- Har list `limit` ke saath (max 50), cursor pagination.
- `mongoose.set("sanitizeFilter", true)` aur Zod se validated input. User ka object seedha filter mein nahi.
- Transaction abhi nahi. Jahan do collections badalte hain (jaise account delete) wahan order aur retry sochkar likho. Zarurat pade to Atlas replica set par transaction.
- ObjectId comparison `.equals()` ya `String()` se, `===` se nahi.
- Timestamps `timestamps: true`. Server time hi truth.
- Naam: collection plural (Mongoose khud karta hai), fields camelCase.
- Enum values ek jagah (`lib/constants.js` aur `server/config/`), kahin hardcode nahi.

## 5. Data ka lifecycle (kab kya delete hota hai)

| Data | Kab delete |
|---|---|
| Message | Room mein 100 se zyada hone par sabse purane, ya 14 din baad (TTL) |
| JoinRequest | 10 min baad (TTL), ya decide hone par status badal jata hai |
| AiUsage | 30 din baad (TTL) |
| RefreshToken | Expire hone par (TTL), logout par revoke |
| Room | `closed` hone par (soft). 14 din se purane aur khaali rooms auto close |
| Session, Note, Doubt | User account delete par (Doubt mein author "Deleted user") |

### Account delete (`DELETE /users/me`)

1. User ke RefreshTokens, Notes, Sessions, AiUsage, pending JoinRequests delete
2. Jin rooms ka owner hai: ownership sabse purane member ko, koi na ho to room close
3. Baaki rooms ke `members` se hatao
4. Doubts aur replies mein `authorId` null, UI par "Deleted user"
5. Messages ka `authorId` null (ya chat khud 100/14 din mein ud jayegi)
6. User document delete

Under-18 (`UNDERAGE`) par bhi yahi poora delete chalta hai.

## 6. Atlas settings

- Cluster M0 (shuru), region Mumbai. Real users se pehle paid tier (backup ke liye)
- Database user: sirf `readWrite` `focusnest` DB par
- Network access: Render free ke liye `0.0.0.0/0` (strong password), paid par fixed IP allowlist
- Alerts: storage 80%, connections, slow query

## 7. Backup aur restore

Atlas M0 mein continuous backup nahi hai. Tab tak:

```bash
# backup (env se URI, kabhi command history mein paste mat karo)
mongodump --uri="$MONGODB_URI" --out=./backup-$(date +%F)

# restore (alag test DB par pehle)
mongorestore --uri="$MONGODB_TEST_URI" ./backup-2026-11-28
```

- Hafte mein ek baar (ya roz) chalao, safe jagah rakho. Backup mein user data hai, to usse bhi secure rakho.
- **Ek baar restore karke dekho.** Jo backup kabhi restore nahi hua wo backup nahi.

## 8. Schema badalna (migration)

- Mongoose schema mein naya field default ke saath jodo, purane documents tutenge nahi.
- Field hatana ho to pehle code se padhna band karo, deploy karo, phir DB se hatao.
- Bade badlav (field ka rename, type) ke liye ek chhoti script `server/scripts/migrate-<naam>.js`, pehle test DB par chalao, phir backup lekar production.
- Naye unique index banane se pehle duplicates check karo, warna index fail hoga.
- Har badlav `memory.md` ke session log mein aur `architecture.md` ke model table mein.

## 9. Seed aur test data

- `server/scripts/seed.js`: demo users, ek room, kuch doubts (sirf dev DB par, production par kabhi nahi)
- Tests mein `mongodb-memory-server`, har test ke baad saaf (testing.md)
