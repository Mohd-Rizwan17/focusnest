# FocusNest: Authentication aur Security

Version 0.2 | 28 Nov 2026
Related docs: api.md (auth endpoints), architecture.md (User, RefreshToken models), security-risk.md, deployment.md (cookie env), error.md

Ye doc login, tokens, cookies, passwords, rate limit aur signup/onboarding ka hai. Baaki security (validation, XSS, CORS, permissions, privacy, risks) `security-risk.md` mein hai.

---

## 1. Auth aur tokens

| Cheez | Faisla |
|---|---|
| Access token | JWT, 15 min, `Authorization: Bearer`. Payload mein sirf `sub` (user id). Plan ya role token mein nahi (wo badal sakte hain) |
| Refresh token | JWT (alag secret), 7 din, httpOnly cookie, DB mein sirf hash |
| Access token ki jagah | Sirf Redux state (memory). `localStorage` / `sessionStorage` mein kabhi nahi |
| Page refresh par | Client `POST /auth/refresh` karke naya access token le leta hai |
| Algorithm | JWT verify mein algorithm fix (`HS256`), `none` allow nahi |
| Secrets | `JWT_ACCESS_SECRET` aur `JWT_REFRESH_SECRET` alag aur lambe (32+ random bytes), har environment ke alag |

### Refresh token rotation aur reuse detection

1. Har refresh par naya token milta hai, purana `revokedAt` set.
2. Har token ka ek `family` id hota hai (ek login = ek family).
3. Agar **revoked token dobara aaye** (chori hone ka sanket), to us family ke sab tokens revoke aur user ko dobara login karna padta hai.
4. Logout par token revoke. Password reset par user ke sab tokens revoke.
5. DB mein token ka **hash** (`sha256`) store hota hai, asli token nahi.

### Socket auth

- Handshake par `auth.token` (access token) verify. Cookie socket par use nahi hoti.
- Token badalne par client `socket.auth.token` update karta hai, agle reconnect par naya jata hai.
- Socket connected rehta hai chahe token expire ho jaye, isliye **har event par membership aur owner check DB se**, token ke bharose nahi.

## 2. Cookies

Refresh cookie:

```
httpOnly: true
secure: true                       // production mein
sameSite: process.env.COOKIE_SAMESITE   // "none" abhi (decided), domain milne par "lax"
path: "/api/v1/auth"
maxAge: 7 days
domain: process.env.COOKIE_DOMAIN  // optional, sirf custom domain par
```

### Honest flag: `sameSite: "none"` ki do dikkatein

1. **iPhone Safari aur kuch browsers cross-site cookie block karte hain.** Vercel (`*.vercel.app`) aur Render (`*.onrender.com`) alag sites hain, to refresh cookie kaam nahi karegi aur user baar baar logout ho jayega. Students mein iPhone aam hai.
2. **CSRF:** `sameSite: none` par browser cookie har cross-site request ke saath bhej deta hai.

**Mera suggestion:** ek domain lo aur `app.yourdomain.com` (frontend) + `api.yourdomain.com` (backend) rakho. Ye **same-site** hota hai, to `sameSite: "lax"` chalta hai, dono problem khatam. Abhi ke liye tumhara faisla (`none`) code mein rakho, par cookie options **env se** lo (`COOKIE_SAMESITE`, `COOKIE_DOMAIN`), taaki domain aate hi bina code badle switch ho jaye. Deployment.md mein steps hain.

**CSRF se bachav (jab tak `none` hai):**
- CORS sirf allowlist origins ko (`credentials: true`, `*` kabhi nahi)
- Cookie sirf `/auth/refresh` aur `/auth/logout` par jaati hai (`path`)
- Un dono endpoints par `Origin` header check: allowlist se na ho to `403`
- Refresh ka naya token response body mein aata hai, attacker ki site wo padh nahi sakti (CORS)
- Baaki sab endpoints `Authorization` header se chalte hain, cookie se nahi, to unhe CSRF nahi lagta

## 3. Passwords

