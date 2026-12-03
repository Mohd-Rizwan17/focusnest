# FocusNest: Env Example

Version 0.2 | 28 Nov 2026
Related docs: deployment.md (kahan kaun si value), authentication-security.md, rule.md

Is file mein dono projects ke `.env.example` ka content hai. Ye files git mein jaati hain, **asli `.env` kabhi nahi**. Values mein sirf placeholder hain. Asli secrets apne dashboards (Render, Vercel) aur local `.env` mein rakho, chat ya screenshot mein kabhi nahi.

---

## 1. `server/.env.example`

```bash
# ---- App ----
NODE_ENV=development
PORT=5000
LOG_LEVEL=info

# ---- Database ----
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/focusnest?retryWrites=true&w=majority

# ---- CORS / URLs (comma separated, exact origin, bina last slash) ----
CLIENT_URL=http://localhost:5173

# ---- Auth ----
JWT_ACCESS_SECRET=change-me-access
JWT_REFRESH_SECRET=change-me-refresh
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d

# ---- Cookies (refresh token) ----
COOKIE_SAMESITE=lax        # production mein abhi "none", domain milne par "lax"
COOKIE_SECURE=false        # production mein true
COOKIE_DOMAIN=             # custom domain par jaise .yourdomain.com, warna khaali

# ---- Proxy (Render ke peeche 1) ----
TRUST_PROXY=0

# ---- Bot check ----
TURNSTILE_SECRET_KEY=change-me-turnstile

# ---- AI helper ----
AI_ENABLED=true
AI_PROVIDER=change-me      # Open decision
AI_API_KEY=change-me
AI_MODEL=change-me

# ---- Chat ----
CHAT_RETENTION_DAYS=14

# ---- Email (v1.1, email se password reset) ----
EMAIL_PROVIDER=
EMAIL_API_KEY=
EMAIL_FROM=
```

## 2. `client/.env.example`

```bash
# Backend REST ka base URL
VITE_API_URL=http://localhost:5000/api/v1

# Socket.io ka base URL (bina /api/v1)
VITE_SOCKET_URL=http://localhost:5000

# Cloudflare Turnstile ki PUBLIC site key (secret nahi)
VITE_TURNSTILE_SITE_KEY=change-me
```

`VITE_` wale variables browser bundle mein dikhte hain. **Inme koi secret nahi.**

## 3. Local aur production ki values

| Variable | Local (`.env`) | Production |
|---|---|---|
| `NODE_ENV` | `development` | `production` |
| `PORT` | `5000` | Render khud set karta hai |
| `CLIENT_URL` | `http://localhost:5173` | Frontend ka exact https URL |
| `COOKIE_SECURE` | `false` | `true` |
| `COOKIE_SAMESITE` | `lax` | `none` (Vercel + Render alag sites), domain ke baad `lax` |
| `TRUST_PROXY` | `0` | `1` |
| `JWT_*_SECRET` | Local ke liye alag random | Production ke liye alag random |
| `MONGODB_URI` | Local ya dev Atlas DB | Production Atlas DB (alag user) |
| `AI_ENABLED` | Test mein `false` rakh sakte ho | `true` |

## 4. Secrets kaise banayein

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

- `JWT_ACCESS_SECRET` aur `JWT_REFRESH_SECRET` alag, 32+ random bytes
- Har environment (local, production) ka alag secret
- Leak ka shak ho to turant naya banao (sabhi users logout ho jayenge, theek hai)

## 5. Env ko check karna (`server/src/config/env.js`)

Server start hote hi saare zaruri variables check ho, warna saaf error ke saath ruk jaye:

```js
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1),
  CLIENT_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL: z.string().default("7d"),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false"),
  COOKIE_DOMAIN: z.string().optional(),
  TRUST_PROXY: z.coerce.number().default(0),
  TURNSTILE_SECRET_KEY: z.string().min(1),
  AI_ENABLED: z.enum(["true", "false"]).default("true"),
  AI_PROVIDER: z.string().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
});

export const env = schema.parse(process.env);
```

`dotenv/config` pehle import ho. Error message mein variable ka **naam** dikhe, value kabhi nahi.

## 6. Rules

- `.env`, `.env.local`, `.env.production` sab `.gitignore` mein
- Naya variable jodo to teeno jagah: `.env.example`, `env.js` ka schema, aur `deployment.md` ki table
- `process.env` seedha code mein nahi, sirf `config/env.js` se
- Production values sirf Render aur Vercel dashboard mein
- `.env` ya uska content chat, issue ya screenshot mein kabhi nahi (AI tool ko code dikhate waqt bhi)
- Agar galti se commit ho gaya: secret rotate karo, phir history saaf karo. Sirf file hatana kaafi nahi
