# FocusNest: Deployment

Version 0.1 | 26 Nov 2026
Related docs: architecture.md, security-risk.md, testing.md, phases.md (Phase 1 aur 9)

Plan: **Frontend Vercel, Backend Render, DB MongoDB Atlas.**

Is doc mein env variables ke sirf **naam** hain, values nahi. Asli values apne dashboards mein daalo. Kuch bhi secret is file mein ya chat mein paste mat karna.

---

## 1. Order of work

1. Atlas (DB)
2. Render (backend)
3. Vercel (frontend)
4. CORS aur cookies ko live URLs ke saath jodna
5. Post-deploy checklist (section 8)

**Pehla deploy Phase 1 ke end mein karo** (sirf login), puri app ke baad nahi. Cookie aur CORS ki dikkatein sirf live par dikhti hain.

## 2. Free plan ki sachchai (real users se pehle padho)

| Service | Free plan ki dikkat | Kya karein |
|---|---|---|
| **Render free** | 15 min inactivity ke baad so jata hai. Pehla request 30 se 60 second leta hai. Sockets tut jate hain | Timer state DB mein hai, isliye data safe. UI par "Server jag raha hai" dikhao. Real users aane se pehle paid instance (Starter, roughly $7/month, current price check karo) |
| **Atlas M0 (free)** | 512 MB, proper continuous backup nahi | Real users se pehle paid tier ya regular `mongodump` (section 7) |
| **Vercel Hobby** | Terms ke hisaab se personal / non-commercial use ke liye hai | Free launch tak theek. **Income shuru hone se pehle** Vercel Pro ya koi aur host (Cloudflare Pages, Netlify). Vercel ke current terms check karo |

Render par ek aur baat: free instance ko jagaye rakhne ke liye 5-10 minute mein `/health` ping (UptimeRobot free) kar sakte ho. Ye kaam karta hai par ek workaround hai, asli hal paid instance hai.

## 3. MongoDB Atlas

1. Cluster banao (M0 shuru mein). Region: **Mumbai (ap-south-1)** ya Render ke region ke paas.
2. Database user banao: **sirf is app ke liye**, role `readWrite` sirf `focusnest` database par. Strong password.
3. Network Access: Render free ka fixed IP nahi hota, to shuru mein `0.0.0.0/0`. Isliye password bahut strong. (Paid Render par fixed outbound IP milta hai, tab allowlist karo.)
4. Connection string copy karo. **Ye `MONGODB_URI` ban jayega.** Password mein special characters ho to URL-encode.
5. Database ka naam string mein: `...mongodb.net/focusnest?...`
6. Indexes: Mongoose `autoIndex` dev mein on. Production mein models ke indexes pehli baar chalne par ban jate hain, par check karo (Compass mein Indexes tab), khaaskar partial unique `Room.code` aur TTL indexes (Message, AiUsage, RefreshToken).

## 4. Render (backend)

### Setup

1. GitHub repo connect karo. New **Web Service**.
2. Settings:

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Region | **Singapore** (India ke sabse paas) |
| Build Command | `npm ci` |
| Start Command | `npm start` (`node src/server.js`) |
| Health Check Path | `/api/v1/health` |
| Auto-Deploy | `main` branch par |
| Node version | `NODE_VERSION` env ya `engines` in package.json (LTS) |

3. Environment variables daalo (section 6).
4. Deploy, phir `https://<service>.onrender.com/api/v1/health` kholo, "ok" aana chahiye.

### Server code mein zaruri cheezein

- `app.set("trust proxy", 1)` (warna rate limit sab ko ek IP samjhega)
- `PORT` env se: `process.env.PORT`. Render khud deta hai
- Server `0.0.0.0` par listen kare (Express ka default)
- Socket.io usi HTTP server par (`server.listen`, `app.listen` nahi)
- Graceful shutdown: `SIGTERM` par DB connection band, timers saaf
- Boot par chalte hue timers dobara lagana (architecture.md section 5)
- WebSocket Render par kaam karta hai, alag setting nahi

### Render ke baare mein

- Free instance ki disk temporary hai. File upload ya local storage par kuch mat rakho.
- Logs Render dashboard mein. Secrets log mein na jayein (pino redact).

## 5. Vercel (frontend)

