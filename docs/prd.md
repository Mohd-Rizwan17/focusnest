# FocusNest: PRD

Version 0.1 | 26 Nov 2026 | Owner: Mohd Rizwan
Related docs: architecture.md, api.md, phases.md, design.md

---

## 1. Ek line mein

FocusNest ek virtual co-study platform hai. Dost ek room mein 6-digit code se join karte hain, sabka Pomodoro timer server se sync chalta hai, aur room ke andar chat, doubt board, AI helper, notes aur stats milte hain.

Ye practice project nahi hai. Maqsad hai ek real product jo bade scale par students use karein, aur baad mein freemium (Pro plan) se income aaye.

## 2. Problem

Students akele padhte hain to focus toot jata hai. Discord ya WhatsApp par study group banate hain to teen cheezein bigadti hain:

- Sabka timer alag chalta hai. Koi 25 min mein break leta hai, koi 40 mein. "Saath padh rahe hain" wali feeling nahi aati.
- Doubt chat mein aata hai aur 10 message neeche dab jata hai. Jo dost us waqt padh raha hai wo disturb hota hai, aur jo offline hai use doubt milta hi nahi.
- Padhai ka koi record nahi. Kitna focus kiya, streak kitni hai, kis subject par kitna time gaya, kuch pata nahi chalta.

FocusNest in teeno ko ek jagah solve karta hai: **ek shared timer, doubts jo baad mein bhi answer ho sakte hain, aur apna study record.**

## 3. Users

**Pehle target:** coding aur placement prep karne wale students (DSA, React, Node, interview prep). Ye log already online padhte hain, groups mein kaam karte hain, aur doubts ki bhasha (code, links) hum samajhte hain.

**Baad mein:** doosre exams (JEE, NEET, UPSC, college semester), phir institutes aur communities.

| Persona | Kya chahta hai | FocusNest se kya milta hai |
|---|---|---|
| Solo prep wala student | Akele padhte waqt discipline | Room mein baithkar timer, streak, stats |
| Study group (3 se 10 dost) | Saath padhna, doubts share karna | Shared timer, chat, doubt board |
| Room owner / mentor | Group ko chalana | Timer control, member remove, invite |
| Offline friend | Baad mein doubt ka jawab dena | Doubt board par pending doubts |

## 4. Features

### v1 (pehla release)

1. **Auth aur onboarding:** signup (full name, username, email, password + confirm, security question), login (email ya username), logout, JWT access + refresh, bcrypt. Signup ke baad 3-step onboarding: "Aap kaun ho" (School / College / Institute card), details (class ya course, school/college naam, DOB, purpose), Terms popup. v1 mein sirf 18+
2. **Rooms:** create (naam, timer preset, public/private, join policy: open ya approval), 6-digit code se join, invite link, leave, max 3 active rooms per free user. **Join request:** "approval" rooms mein owner accept/decline karta hai (request 10 min mein expire). **Remove:** owner kisi ko hataye to wo ban list mein jata hai, room ka code badal jata hai, aur wo sirf request bhejkar wapas aa sakta hai. Khud leave karne par koi block nahi
3. **Synced timer:** server `startedAt` + `duration` rakhta hai. Sirf owner start/pause/reset karta hai. Refresh ya late join par bhi sahi time dikhe. Focus 60 min ya usse zyada ho to break kam se kam 5 min
4. **Participants aur presence check:** kaun online hai, kaun break par hai, apna subject. 60 min+ ke focus timer mein beech-beech mein "Kya aap yahan hain?" popup (15 sec). Jawab na aane par step-by-step action (inactive, room se hatna, 30 min cooldown). Poora room kabhi band nahi hota
5. **Chat:** room chat (timer se alag). Har user ke messages ke beech 1 second ka gap, spam pakde jane par 4 second slow mode. Har room mein sirf aakhri 100 messages rehte hain (naya aaye to sabse purana delete)
6. **Doubt board:** card = title, subject tag, code ya link, status (Open/Solved), replies
7. **AI helper:** doubt par pehla jawab, hamesha "AI answer, not verified" label ke saath. Free user ko 5 per din
8. **Notes aur links:** apne notes, study links, solved doubt se note banana
9. **Stats:** focus time, streak, 14 hafte ka heatmap, subject-wise time, room leaderboard
10. **Dashboard, landing page, 404:** time-of-day sky wali greeting
11. **Polish:** loading skeletons, toasts, form validation, dark mode ke tokens
12. **Rate limits aur plan limits:** `config/limits.js` se, payment ke bina

