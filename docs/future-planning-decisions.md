# FocusNest: Future Planning aur Decisions

Version 0.2 | 28 Nov 2026
Related docs: prd.md (v1, v1.1, v2), memory.md (pending decisions), phases.md

Do kaam: (1) v1 ke baad kya banega, kab, kis shart par; (2) faisle ka record, taaki baad mein yaad rahe "ye kyun chuna tha".

---

## 1. Roadmap

| Version | Kya | Kab shuru karna |
|---|---|---|
| **v1** | Phase 0 se 9 (phases.md). Auth, onboarding, rooms, timer, chat, doubts, AI, notes, stats | Ab |
| **v1.1** | Neeche section 2 | v1 live hone aur 4 hafte ka data aane ke baad |
| **v2** | Neeche section 3 | Jab free limits users ko actually rokne lagein |
| **Baad mein** | Section 4 (ideas) | Jab users maange |

Rule: ek baar mein ek version. v1.1 ki cheez v1 mein mat ghusao.

## 2. v1.1 (launch ke 1-2 mahine baad)

| Feature | Kyun | Shart (kab) |
|---|---|---|
| Email se password reset | Security question akela weak | Email provider tay ho |
| Email verification, password change, Google login | Account ki safety aur aasani | Signups steady ho |
| School students (13 se 17) ke liye parental consent | Bada user group | Lawyer se DPDP flow confirm ho |
| "My tasks" room ke andar | Blueprint mein hai | Users maange |
| File upload (PDF) library mein | Study library poori | Storage tay (Cloudinary / S3) |
| Notifications (doubt par reply) in-app, phir email | Offline friends ko wapas laana | Doubt board use ho raha ho |
| Dark mode toggle | Tokens ready hain | Phase 7 ke baad |
| Block / report, logout all devices | Safety | Abuse dikhe |
| Presence check fine-tuning | False positives dekhkar numbers badlo | 2 hafte ka log mil jaye |
| CSP headers | Aur security | Socket connection test ke saath |
| Playwright e2e | Regression | Core flow stable ho |

## 3. v2

| Feature | Trigger | Dhyan dene wali baat |
|---|---|---|
| Pro plan + Razorpay | Free limits (AI, rooms, notes) log hit kar rahe hon, AI cost dikh raha ho | Price users ke data se. Webhooks, refund, invoice, GST ka alag kaam |
| YouTube video summary | Library use ho rahi ho | AI cost, video ki length limit |
| Flashcards, quiz, spaced repetition | Notes ka use ho | Notes se auto-generate |
| Communities / institutes (batch plan) | Koi institute ya batch maange | Alag billing, admin role, bulk invite |
| PWA | Mobile usage zyada | Install, offline shell, notifications |
| Redis | Ek se zyada Render instance chahiye, ya rate limit restart par reset ho raha ho | Socket.io Redis adapter, presence Redis mein |
| Admin dashboard | Support requests badhein | Abhi Atlas/Compass kaafi |
| Analytics (privacy-friendly) | Product decisions ke liye data | Cookie-free tool |

## 4. Idea parking lot

Ye abhi ideas hain, plan nahi. Mann kare to yahan likho, code mat likho.

- Dino jaisa mini game jab server jag raha ho (Phase 7 mein chhota version, baaki baad mein)
- Daily DSA Grind jaise fixed-time public rooms (owner ke bina)
- Room themes ya ambient sounds (lo-fi)
- Weekly report email ("is hafte 11 ghante focus")
- Streak freeze ya badges
- Doubt par upvote, "best answer" ka reputation
- Study room ke andar shared whiteboard / code snippet editor
- Referral ("dost ko bulao")
- Exam-wise content (JEE, NEET, UPSC) jab school/dusre exams khulein

## 5. Faisla kaise likhein (template)

Koi bhi bada faisla (stack, limit, design, security) is format mein likho:

```
### D-<number>: <chhota title>   (tareekh)
Sawal: <kya tay karna tha>
Options: A) ...  B) ...  C) ...
Faisla: <jo chuna>
Kyun: <ek-do line>
Kya ban sakta hai: <risk ya kab dobara dekhna hai>
Status: Decided / Pending / Badal diya (D-xx se)
```