- `bcrypt`, cost **12**.
- Length: minimum 8, **maximum 72 bytes**. bcrypt 72 bytes ke baad ka password ignore karta hai, isliye usse lamba reject karo (ya sirf validation mein limit).
- Login par user na mile to bhi ek dummy hash compare karo (timing se pata na chale ki email exist karta hai).
- Login error ek hi message: "Wrong email or password".
- Password kabhi log mein, response mein ya error mein nahi. `passwordHash` field `select: false`.
- Signup par email exist karta ho to `409 EMAIL_TAKEN` (user-friendly hai, par email enumeration possible hai; auth limiter (10 / 15 min) isse thoda rokta hai. Forgot-password hamesha same jawab deta hai).
- Common/leaked password list ka check optional hai (v1.1).
- **Security answer** bhi password jaisa: lowercase + trim karke bcrypt hash (cost 12), `select: false`. Kabhi plain text nahi, kabhi log mein nahi. Recovery endpoints par strict limiter (5 attempts / 15 min per identifier + IP). Galat answer aur galat account ka ek hi message `RECOVERY_FAILED`. Account na ho to bhi decoy question (enumeration se bachne ke liye).
- Security question akela weak hai (jawab guess ho sakte hain). Isliye limiter aur lamba/random answer ki salah user ko do. Email se reset aate hi (v1.1) dono milakar use karo.
- **Username:** unique, lowercase, `a-z 0-9 _` only (impersonation aur unicode tricks se bachne ke liye). `username-available` endpoint par auth limiter, taaki list nikalna mushkil ho.

## 4. Rate limiting

Numbers aur reasons `rule.md` section 7 mein hain. Yahan security ke point:

- **`app.set("trust proxy", 1)`** Render ke peeche zaruri. Warna sab users ek hi IP (Render proxy) dikhenge aur ek user ki limit sab par lag jayegi.
- `express-rate-limit` ka memory store restart par reset hota hai. v1 (ek instance) ke liye theek, baad mein Redis store.
- Login/signup limiter email + IP dono par lage to behtar (ek email par brute force). Recommended.
- `join-by-code` limiter: 6-digit code ke 10 lakh options hain, limiter ke bina guess ho sakta hai.
- Chat: user ke messages ke beech 1 second ka gap (`CHAT_TOO_FAST`). Spam pakde jane par (same text 30 sec mein 3 baar, ya 10 sec mein 5+ messages) 30 sec ka slow mode, gap 4 sec (`CHAT_SLOW_MODE`). Zyada messages **drop**.
- **Bot check:** signup par Cloudflare Turnstile (free). Server `humanToken` Turnstile ke verify endpoint se check karta hai. Sirf frontend checkbox bot nahi rokta, bot bhi click kar leta hai.
- Join request: ek user ki max 5 pending, ek room mein max 20 pending. Request 10 min mein expire.
- Socket connection limit: ek user ke max 5 sockets (multiple tabs ke liye kaafi).
- AI: daily (DB) + burst (3 / min).
- Rate limit hit par `429` + `Retry-After` header.


## 5. Signup, onboarding aur recovery (28 Nov)

| Cheez | Faisla |
|---|---|
| Signup fields | Full name, username, email, password + confirm, security question + answer, Turnstile token |
| Onboarding | Role (College / Institute, School v1 mein band), details + DOB, Terms. Server par step save hota hai |
| Umar | 18+ hi. 18 se kam par `403 UNDERAGE` aur account turant delete |
| Gate | `onboarding.step != "done"` par baaki endpoints `403 ONBOARDING_REQUIRED` |
| Login | Email ya username + password |
| Recovery v1 | Security question se (`recovery/question`, `recovery/reset`). Answer bcrypt hash, strict limiter, decoy question |
| Recovery v1.1 | Email se reset (provider tay hone par) |
| Bot check | Cloudflare Turnstile signup par (server verify) |
| Cooldown | Presence check ki 3rd miss par `User.cooldownUntil` (room create/join band, 30 min) |

Flow ki detail `architecture.md` ke "Signup aur onboarding" section mein, endpoints `api.md` mein.

## 6. Auth ka checklist

- [ ] Access token sirf memory mein, `localStorage` mein nahi
- [ ] Refresh cookie `httpOnly`, `secure`, sahi `sameSite`, `path=/api/v1/auth`
- [ ] Refresh rotation aur reuse detection test kiya
- [ ] bcrypt cost 12, password max 72 bytes
- [ ] Login error ek hi message, dummy hash compare
- [ ] Auth limiter (10 / 15 min), recovery par strict limiter
- [ ] Security answer hash, kabhi log mein nahi
- [ ] `trust proxy` set
- [ ] Turnstile server par verify
- [ ] Under-18 par data delete test kiya