> **Password recovery (28 Nov ko tay):** v1 mein security question se (jawab hash hota hai), isse email service ki zarurat nahi. Email se reset v1.1 mein. Terms/Privacy pages onboarding ke saath aate hain.

### 28 Nov ke badlav (naye faisle)

Naye idea docs mein jode gaye. Jahan maine apna alag suggestion diya, wahi version likha hai. `memory.md` mein "Rizwan ka idea vs docs ka version" table hai.

- Join request approval (room par on/off), ban list, remove par code change
- Presence check 60 min+ ke focus timer mein, step-by-step action, poora room kabhi band nahi
- Chat: 1 sec gap, spam par slow mode, aakhri 100 messages
- Naya signup + 3-step onboarding (role, details, Terms popup), username, security question
- Sirf 18+ (v1). School card "jaldi aa raha hai"

### v1.1 (launch ke 1-2 mahine baad)

- Email verification, password change, Google login
- Room ke andar "My tasks" (blueprint mein hai)
- Study library mein file upload (PDF), iske liye storage chahiye (Cloudinary ya S3)
- Doubt par reply aane par notification (in-app, phir email)
- Dark mode toggle (colors v1 mein ready rahenge)
- Block/report option, logout from all devices
- School student ke liye parental consent flow (13 se 17 saal), tab School card chalu hoga
- Email se password reset (security question ke alawa)
- Presence check ki fine-tuning (false positives dekh kar)

### v2

- Pro plan aur Razorpay payment
- YouTube video ka AI summary
- Flashcards aur quiz, spaced repetition
- Communities / institutes (batch ke liye rooms)
- PWA (install karna, notifications)
- Redis (rate limit store, socket scaling)

## 5. User stories

Format: main ___ hoon, mujhe ___ chahiye, taaki ___.

1. Main student hoon, mujhe 2 minute mein room ban kar dost ko code bhejna hai, taaki hum saath shuru kar sakein.
2. Main owner hoon, mujhe timer start/pause/reset karna hai, taaki sab ek hi waqt par focus karein.
3. Main member hoon, mujhe refresh karne par bhi sahi timer dikhna chahiye, taaki mera session toot na jaye.
4. Main late join karne wala hoon, mujhe baaki sabke saath wahi countdown dikhna chahiye, taaki main beech mein se join kar sakoon.
5. Main focus mein hoon, mujhe doubt chat mein nahi, alag board par daalna hai, taaki kisi ka focus na tute.
6. Main offline tha, mujhe wapas aakar pending doubts dekhne hain aur jawab dena hai.
7. Main doubt puchne wala hoon, mujhe AI se turant pehla jawab chahiye, aur ye bhi pata ho ki wo verified nahi hai.
8. Main dost hoon, mujhe AI ke jawab par "Looks right" ya "Wrong" dena hai, taaki sahi jawab upar aaye.
9. Main doubt solve hone par usse apna note bana sakta hoon, taaki baad mein revision ho.
10. Main apni streak aur heatmap dekhna chahta hoon, taaki roz padhne ka mann bane.
11. Main apna daily goal set karna chahta hoon (jaise 2 ghante) aur dashboard par progress dekhna chahta hoon.
12. Main apna account delete kar sakta hoon, aur mera data hat jata hai.

## 6. Income plan

**Model:** freemium. Free plan hamesha chalega, Pro plan baad mein.

| | Free | Pro (v2) |
|---|---|---|
| AI answers per din | 5 | 100 |
| Active rooms | 3 | 20 |
| Notes | 50 | 1000 |
| Baaki | Sab core features | Extra limits, aage chal kar summary/quiz |