Faisla badle to purana mita mat, "Badal diya" likho aur naya D-number banao.

## 6. Faislon ka record

### Decided

| # | Faisla | Kyun | Kab |
|---|---|---|---|
| D-1 | MERN + Socket.io, JavaScript | Rizwan ka stack, jaldi shuru | 26 Nov |
| D-2 | Timer: server `startedAt` + `durationMs`, client formula se nikale | Refresh/late join par sahi, server so jaye to bhi DB se | 26 Nov |
| D-3 | Deploy: Vercel + Render + Atlas | Free se shuru, simple | 26 Nov |
| D-4 | Refresh cookie `sameSite none` (env se), domain par `lax` | iPhone Safari ki cookie dikkat | 26 Nov |
| D-5 | Free `{ aiPerDay 5, activeRooms 3, notes 50 }`, Pro `{ 100, 20, 1000 }`, `config/limits.js` | Payment ke bina hi plan ready | 26 Nov |
| D-6 | AI jawab hamesha "not verified", sirf insaan Solved mark kare | Honesty aur trust | 26 Nov |
| D-7 | Zod validation, Vitest | Socket + REST dono, ES modules | 26 Nov |
| D-8 | Join request approval (room par on/off), ban + code change on remove | Private rooms ki safety | 28 Nov |
| D-9 | Presence check: halki ladder (inactive, hatna, 30 min cooldown), room kabhi band nahi | Ek ki galti se baaki ko nuksan nahi, public tag nahi | 28 Nov |
| D-10 | Chat: 1 sec gap, spam par 4 sec slow mode, rolling 100 messages | Normal baat dheemi nahi, DB saaf | 28 Nov |
| D-11 | Onboarding 3 step, DOB, Terms popup, `onboarding.step` server par | Terms zaruri, beech mein chhodne par wahin se | 28 Nov |
| D-12 | v1 mein 18+ only, School card disabled | Parental consent bada kaam (v1.1) | 28 Nov |
| D-13 | Password recovery security question se (answer hash), email reset v1.1 | Email provider pending | 28 Nov |
| D-14 | Turnstile signup par | Checkbox akela bot nahi rokta | 28 Nov |
| D-15 | TypeScript (strict), client aur server dono. Server: `tsx` dev, `tsup` build, `tsc` typecheck | Realtime events aur API shapes ke types, galtiyan compile time par | 28 Nov |

### Pending

| # | Sawal | Meri recommendation | Kab tak |
|---|---|---|---|
| P-1 | ~~TypeScript ya JavaScript~~ | Tay (D-15) | Done |
| P-2 | AI provider | `askAi` abstract, provider ki data policy padho | Phase 5 se pehle |
| P-3 | Email provider | Resend ya Brevo free tier | v1.1 |
| P-4 | Domain naam | Jaldi lo (cookie ke liye) | Deployment se pehle |
| P-5 | Vercel Hobby commercial use ke liye nahi | Income se pehle Pro ya alag host | Income se pehle |
| P-6 | Atlas backup | Paid tier ya `mongodump` | Real users se pehle |
| P-7 | Global rate limit ka final number | Logged-in user par 600 / 15 min | Launch se pehle |
| P-8 | DOB store ya sirf "18+ confirmed" flag | Lawyer se, flag behtar (data kam) | Phase 1 se pehle |
| P-9 | Pro ka price | User data dekh kar | v2 |
| P-10 | AI free limit 5 ya 3 | Pehle 5, usage dekh kar | Launch ke baad |
| P-11 | Error monitoring (Sentry) | Optional | Phase 9 |

## 7. Kab decision dobara dekhna hai

- Real users aane ke 4 hafte baad: limits, presence check ke numbers, AI cost
- Jab koi limit zyada logon ko rok rahi ho: `config/limits.js`
- Jab Render ya Atlas free ki seema dikhe: paid par jao
- Jab koi security ya privacy dikkat aaye: foran `security-risk.md`
