# FocusNest

**Study together. Stay on track.**

FocusNest ek virtual co-study platform hai. Dost ek room mein 6-digit code se join karte hain, sabka Pomodoro timer server se real-time sync chalta hai, aur room mein chat, doubt board, AI helper, notes aur stats milte hain. Pehle target: coding aur placement prep karne wale students.

Status: **docs complete (v0.2), coding Phase 0 se shuru hogi.** Owner: Mohd Rizwan. Last updated: 28 Nov 2026.

---

## Features (v1)

- Signup, login, 3-step onboarding (role, details, Terms), 18+
- Rooms: 6-digit code, invite link, join request approval (optional), owner remove + ban
- Synced timer (server time, sirf owner control, refresh/late join par sahi)
- Presence check (60 min+ timer mein "Kya aap yahan hain?")
- Chat (1 sec gap, spam slow mode, aakhri 100 messages)
- Doubt board (Open/Solved) aur AI helper ("AI answer, not verified", daily limit)
- Notes aur study links, stats (focus time, streak, heatmap, leaderboard)
- Landing, dashboard greeting sky, mobile 3-dot glass menu

## Tech stack

React + Vite, Tailwind CSS, Redux Toolkit, Axios, React Router | Node.js, Express, Socket.io | MongoDB Atlas + Mongoose | JWT (access + refresh), bcrypt | Vercel (frontend), Render (backend)

## Quick start

```bash
git clone <repo-url> focusnest && cd focusnest

# server
cd server && cp .env.example .env     # values bharo (env-example.md)
npm install && npm run dev

# client (naye terminal mein)
cd client && cp .env.example .env
npm install && npm run dev
```

Pehli baar setup ke liye `project-implement.md` dekho. `.env` ko kabhi commit mat karo.

## Docs (kaunsi file kab padhein)

| # | File | Kya hai |
|---|---|---|
| 1 | [architecture.md](architecture.md) | System, stack, models, timer sync, socket flow |
| 2 | [api.md](api.md) | Saare REST endpoints aur Socket.io events |
| 3 | [authentication-security.md](authentication-security.md) | Login, tokens, cookies, passwords, onboarding, recovery |
| 4 | [design.md](design.md) | Colors, fonts, pages, mobile menu, sky animation, animation map |
| 5 | [debugging.md](debugging.md) | Bug dhoondhne ka tareeka aur common causes |
| 6 | [database.md](database.md) | Indexes, queries, data lifecycle, backup |
| 7 | [deployment.md](deployment.md) | Atlas, Render, Vercel, env, post-deploy checklist |
| 8 | [env-example.md](env-example.md) | `.env.example` ka content aur env rules |
| 9 | [folder-file-structure.md](folder-file-structure.md) | Client aur server ka poora folder structure |
| 10 | [feature-development.md](feature-development.md) | Naya feature banane ka order aur Definition of Done |
| 11 | [future-planning-decisions.md](future-planning-decisions.md) | v1.1, v2, ideas aur faislon ka record |
| 12 | [memory.md](memory.md) | Kya hua, abhi kya chal raha hai, agla step (har session mein update) |
| 13 | [phases.md](phases.md) | Phase 0 se 9, har ka goal aur "done" ki shart |
| 14 | [prd.md](prd.md) | Problem, users, features, income plan, risks |
| 15 | [project-implement.md](project-implement.md) | Zero se pehla version, commands aur order |
| 16 | [rule.md](rule.md) | Kya use karna hai, kya avoid, error handling, AI boundaries, limits |
| 17 | README.md | Ye file |
| 18 | [testing.md](testing.md) | Test strategy, must-have tests, manual QA checklist |
| 19 | [security-risk.md](security-risk.md) | Risk register, validation, permissions, privacy, checklists |
| 20 | [error.md](error.md) | Saare error codes aur user ko dikhane wale messages |

### Padhne ka order (naye ho to)

`prd.md` -> `architecture.md` -> `rule.md` -> `phases.md` -> `project-implement.md` -> kaam ke dauran `api.md`, `design.md`, `error.md`.

## Kaam karne ke niyam (chhota)

1. Priority: correctness > simplicity > maintainability > performance > fancy code.
2. Existing structure aur naming mat badlo, refactor tabhi jab bola gaya ho.
3. Ek feature = poora flow (UI se DB tak). Naya feature `feature-development.md` ke order se.
4. Missing info (key, secret, schema) invent nahi karna, placeholder ya "Open decision".
5. Doc aur code match karein. Kuch badle to doc usi commit mein update.
6. Kaam ke baad `memory.md` update.

## Contributing / License

Abhi solo project. License: TBD.
