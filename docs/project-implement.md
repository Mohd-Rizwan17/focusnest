# FocusNest: Project Implement (shuru se kaise banana hai)

Version 0.2 | 28 Nov 2026
Related docs: phases.md (phase aur done ki shart), folder-file-structure.md, env-example.md, feature-development.md, rule.md

Ye step-by-step guide hai: zero se pehla chalta hua version tak. Har phase ki "done" ki shart `phases.md` mein hai. Yahan **commands aur kaam ka order** hai.

> **TypeScript (D-15).** Asli, chalta hua Phase 0 code `focusnest/` folder mein hai. Neeche ke commands usi ke hisaab se hain, file extensions `.ts` / `.tsx` padho.

---

## 0. Zaruri cheezein

- Node.js LTS (22 ya 24), npm, Git
- VS Code, Postman, MongoDB Compass
- Accounts: GitHub, MongoDB Atlas, Render, Vercel, Cloudflare (Turnstile)
- AI provider ka account (Phase 5 se pehle)

## 1. Phase 0: Setup

### Repo

```bash
mkdir focusnest && cd focusnest
git init
mkdir docs
# docs/ mein saari 20 files rakho
```

Root `.gitignore`:
```
node_modules
dist
coverage
.env
.env.*
!.env.example
.DS_Store
```

### Server

```bash
mkdir server && cd server
npm init -y
npm i express mongoose cors helmet express-rate-limit cookie-parser socket.io jsonwebtoken bcrypt zod dotenv pino
npm i -D vitest supertest mongodb-memory-server socket.io-client eslint prettier nodemon
```

`package.json` mein:
```json
{
  "type": "module",
  "engines": { "node": ">=22" },
  "scripts": {
    "dev": "nodemon src/server.js",
    "start": "node src/server.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint src tests"
  }
}
```

Pehle ye files banao (folder-file-structure.md ke hisaab se):
1. `config/env.js` (env-example.md ka Zod schema), `config/db.js`, `config/limits.js`
2. `utils/ApiError.js`, `middleware/error.js`, `middleware/notFound.js`
3. `app.js`: `helmet`, `cors` (allowlist), `express.json({ limit: "100kb" })`, `cookie-parser`, `trust proxy`, `GET /api/v1/health`, error middleware
4. `server.js`: DB connect, `http.createServer(app)`, listen

**Express 5:** rejected promises khud error middleware tak jaate hain, `asyncHandler` nahi chahiye. Express 4 par ho to `asyncHandler` lagao.

### Client

```bash
cd .. 
npm create vite@latest client -- --template react
cd client
npm i react-router-dom @reduxjs/toolkit react-redux axios socket.io-client react-hook-form react-hot-toast lucide-react
npm i tailwindcss @tailwindcss/vite
npm i -D vitest @testing-library/react @testing-library/jest-dom jsdom eslint prettier
```

- `vite.config.js` mein Tailwind plugin aur Vitest (`environment: "jsdom"`)
- `src/styles/index.css`: `@import "tailwindcss";`, design.md ke CSS variables, fonts (Inter, JetBrains Mono)
- `src/lib/axios.js`: base URL `VITE_API_URL`, `withCredentials: true`
- `src/app/AppRoutes.jsx`: `createBrowserRouter` + `RouterProvider`, `MainLayout` wrapper `"/"`, index `Home`, catch-all `"*"` `NotFound`
- `vercel.json` (SPA rewrite)

### Phase 0 ka check

- `npm run dev` dono mein chalta hai, client `/health` ko bulakar "ok" dikhata hai
- `.env` git mein nahi, `.env.example` mein sab naam
- Galat env par server saaf error ke saath ruke

## 2. Phase 1: Auth + onboarding + pehla deploy