- Ye numbers `config/limits.js` mein hain. Payment ka code abhi nahi banana, bas `User.plan = "free"` rakhna aur limits wahin se padhna.
- **Price abhi decide nahi hai.** Pehle dekho kaun si limit log sabse zyada hit karte hain, phir price tay karo. Student-friendly rakhna zaruri hai. Placeholder: `₹[PRICE]/month`.
- **Kab shuru karein:** jab free limits real users ko actually rok rahi hon, aur AI ka kharcha dikhne lage. Tab Razorpay jodo.
- **Baad ki income:** institutes aur communities ke liye batch plan (v2).
- **Ads nahi** (v1 aur v2 dono mein). Focus app mein ads se product bigadta hai, aur kam umar ke users ke liye legal dikkat bhi hai (security-risk.md dekho).

## 7. Non-goals (ye v1 mein nahi banega)

- Video ya voice call
- Payments, Pro plan ka asli checkout
- Native mobile app (PWA baad mein)
- Social feed, follow system, public profiles
- AI ka doubt ko khud "Solved" mark karna. Solved sirf insaan karega
- File upload (v1.1)
- Admin dashboard. Shuru mein MongoDB Atlas aur Compass se kaam chalega
- Multiple languages ka UI
- Exam-wise course content

## 8. Success metrics

Ye shuruaati targets hain, andaza hai. 4 hafte ka real data aane ke baad badlo.

| Metric | Matlab | Shuruaati target |
|---|---|---|
| Activation | Signup ke 24 ghante mein ek focus phase poora kiya | 40% |
| Week-1 retention | Signup ke baad 7 din ke andar wapas aaya | 25% |
| Active rooms | Hafte mein jin rooms mein 2 ya zyada log the | Badhta hua |
| Focus time | Active user ka hafte ka average focus | 3 ghante+ |
| Doubt response | Doubt ka pehla insani reply 24 ghante mein | 50% |
| AI quality | AI answers jinhe friends ne "Looks right" kaha | Track karo, target baad mein |
| AI cost | Active user per mahina AI ka kharcha | Pro revenue se kam |
| Timer accuracy | Do browsers ke timer mein farq | 1 second se kam |
| Reliability | API p95 (cold start ke bina) | 500 ms se kam |

## 9. Risks

| Risk | Kyun hoga | Kya karenge |
|---|---|---|
| **Khaali rooms** | Naye app mein koi nahi hota, room mein akela baithna bekar lagta hai | Solo mode bhi achha chale (akele bhi timer, stats, notes kaam karein). Pehle apne batch / Sheryians ke dost se shuru karo. Invite link WhatsApp par share ho. Public rooms list. Owner fixed time par "Daily DSA Grind" room chalaye |
| **AI cost** | Har doubt par API call, abuse ho sakta hai | Daily limit (MongoDB mein count), input length limit, burst limit, provider par monthly budget alert, `AI_ENABLED` kill switch |
| **Competition** | Discord study servers, Forest, Focusmate, Notion timers, YouTube study streams | Hum generic study app nahi hain. Focus: coding/placement, async doubt board, AI ka pehla jawab + dost verify, solved doubt se note |
| **Render free sleep** | 15 min inactivity par server so jata hai, pehla request 30-60 sec leta hai | Timer state MongoDB mein hai (memory mein nahi). "Server jag raha hai" message dikhao. Real users aane se pehle paid instance (deployment.md) |
| **Kam umar ke users** | Students 18 se kam bhi ho sakte hain, DPDP law ke tahat alag rules | Onboarding mein DOB se 18+ check, 18 se kam ka account delete, School card v1 mein band. Parental consent v1.1 (security-risk.md) |
| **Akela developer** | Scope bada hai | Phases mein kaam, har phase ka "done" tay (phases.md), v1.1 aur v2 ko rokna |
| **Cheating in stats** | Koi timer chalakar so jaye | Focus time sirf tab count hota hai jab user connected ho aur timer focus mein chal raha ho. 60 min+ timer mein presence check (inactive, phir room se hatna, phir 30 min cooldown) aur minimum 5 min break. Poora room kabhi band nahi hota. Leaderboard par bharosa kam rakho |

## 10. Open decisions

Ye `memory.md` mein bhi track honge.

- Email service ka provider (email se password reset v1.1 ke liye)
- Cloudflare Turnstile (free) signup par bot check ke liye
- AI provider (Gemini free tier ek option, par uska data policy dekh lena)
- 18+ age gate ya parental consent ka rasta
- Domain naam (cookies aur email ke liye kaam aayega)
- Pro price
