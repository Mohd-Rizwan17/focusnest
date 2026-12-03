# FocusNest

Study together. Stay on track. Virtual co-study platform: shared Pomodoro timer, rooms, chat, doubt board, AI helper, notes and stats.

Docs: [docs/README.md](docs/README.md) (20 files). Current phase: **Phase 0 done**, Phase 1 (auth + onboarding) next.

## Run locally

```bash
# server
cd server
cp .env.example .env      # MONGODB_URI aur CLIENT_URL bharo
npm install
npm run dev               # http://localhost:5000/api/v1/health

# client (naye terminal mein)
cd client
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

## Checks (dono folders mein)

```bash
npm run lint && npm run typecheck && npm test && npm run build
```