Order:
1. **Models:** `User` (username, security fields, onboarding, profile), `RefreshToken`
2. **Validators:** signup, login, onboarding steps, recovery
3. **Services:** `auth.service.js` (signup, login, refresh rotation, logout, recovery), `onboarding.service.js`, `turnstile.service.js`
4. **Routes + controllers:** `auth.routes.js`, `users.routes.js` (`/users/me`, `/users/me/onboarding`)
5. **Middleware:** `auth.middleware.js`, `onboarding.middleware.js`, auth limiter
6. **Tests:** auth, refresh reuse, onboarding, underage (testing.md)
7. **Client:** `authSlice`, `authApi`, Axios interceptor (401 refresh), `ProtectedRoute` (onboarding redirect), Login, Signup, Onboarding pages, NotFound
8. **Deploy (chhota):** Atlas, Render, Vercel. Cookie env, iPhone Safari test (deployment.md)

**Pehla chalta tukda (vertical slice):** signup se login se `/users/me` tak poora chalao, tabhi baaki auth jodo.

## 3. Phase 2: Rooms aur synced timer

1. Models: `Room`, `Session`, `JoinRequest`
2. `utils/timer.utils.js` (`getRemainingMs`, `resolveTimer`) **pehle** aur uske unit tests
3. `room.service.js`: create, join (open/approval), leave, remove (ban + code change), regenerate code, plan limits
4. `joinRequest.service.js` aur routes
5. Socket: `sockets/index.js` (handshake auth), `room.handlers.js` (`join-room`, `time-sync`), presence map
6. `timer.service.js`: start/pause/resume/reset (owner), phase end, boot par rehydrate
7. `session.service.js`: checkpoint
8. Client: `lib/socket.js`, `useSocket`, `useServerTime`, `TimerRing`, Rooms, CreateRoomModal, Room page, JoinByCode, join request UI
9. `presenceCheck.service.js` aur popup (timer chalne ke baad, last mein)
10. Tests: do clients ka timer, owner-only, join request, ban

## 4. Phase 3 se 9 (chhota)

| Phase | Kya | Pehle kya |
|---|---|---|
| 3 Chat | `Message`, `chat.service.js` (gap, spam, rolling 100), `chat-message` event, ChatPanel | Validator aur limiter |
| 4 Doubts | `Doubt`, service, routes, DoubtCard, AskDoubtForm | Link/code validation |
| 5 AI | `AiUsage`, `ai.service.js` (provider abstract), limits, AiAnswerBox | Provider tay, key sirf `.env` |
| 6 Notes + stats | `Note`, `stats.service.js`, Heatmap, Leaderboard, Profile | Streak logic aur tests |
| 7 Polish | Landing, GreetingSky, mobile 3-dot menu, skeletons, toasts, Terms/Privacy, Dino message | Accessibility pass |
| 8 Testing/QA | testing.md ki Must-have list aur manual QA | CI (GitHub Actions) |
| 9 Deploy | deployment.md ka checklist, backup, monitor | Rate limit numbers final |

Har feature `feature-development.md` ke order se.

## 5. Roz ka kaam ka tareeka

1. `memory.md` padho (kahan the, agla step)
2. Phase aur feature chuno, `feature-development.md` ka order
3. Chhota kaam, chhota commit
4. Test chalao (`npm test` dono jagah)
5. Do tabs mein manual check (timer/chat jaise live cheezon ke liye)
6. Docs badle ho to update
7. `memory.md` mein session log

## 6. Aam rukavatein

| Dikkat | Kya karo |
|---|---|
| Atlas connect nahi | URI, password encode, Network Access `0.0.0.0/0` |
| CORS error | `CLIENT_URL` exact (https, bina slash), `withCredentials` |
| Cookie nahi set | Local par `COOKIE_SECURE=false`, `sameSite=lax` |
| Socket connect nahi | Token, `VITE_SOCKET_URL`, server CORS |
| Tailwind classes nahi lag rahi | `index.css` import, Vite plugin |
| Kahin atak gaye | debugging.md |

## 7. "Pehla version chal gaya" ka matlab

Do dost alag laptops par: signup, onboarding, room banana, code se join (ya request), owner timer start kare, dono mein 1 sec ke andar timer chale, chat chale, doubt post ho, AI jawab "not verified" ke saath aaye, stats mein focus dikhe. Ye live URL par chale, iPhone Safari par bhi.
