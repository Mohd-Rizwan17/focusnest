# FocusNest: Security aur Risk

Version 0.2 | 28 Nov 2026
Related docs: authentication-security.md (tokens, cookies, passwords), rule.md, api.md, deployment.md, error.md

Ye doc security ke faisle, risk register aur checklists ka hai. Ye legal advice nahi hai (privacy section dekho).

---

## Risk register

L = kitna possible, I = nuksan kitna bada (Low / Medium / High).

| # | Risk | L | I | Bachav | Kahan |
|---|---|---|---|---|---|
| 1 | Secret ya API key leak | M | High | `.env` git se bahar, rotate, secret scanning | Secrets section |
| 2 | Cross-site cookie fail (iPhone Safari) | High | High | Domain + `sameSite lax`, env se cookie options | authentication-security.md |
| 3 | AI ka kharcha / abuse | M | High | Daily + burst limit, budget alert, kill switch | AI abuse section |
| 4 | Kam umar ke users, DPDP | M | High | 18+ only, DOB check, lawyer se confirm | Privacy section |
| 5 | Chat / doubt mein XSS | Low | High | React escape, no `dangerouslySetInnerHTML`, link check | XSS section |
| 6 | Room permission bypass (member owner ban jaye) | M | High | Har event par server par owner check, tests | Permissions section |
| 7 | Brute force (login, join code, recovery) | High | Medium | Limiters, Turnstile, strict recovery limit | authentication-security.md |
| 8 | Presence check se galat penalty | M | Medium | Halki ladder, room band nahi, disconnect par penalty nahi, log | Room safety |
| 9 | Render sleep / restart se timer galat | M | Medium | Timer state DB mein, lazy resolve, boot par rehydrate | architecture.md |
| 10 | DB backup nahi (Atlas M0) | M | High | Paid tier ya `mongodump`, restore test | deployment.md |
| 11 | Purani dependency ki vulnerability | M | Medium | `npm audit`, Dependabot | Dependencies section |
| 12 | Global rate limit real users ko rok de | High | Medium | Logged-in user par alag limit, config | rule.md |
| 13 | Ban evasion (naya account) | High | Low | v1 mein sweekar, baad mein abuse tools | Room safety |
| 14 | Akela developer, scope badhna | High | Medium | Phases, v1.1/v2 ko rokna | phases.md |

---

## 1. Threat picture (kis se bachna hai)

| Kaun / Kya | Kya kar sakta hai | Bachav |
|---|---|---|
| Random attacker | Password guess, brute force, NoSQL injection | Rate limit, bcrypt, Zod validation |
| Doosra user | Kisi aur ka room, note ya doubt dekhna / badalna | Har request par permission check |
| Room ka member | Owner ban kar timer chalana, doosre ko remove karna | Owner check server par, har event par |
| Spammer | Chat flood, AI abuse (paisa jalana) | Chat limit, AI daily + burst limit |
| Script / XSS wala | Chat, doubt, note mein script daalna | React escape, `dangerouslySetInnerHTML` nahi, link validation |
| Leaked secret | API key ya DB password GitHub par chala gaya | `.env` git se bahar, rotation |
| Purani dependency | Known vulnerability | `npm audit`, update routine |

**Sabse bada niyam:** client par kabhi bharosa nahi. UI chhupana security nahi hai. Har check server par hota hai.

## 2. Input validation

- **Har REST body, query, params aur socket payload Zod se validate.** Schema `strict()` rakho (unknown keys reject).
- Validated object hi aage jata hai, `req.body` seedha kabhi nahi.
- **NoSQL injection:** Zod `string()` hone par `{"$gt": ""}` jaise objects reject ho jate hain. Query mein user input hamesha primitive hona chahiye. `mongoose.set("sanitizeFilter", true)` bhi lagao. (Express 5 ke saath `express-mongo-sanitize` ke compatibility issues ho sakte hain, isliye Zod + `sanitizeFilter` rakho.)
- ObjectId params: `mongoose.isValidObjectId` check, warna `400`.
- Length limits sab jagah (api.md aur models ke saath match): name 50, room name 40, doubt title 150, code 3000, reply 1000, chat 500, note 5000.
- Links: sirf `http:` aur `https:`. `javascript:`, `data:` reject.
- Email lowercase + trim. Request body size limit `express.json({ limit: "100kb" })`.
- Client validation sirf UX ke liye hai, security ke liye nahi.

