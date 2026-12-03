# FocusNest: Folder aur File Structure

Version 0.2 | 28 Nov 2026
Related docs: architecture.md, rule.md (naming), project-implement.md, feature-development.md

Ye `architecture.md` ke folder structure ka poora aur update kiya hua version hai (join request, presence check, onboarding ke saath). **TypeScript:** neeche ke `.js` / `.jsx` naam asal mein `.ts` / `.tsx` hain.

---

## 1. Root

```
focusnest/
  client/                 React + Vite
  server/                 Express + Socket.io
  docs/                   Ye 20 docs
  .github/
    workflows/ci.yml      lint + test + audit
  .gitignore              .env, node_modules, dist, coverage
  README.md               Project ka intro (docs/README.md ka chhota roop)
```

Do alag projects (`client/`, `server/`), alag `package.json`. Root par workspace tool abhi nahi (kam complexity).

## 2. Client

```
client/
  public/
  src/
    app/
      store.js                     Redux store
      AppRoutes.jsx                createBrowserRouter + RouterProvider
    layouts/
      MainLayout.jsx               "/" ka wrapper, <Outlet />
      AppShell.jsx                 sidebar + topbar, mobile 3-dot glass menu
    pages/
      Home.jsx                     landing (index route)
      Login.jsx
      Signup.jsx                   step 1
      Onboarding.jsx               /onboarding (role, details, terms steps)
      Dashboard.jsx
      Rooms.jsx
      Room.jsx                     /rooms/:roomId
      JoinByCode.jsx               /join/:code
      Doubts.jsx
      Notes.jsx
      Stats.jsx
      Profile.jsx
      NotFound.jsx
    features/
      auth/            authSlice.js, authApi.js, ProtectedRoute.jsx, RecoveryForm.jsx
      onboarding/      onboardingApi.js, RoleCards.jsx, DetailsForm.jsx, TermsModal.jsx
      rooms/           roomsSlice.js, roomsApi.js, CreateRoomModal.jsx, RoomCard.jsx, InviteButton.jsx
      joinRequests/    joinRequestsSlice.js, joinRequestsApi.js, JoinRequestList.jsx, PendingCard.jsx
      timer/           timerSlice.js, TimerRing.jsx, useServerTime.js, TimerControls.jsx
      presence/        presenceSlice.js, PresenceCheckPopup.jsx, PeopleList.jsx
      chat/            chatSlice.js, ChatPanel.jsx, ChatInput.jsx
      doubts/          doubtsSlice.js, doubtsApi.js, DoubtCard.jsx, AskDoubtForm.jsx, AiAnswerBox.jsx
      notes/           notesSlice.js, notesApi.js, NoteCard.jsx, StudyLibrary.jsx
      stats/           statsSlice.js, statsApi.js, Heatmap.jsx, Leaderboard.jsx, WeekBars.jsx
      sky/             GreetingSky.jsx, getSkyPeriod.js
    components/
      ui/              Button.jsx, Input.jsx, Chip.jsx, Modal.jsx, Skeleton.jsx, EmptyState.jsx, Toast setup
      layout/          Navbar.jsx, Sidebar.jsx, MobileMenu.jsx
    hooks/             useSocket.js, useReducedMotion.js
    lib/               axios.js, socket.js, constants.js (enums, error messages), format.js
    styles/            index.css (CSS variables, Tailwind)
    main.jsx
  index.html
  vercel.json          SPA rewrite
  vite.config.js
  .env.example
  package.json
```

### Client ke niyam

- **Page** sirf jodta hai (layout + feature components). Logic `features/` mein.
- **Feature folder** ek feature ka sab kuch: slice, api, components.
- `components/ui` mein sirf generic cheezein (koi business logic nahi).
- Server ko sirf `*Api.js` aur `lib/axios.js` baat karte hain. Component seedha Axios nahi.
- Socket events sirf `lib/socket.js` aur `useSocket.js` ke through.
- Enum, error messages, subjects ki list `lib/constants.js` mein.

## 3. Server