1. Vercel mein repo import. **Root Directory:** `client`. Framework: Vite (auto).
2. Build: `npm run build`, Output: `dist`.
3. Env variables (section 6).
4. **SPA rewrite:** `client/vercel.json`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Isse `/dashboard` ya `/rooms/123` par seedha jaane (ya refresh) par 404 nahi aata, React Router sambhalta hai.

5. Security headers (optional, `vercel.json` mein `headers`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`. CSP baad mein (security-risk.md).
6. Deploy ke baad site kholo, `/api` calls Render par jani chahiye (`VITE_API_URL`).

**Preview deployments** (har branch ka alag URL): ye production CORS allowlist mein nahi hote. Test ke liye alag env ya sirf `main` live rakho.

## 6. Environment variables (sirf naam)

### Server (Render)

| Naam | Matlab | Notes |
|---|---|---|
| `NODE_ENV` | `production` | |
| `PORT` | Render khud set karta hai | Local dev mein 5000 |
| `MONGODB_URI` | Atlas connection string | **Secret** |
| `CLIENT_URL` | Frontend ka URL (comma separated allowlist) | CORS aur Socket.io |
| `JWT_ACCESS_SECRET` | Access token secret | **Secret**, 32+ random bytes |
| `JWT_REFRESH_SECRET` | Refresh token secret | **Secret**, access se alag |
| `ACCESS_TOKEN_TTL` | `15m` | |
| `REFRESH_TOKEN_TTL` | `7d` | |
| `COOKIE_SAMESITE` | `none` abhi, domain ke baad `lax` | |
| `COOKIE_SECURE` | `true` | Dev mein `false` |
| `COOKIE_DOMAIN` | Khaali, ya `.yourdomain.com` (custom domain par) | Optional |
| `TRUST_PROXY` | `1` | |
| `AI_ENABLED` | `true` ya `false` | Kill switch |
| `AI_PROVIDER` | Provider ka naam | **Open decision** |
| `AI_API_KEY` | Provider ki key | **Secret**, kabhi chat mein nahi |
| `AI_MODEL` | Model ka naam | Open decision |
| `CHAT_RETENTION_DAYS` | `14` | Optional |
| `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM` | Email se password reset ke liye | v1.1, provider Open decision |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile ki secret key (signup bot check) | **Secret** |
| `LOG_LEVEL` | `info` | Optional |

### Client (Vercel)

| Naam | Matlab |
|---|---|
| `VITE_API_URL` | Backend ka URL, jaise `https://<service>.onrender.com/api/v1` |
| `VITE_SOCKET_URL` | Backend ka base URL (socket ke liye) |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile ki site key (public, secret nahi) |

`VITE_` wale variables browser bundle mein dikhte hain. **Inme koi secret nahi.**

### `.env.example`

Dono projects mein ek `.env.example` rakho jisme upar ke naam hon aur values khaali ya `change-me`. `.env` git mein kabhi nahi.

## 7. CORS aur cookie settings

### CORS (server)

```js
cors({ origin: allowedOrigins, credentials: true })   // allowedOrigins = CLIENT_URL.split(",")
```
Socket.io:
```js
new Server(httpServer, { cors: { origin: allowedOrigins, credentials: true }, maxHttpBufferSize: 1e4 })
```
- `*` kabhi nahi. Sirf apne frontend ke exact URLs (https, bina last slash).
- Client Axios: `withCredentials: true`.

### Refresh cookie

```js
res.cookie("fn_refresh", token, {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SAMESITE,      // "none" abhi
  path: "/api/v1/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  ...(process.env.COOKIE_DOMAIN && { domain: process.env.COOKIE_DOMAIN }),
});
```

### Domain lagakar `sameSite: "lax"` par jaana (recommended)

`sameSite: none` ki dikkat (iPhone Safari par cookie block, CSRF) authentication-security.md mein hai. Hal:

1. Ek domain lo.
2. Vercel mein `app.yourdomain.com` frontend par lagao. Render mein `api.yourdomain.com` custom domain lagao. Dono ke DNS records domain provider par.
3. Render par env: `COOKIE_SAMESITE=lax`, `COOKIE_DOMAIN=.yourdomain.com`.
4. `CLIENT_URL=https://app.yourdomain.com`, Vercel par `VITE_API_URL=https://api.yourdomain.com/api/v1`, `VITE_SOCKET_URL=https://api.yourdomain.com`.
5. Test: iPhone Safari par login, refresh, 15+ min baad dobara.

Code ka ek line bhi nahi badalna padta, sirf env.

### Socket auth

Socket access token se authenticate hota hai (cookie se nahi), to domain ke bina bhi chalta hai. Sirf `VITE_SOCKET_URL` sahi ho.

## 8. Post-deploy checklist

**Basic**
- [ ] `GET /api/v1/health` live par "ok"
- [ ] Frontend khulta hai, console mein CORS error nahi
- [ ] Direct URL (`/dashboard`) par refresh karne par 404 nahi (SPA rewrite)
- [ ] `/random-page` par NotFound page dikhta hai

**Auth**
- [ ] Signup aur login live par chalte hain
- [ ] Refresh ke baad login rehta hai
- [ ] **iPhone Safari par bhi** (cookie)
- [ ] DevTools: refresh cookie `HttpOnly` + `Secure`, access token `localStorage` mein nahi

**Realtime**
- [ ] Do devices par room, timer sync 1 second ke andar
- [ ] Chat live
- [ ] Render restart ya sleep ke baad chalta timer sahi time dikhaye
- [ ] DevTools Network mein WebSocket connection (`101`) dikhta hai

**Limits aur security**
- [ ] Rate limit live par kaam karta hai (11vi login attempt `429`), aur alag users alag IP gine jate hain (`trust proxy`)
- [ ] AI limit kaam karta hai, `AI_ENABLED=false` test kiya
- [ ] Client bundle / Network / logs mein koi secret nahi
- [ ] `https` hi chalta hai, http redirect
- [ ] security-risk.md ka release checklist poora

**Operations**
- [ ] Uptime monitor (health par)
- [ ] AI provider par budget alert
- [ ] Atlas alerts (storage, connections)
- [ ] Backup plan likha hua

## 9. Maintenance

### Roz / hafte mein

- Render logs aur errors dekhna
- AI cost aur usage
- `npm audit` (har hafte), Dependabot PRs

### Mahine mein

- Dependencies update (chhote batches mein, test ke baad)
- Atlas storage aur indexes
- Secrets rotate karne ka reminder (kam se kam saal mein ek baar, ya leak ka shak ho to turant)

### Backups

Atlas M0 mein proper backup nahi hai. Real users se pehle:
- Paid tier jisme backup ho, **ya**
- Regular `mongodump` (script, hafte mein ek ya roz) kisi safe jagah par. Backup mein user data hai, to usse bhi secure rakho.
- **Ek baar restore karke dekho.** Jo backup kabhi restore nahi hua, wo backup nahi.

### Rollback

- Vercel: purane deployment ko "Promote to Production" / redeploy.
- Render: purane deploy par "Rollback" ya git revert.
- DB schema change se pehle sochna: purana code naye schema ke saath chalega ya nahi.

### Release ka tareeka

1. Feature branch par kaam, PR, CI green
2. `main` mein merge, Vercel aur Render auto-deploy
3. Post-deploy checklist ka chhota version (login, room, timer)
4. `memory.md` update

### Jab kuch toote

| Dikkat | Pehle ye dekho |
|---|---|
| Login ke baad turant logout | Cookie `sameSite`/`secure`, CORS `credentials`, `CLIENT_URL` ka exact match |
| CORS error | `CLIENT_URL` mein trailing slash ya `http` vs `https` |
| Sab users ko `429` | `trust proxy` set nahi, ya global limit kam |
| Pehla request bahut dheema | Render free sleep (cold start) |
| Socket connect nahi hota | `VITE_SOCKET_URL`, token, CORS Socket.io mein |
| Timer galat | Server time sync, `resolveTimer`, boot par timers rehydrate |
| DB connect nahi | `MONGODB_URI`, Atlas Network Access, password encoding |
| AI jawab nahi | `AI_ENABLED`, key, daily limit, provider status |

## 10. Open decisions

| Decision | Default abhi |
|---|---|
| Domain naam aur kab | Jitna jaldi ho, cookie ke liye zaruri |
| Render paid kab | Real users aane se pehle |
| Vercel Hobby se Pro / alag host | Income se pehle |
| Atlas backup tareeka | Paid tier ya `mongodump` |
| Error monitoring (Sentry) | Optional, Phase 9 |
| Staging environment | Abhi nahi, baad mein |