## 3. XSS aur output safety

- React text ko escape karta hai. **`dangerouslySetInnerHTML` ban.**
- Code snippet `<pre><code>` mein text ki tarah. HTML nahi.
- Chat aur replies plain text. Links auto-detect karo to `rel="noopener noreferrer"` aur `target="_blank"`.
- AI ka jawab: pehle plain text. Agar markdown render karna ho to `react-markdown` use karo **raw HTML disable** ke saath. AI ke output ko bhi untrusted maanna hai.
- Helmet (server) aur Vercel headers (client): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`. CSP baad mein (v1.1) dhyan se lagao, warna Socket.io connection block ho sakta hai.
- Cookies sirf httpOnly (JS se nahi padhi jaati), to XSS se refresh token chura nahi sakte. Access token memory mein hai, to wo 15 min mein expire.

## 4. CORS aur Helmet

```js
cors({
  origin: (origin, cb) => (!origin || allowedOrigins.includes(origin) ? cb(null, true) : cb(new Error("Not allowed"))),
  credentials: true,
})
```

- `allowedOrigins` env `CLIENT_URL` se (comma separated). `*` kabhi nahi.
- Socket.io ke `cors` option mein bhi wahi allowlist.
- `helmet()` default se lagao. `x-powered-by` band.
- Vercel preview URLs (`*-git-branch.vercel.app`) production allowlist mein nahi. Preview ke liye alag env.

## 5. Room-level permissions

Har endpoint aur socket event par server DB se role dekhta hai.

| Action | Owner | Member | Bahar wala (non-member) |
|---|---|---|---|
| Room dekhna, join-room socket | Haan | Haan | Nahi (`NOT_ROOM_MEMBER`) |
| Chat bhejna, history padhna | Haan | Haan | Nahi |
| Timer start / pause / resume / reset | **Haan** | **Nahi** (`NOT_ROOM_OWNER`) | Nahi |
| Room rename, visibility, timer settings | Haan | Nahi | Nahi |
| Member remove (ban + code change) | Haan | Nahi | Nahi |
| Join request accept / decline | Haan | Nahi | Nahi |
| Join request bhejna | n/a | n/a | Haan (limiter ke saath, cooldown na ho) |
| Code regenerate | Haan | Nahi | Nahi |
| Room close | Haan | Nahi | Nahi |
| Doubt post karna, reply, AI vote | Haan | Haan | Nahi |
| Doubt Solved mark / delete | Haan | Sirf apna doubt | Nahi |
| Room ka shared link dekhna | Haan | Haan | Nahi |
| Leaderboard dekhna | Haan | Haan | Nahi |
| Public rooms ki list | Sab login wale (private rooms kabhi nahi) | | |
| Join by code | Koi bhi login user, limiter ke saath | | |

Notes: private note sirf banane wale ko dikhta hai. `404` do (403 nahi) jab user ko pata hi nahi hona chahiye ki cheez exist karti hai (jaise galat room code: `ROOM_NOT_FOUND`).

**Removed member:** remove hote hi server uska socket room se nikalta hai (`socket.leave`) aur `member-removed` bhejta hai, warna wo events sunta rahega.

## 6. AI abuse limits

(Detail rule.md section 6.)

- Daily: free 5 / Pro 100 (MongoDB, atomic `findOneAndUpdate`)
- Burst: 3 / min per user
- Input limits (title 150, code 3000), provider call par max output tokens
- Timeout 20 sec, fail par count wapas
- **Prompt injection:** doubt ka text instruction nahi, data hai. Fixed system prompt, user text delimiter ke andar. AI ko koi tool ya DB access nahi dena. AI sirf text return kare.
- Provider ko user ka naam, email, id kuch nahi bhejna
- Provider ki dashboard par **monthly budget aur alert** lagao (cost control ka asli bachav)
- `AI_ENABLED=false` kill switch
- Logs mein doubt ka poora text ya AI jawab nahi, sirf metadata (user id, status, time)

## 7. Secrets aur `.env`

- `.env` kabhi git mein nahi. `.gitignore` mein pehle din se. `.env.example` mein sirf naam.
- Production secrets sirf Render aur Vercel ke dashboard mein.
- Dev, staging, production ke alag secrets.
- API key, DB password, JWT secrets **chat mein, screenshots mein, issues mein kabhi nahi** (AI tools ko code dikhate waqt bhi nahi).
- GitHub par secret scanning on (public repo ho to khaas).
- Agar secret leak ho gaya: turant rotate (naya banao, purana band), phir dekho kisne use kiya. Sirf git history se hatana kaafi nahi.
- Atlas: alag DB user sirf is app ke liye, minimum permissions (`readWrite` us database par), admin user nahi.
- Atlas network access: Render free ka fixed IP nahi hota, isliye shuru mein `0.0.0.0/0`. Isliye Atlas password **bahut strong** rakho. Paid Render par fixed outbound IP milta hai to IP allowlist lagao.
- Client mein sirf `VITE_` ke public values (API URL). Koi secret `VITE_` se mat bhejo, wo bundle mein dikhta hai.

## 8. Privacy aur students ka data

Ye legal advice nahi hai. Launch se pehle kisi lawyer ya aise bande se confirm karo jo India ke data protection rules jaanta ho.

**Kya store karte hain:** naam, email, password hash, study data (sessions, notes, doubts, chat). **Nahi karte:** phone, address, ID numbers, location, payment (abhi), tracking/ads.

**Kam umar ke users:**
- India ka **Digital Personal Data Protection (DPDP) Act, 2023** bachchon (18 se kam) ke data par alag, sakht niyam lagata hai: aam taur par parent ki verifiable consent, aur bachchon ka tracking, behavioural monitoring aur targeted ads nahi. Rules aur unki timeline abhi aa rahi hain, isliye current status check karte raho.
- **v1 ka tareeka (28 Nov ko tay):** onboarding mein DOB lete hain. **18+ hi allowed.** 18 se kam par `403 UNDERAGE` aur account, tokens aur data turant delete (under-18 ka data hum rakhte hi nahi). School student card v1 mein "jaldi aa raha hai" (disabled), server bhi `school` role reject karta hai. Terms accept karne ka time aur version `User.termsAcceptedAt` aur `termsVersion` mein.
- DOB sirf umar check ke liye. Kaam ho jaye to sirf `dateOfBirth` rakhna hai ya sirf "18+ confirmed" flag, ye lawyer se pooch kar tay karo (data minimisation ke hisaab se flag behtar hai).
- **v1.1 plan (parental consent):** 13 se 17 saal ke liye parent ka email, parent ko link, parent approve kare tab account chale. 13 se kam: signup band. Ye alag, bada kaam hai.
- School ke bachchon (11-12 ke JEE/NEET) ko target karne se pehle parental consent ka proper flow banana padega. Ye bada kaam hai, isliye doosre exams ka plan banate waqt isse jodo.
- Ads nahi, third-party trackers nahi. Analytics lo to privacy-friendly aur cookie-free (Open decision).

**Data minimisation aur rights:**
- Jo zarurat nahi wo store nahi. IP address DB mein nahi (sirf server logs mein, kam retention).
- **Account delete:** `DELETE /users/me` User, tokens, notes, sessions, AI usage hata deta hai. Doubts/replies mein author "Deleted user" ho jata hai.
- User ko apna data dekhne/sudharne ka tareeka: Profile page aur ek contact email.
- Chat 14 din mein apne aap delete (TTL).
- Privacy Policy aur Terms pages (Phase 7): kya data lete hain, kyun, kitne din, kise dete hain (AI provider, hosting), delete kaise karein, contact. Grievance contact: `[GRIEVANCE_EMAIL]` (placeholder).
- **AI provider ko data jata hai.** Policy mein likho. Free tier ki data-use shartein padho (kuch providers free tier ke data se model sudharte hain). Ye AI provider chunne ka ek criteria hai.
- Data breach hone par kya karna hai pehle se likh lo (kise batana, kab). DPDP mein breach ki notice ka niyam hai.

## 9. Logging aur monitoring

- Logger (pino) mein redact: `password`, `authorization`, `cookie`, `token`.
- Error mein stack trace sirf logs mein, user ko nahi.
- Failed logins, refresh reuse detection, rate limit hits ko log karo (abuse dekhne ke liye).
- Error monitoring (Sentry free tier) optional, Phase 9. Wahan bhi PII scrub.

## 10. Dependencies

- `package-lock.json` commit, deploy par `npm ci`.
- `npm audit` har hafte aur CI mein. Dependabot ya Renovate on.
- Naya package jodne se pehle: downloads, last update, maintainer, dependencies. Typo-squat se savdhaan (spelling dhyan se).
- Sirf zaruri libraries (rule.md section 3).
- Node ka LTS version, `engines` field mein.

## Room safety: join request, ban, presence check

**Join request:** request spam se bachne ke liye limits (5 pending per user, 20 per room, 10 min expiry). Owner ko sirf zaruri jaankari dikhao (naam, username, role, institution). Email ya DOB nahi.

**Ban:** `bannedUserIds` room par. Ban hone par code badal jata hai, to purane invite links bhi band. Ban hua user naya account bana kar wapas aa sakta hai, ye rokna v1 mein possible nahi (strict anti-abuse baad mein).

**Presence check (anti-cheat) ke fairness rules:**
- Penalty ladder halki: inactive, phir room se hatna (ban nahi), phir sirf 30 min cooldown. 2 se 4 ghante ki penalty nahi (naye product mein log chhod dete hain).
- **Poora room kabhi band nahi hota** aur koi **public tag nahi**. Ek insaan ki galti se baaki members ko nuksan na ho, aur kisi ki badnaami na ho.
- Disconnect ya tab band par penalty nahi (wo offline hai).
- Server har miss ko `userId`, `roomId`, `time` ke saath log karta hai (poore data ke bina), taaki galat penalty ki shikayat dekhi ja sake.
- False positives: Wi-Fi atak gaya, phone aaya. Isliye 1st miss sirf inactive karta hai.
- Server side ka check: `presence-ack` ka `checkId` sirf us user ka, expire hone se pehle, ek hi baar valid.

## 11. Security checklist

**Code (har feature par):**
- [ ] Har route par auth middleware (jahan zaruri)
- [ ] Zod validation, unknown keys reject
- [ ] Permission check (owner / member / author)
- [ ] User data ka response mein `passwordHash` ya secrets nahi
- [ ] Limits (length, plan, rate) lage

**Release se pehle:**
- [ ] `.env` git history mein kabhi nahi gaya (`git log -p -- .env` khali)
- [ ] Production secrets alag aur strong
- [ ] CORS allowlist sahi, `*` nahi
- [ ] Cookie `httpOnly`, `secure`, sahi `sameSite`
- [ ] `trust proxy` set
- [ ] Rate limits live par test kiye
- [ ] `npm audit` mein high/critical nahi
- [ ] Helmet on, `x-powered-by` band
- [ ] Atlas user minimum permission
- [ ] AI provider par budget alert, `AI_ENABLED` kaam karta hai
- [ ] Terms, Privacy, 18+ checkbox
- [ ] Non-member / non-owner ke saath manual attack test (testing.md)

## 12. Open decisions

| Decision | Default |
|---|---|
| `sameSite` none ya domain ke saath lax | Abhi `none`, domain milte hi `lax` |
| 18+ gate ya parental consent | 18+ checkbox |
| Login limiter email + IP | Recommended |
| CSP kab | v1.1 |
| Error monitoring tool | TBD |
| Analytics tool | TBD (privacy-friendly) |
| DOB store karna ya sirf 18+ flag | Abhi DOB, lawyer se confirm |
| Turnstile ya sirf checkbox | Turnstile signup par |
| Security question (email reset aane tak) | Rakho, answer hash, strict limiter |