```
server/
  src/
    config/
      env.js                       env check (Zod)
      db.js                        Mongoose connect
      limits.js                    PLAN_LIMITS, RATE_LIMITS, PRESENCE_CHECK, CHAT limits
      cors.js
      subjects.js                  DSA, React, Node, JavaScript, Other
      securityQuestions.js         fixed list (id + text)
    models/
      User.js  Room.js  Session.js  Doubt.js  Note.js
      Message.js  AiUsage.js  RefreshToken.js  JoinRequest.js
    routes/
      index.js
      auth.routes.js  users.routes.js  rooms.routes.js
      joinRequests.routes.js  doubts.routes.js  notes.routes.js  stats.routes.js
    controllers/                   req/res, patla
    services/
      auth.service.js              signup, login, refresh, recovery
      onboarding.service.js        steps, age check, delete underage
      turnstile.service.js         human token verify
      room.service.js              create, join, leave, remove (ban + code change), regenerate code
      joinRequest.service.js       create, accept, decline, cancel
      timer.service.js             start/pause/resume/reset, phase end, rehydrate
      presenceCheck.service.js     schedule, ack, miss ladder, cooldown
      session.service.js           checkpoint, streak
      chat.service.js              gap/spam check, save, rolling cap
      doubt.service.js
      ai.service.js                askAi (provider abstract)
      note.service.js
      stats.service.js
    validators/                    Zod schemas (REST + socket)
    middleware/
      auth.middleware.js  onboarding.middleware.js  validate.js
      rateLimit.js  error.js  notFound.js
    sockets/
      index.js                     io setup, handshake auth
      room.handlers.js  timer.handlers.js  chat.handlers.js  presence.handlers.js
      presence.js                  in-memory presence map
    utils/
      ApiError.js  roomCode.js  time.js  timer.utils.js  logger.js
    jobs/                          purane rooms band karna (lazy / boot par)
    app.js                         Express app (Supertest isse chalata hai)
    server.js                      http server + io + listen
  tests/
    unit/  api/  socket/  helpers/
  scripts/                         seed.js, migrate-*.js
  .env.example
  package.json                     "type": "module"
```

`asyncHandler.js` sirf Express 4 par chahiye. Express 5 mein rejected promises khud error middleware tak jaate hain (project-implement.md).

### Server ke niyam

- Layer: `route -> controller -> service -> model`. Upar wali layer neeche wali ko bulati hai, ulta nahi.
- Controller mein business logic nahi. Service mein `req` ya `res` nahi.
- Socket handlers bhi wahi services bulate hain jo REST. Ek hi logic, do raaste.
- `process.env` sirf `config/env.js` mein.
- Zod schema `validators/` mein, route par middleware se.
- Magic numbers `config/limits.js` mein.
- `app.js` aur `server.js` alag (testing ke liye).

## 4. Naming (rule.md ka saar)

| Cheez | Style | Example |
|---|---|---|
| React component, model | PascalCase | `TimerRing.jsx`, `Room.js` |
| Hook | `useXyz` | `useServerTime.js` |
| Redux slice | `xyzSlice.js` | `roomsSlice.js` |
| Server file | `name.type.js` | `room.service.js` |
| Variable, function | camelCase | `getRemainingMs` |
| Constants | UPPER_SNAKE | `CHAT_HISTORY_LIMIT` |
| REST path | lowercase, plural | `/rooms`, `/join-requests` |
| Socket event | kebab-case | `join-request-created` |
| Env variable | UPPER_SNAKE | `COOKIE_SAMESITE` |
| Doc file | lowercase-kebab | `folder-file-structure.md` |

## 5. Ek feature ek jagah (example: join request)

```
server:  models/JoinRequest.js, validators/joinRequest.js, services/joinRequest.service.js,
         controllers/joinRequest.controller.js, routes/joinRequests.routes.js, sockets (emit)
client:  features/joinRequests/ (slice, api, JoinRequestList.jsx, PendingCard.jsx)
tests:   server/tests/api/joinRequests.test.js, server/tests/socket/joinRequest.socket.test.js
docs:    api.md, architecture.md, testing.md ka section
```

Naya feature jodte waqt `feature-development.md` ka checklist chalao.
