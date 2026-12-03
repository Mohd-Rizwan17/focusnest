# FocusNest: Design

Version 0.1 | 26 Nov 2026
Source: `FocusNest_design_blueprint.pdf` (12 pages)
Related docs: architecture.md (folder structure), rule.md, prd.md

---

## 1. Design ka ek rule

**Ek rang ka ek hi matlab.**

- Green = focus, timer, success
- Amber = break, warning
- Indigo = action (buttons, links, selected state)
- Red = remove, delete, error

Look: light, calm, kam shor. Koi bhi rang sirf sajawat ke liye nahi.

## 2. Colors

### Light mode

| Token | Hex | Kahan |
|---|---|---|
| `ground` | `#F4F5F1` | Page background |
| `card` | `#FFFFFF` | Cards, panels |
| `line` | `#E2E4DE` | Borders |
| `ink` | `#14171A` | Headings, main text |
| `muted` | `#5B6168` | Secondary text |
| `danger` | `#B42318` | Remove, delete, error |
| `focus` | `#0F7B5F` | Timer, success, focus buttons |
| `break` | `#B45309` | Break, warnings |
| `action` | `#4338CA` | Primary buttons, links |
| `focus-tint` | `#E3F3EC` (text `#0B5E48`) | Focus chips, backgrounds |
| `break-tint` | `#FBEFD9` (text `#8A3F06`) | Break/Open chips |
| `action-tint` | `#ECEBFB` (text `#3730A3`) | Selected nav, subject chips |
| `input-border` | `#8A9088` | Input borders (3:1 contrast ke liye) |

### Dark mode

Blueprint mein ye 7 diye hain:

| Token | Hex |
|---|---|
| `ground` | `#0E1311` |
| `card` | `#161C19` |
| `line` | `#2A322E` |
| `text` (ink) | `#E8ECE9` |
| `focus` | `#3DD6A3` |
| `break` | `#F2A93B` |
| `action` | `#8F8AF2` |

Baaki dark tokens blueprint mein nahi the. **Ye proposed hain, contrast check karke final karna:**

| Token | Proposed |
|---|---|
| `muted` | `#9AA5A0` |
| `danger` | `#F97066` |
| `input-border` | `#6B756F` |
| `focus-tint` | bg `#12332A`, text `#7BE5C2` |
| `break-tint` | bg `#3A2A10`, text `#F5C77E` |
| `action-tint` | bg `#25244A`, text `#B8B5F7` |

Dark mode ka **toggle v1.1** mein aayega, par tokens v1 se hi CSS variables mein rakho. Aise baad mein kuch todna nahi padega.

### CSS variables (`styles/index.css`)

```css
:root {
  --ground: #F4F5F1;  --card: #FFFFFF;  --line: #E2E4DE;
  --ink: #14171A;     --muted: #5B6168; --danger: #B42318;
  --focus: #0F7B5F;   --break: #B45309; --action: #4338CA;
  --focus-tint: #E3F3EC;  --focus-tint-text: #0B5E48;
  --break-tint: #FBEFD9;  --break-tint-text: #8A3F06;
  --action-tint: #ECEBFB; --action-tint-text: #3730A3;
  --input-border: #8A9088;
}
[data-theme="dark"] {
  --ground: #0E1311;  --card: #161C19;  --line: #2A322E;
  --ink: #E8ECE9;     --muted: #9AA5A0; --danger: #F97066;
  --focus: #3DD6A3;   --break: #F2A93B; --action: #8F8AF2;
  /* tints aur input-border: upar proposed table se */
}
```

Tailwind mein inhein naam do (`bg-card`, `text-ink`, `text-focus`, `border-line`). Tailwind v4 mein CSS ke andar `@theme` se, v3 mein `tailwind.config.js` ke `extend.colors` se.

**Contrast:** text 4.5:1, bade text (24px+) aur UI borders 3:1. Ye combos build ke waqt axe ya Lighthouse se check karo: `muted` on `ground`, white on `focus`, white on `break`, `*-tint-text` on `*-tint`.

## 3. Typography, spacing, shape

| Cheez | Value |
|---|---|
| Font | Inter (UI), JetBrains Mono (sirf timer ke digits) |
| Page ka bada heading | 36 se 48, bold ("Study together") |
| Section heading | 24, semibold |
| Body | 16, line height 1.5 |
| Caption | 12 (labels, hints) |
| Timer digits | JetBrains Mono, bada, `tabular-nums` (taaki digits hilein nahi) |
| Spacing | 8px grid (4, 8, 16, 24, 32, 48) |
| Button | height 44px, radius 10 |
| Input | height 44px, radius 10, border `input-border` |
| Card | radius 14, 1px `line` border, padding 16 se 24 |
| Chips | pill (radius full), 12px text, tint bg |

### Buttons

| Type | Style | Kahan |
|---|---|---|
| Primary | `action` bg, white text | Create room, Sign up, Ask doubt, Log in |
| Focus | `focus` bg, white text | Start session, Pause, Join (live room) |
| Secondary | white bg, `line` border, ink text | Cancel, Reset, Join with code, Invite |
| Ghost | text only, `action` colour | Skip, links |
| Danger | white bg, `danger` border + text | Remove member, Leave, Delete account |

### Chips

`Open` = break-tint. `Solved` = focus-tint. Subject (`DSA`, `React`, `Node`) = action-tint. Plan chip (`Free plan`) = action-tint. Avatar circle (initials `MR`): focus-tint, action-tint, break-tint mein baari baari.

### Input

Label upar, hamesha dikhta (placeholder label nahi). Error: border `danger` + neeche 12px `danger` text ("Wrong email or password. Try again."). Focus ring: 2px `action`.

## 4. Pages

| # | Page | Route | Mukhya cheezein |
|---|---|---|---|
| 1 | Landing | `/` | Navbar (logo, How it works, Log in, Sign up free), hero "Study together. Stay on track.", buttons (Create a room, Join with code), live room preview card (timer ring, code chip, avatars), 3 feature cards (Synced timer, Doubt board, AI helper), footer |
| 2 | Login | `/login` | Split screen: left green panel ("A quiet room, always open."), right card (Welcome back, Email, Password, error, Log in, "New here? Create account") |
| 3 | Dashboard | `/dashboard` | Greeting sky banner (+ Join with code, Create room), 3 stat cards (Focus today, Streak, This week), "Focus this week" bars, "Live rooms" list with Join, plan bar ("AI answers today: 3 of 5 used") |
| 4 | Study room | `/rooms/:roomId` | Header (naam, code chip, Invite, Leave). 4 sections: 1 People, 2 Synced timer (ring, Pause, Reset, owner-only note), 3 My tasks, 4 Chat (+ Doubts badge) |
| 5 | Doubt board | `/doubts` (room filter) | Filters (All, Open, Solved), doubt cards (title, status chip, subject chip, asker, AI answer box with Looks right / Wrong), "Ask a doubt" form (Title, Code or link, Ask doubt, "2 of 5 AI answers left today") |
| 6 | Notes | `/notes` | Search, New note, subject filter chips, note cards, "Study library" (Video / PDF rows, "Added by Aman", "AI summary soon" chip) |
| 7 | Stats | `/stats` | Week/Month/Year, 4 stat cards (Total focus, Longest streak, Sessions, Best time), 14-week heatmap, By subject bars, Leaderboard |
| 8 | Profile | `/profile` | Avatar + streak chip, Details form (Name, Email, Daily focus goal, Save changes), plan card (Notify me about Pro), Log out, Delete account |
| 9 | Create-room popup | modal | Room name, Timer (25/5, 50/10, Custom), Who can join (Anyone / Only with code), hint, Cancel, Create room |
| 10 | Mobile room | `/rooms/:roomId` (mobile) | Timer, My tasks, top-right 3-dot menu |
| 11 | 404 | `*` | Simple message + "Home par jao" button |
| 12 | Register | `/signup` | Step 1 of 3: Full name, Username (live "available hai" check), Email, Password (show/hide icon), Confirm password (mismatch error), Security question + answer, Next. Turnstile human check |
| 13 | Onboarding: Aap kaun ho | `/onboarding` | 3 cards: School ("Jaldi aa raha hai", disabled), College, Institute. Selected card par indigo border + tint |
| 14 | Onboarding: details | `/onboarding` | Role ke hisaab se fields (college: naam, course + year; institute: naam, course/batch), DOB, purpose chips (Exam prep, Skills, Placement, Kuch aur), "Terms padho aur submit karo" |
| 15 | Join request | Room mein | Requester: code, "Send request", amber "Pending" card. Owner: People card mein "Join requests (N)" list, Accept / Decline |
| 16 | Presence check popup | Room overlay | Motivation line, "Main yahan hoon" button, 15 sec ki progress bar |

Naye screens ka design canvas: https://claude.ai/artifact/ThizYDrCJUDSfutsULvpst (join request, register, "Aap kaun ho", details + Terms popup). Presence popup ka mockup abhi nahi bana.

**"My tasks"** blueprint mein hai par v1 feature list mein nahi (prd.md: v1.1). Room page par placeholder card ya chhupa kar rakho, Phase 7 mein dekhna.

**Sessions stat** = poore hue pomodoros ki sankhya.

### Sab pages par ye states zaruri

| State | Kaisa |
|---|---|
| Loading | Skeleton (kisi bhi spinner se behtar), card jaisi shape |
| Empty | Chhota message + ek action ("Koi room nahi. Create room"), emoji nahi chahiye |
| Error | Message + "Retry" button |
| Server sleeping | "Server jag raha hai, 30 second mein ho jayega". Phase 7 mein ek chhota Dino-jaisa game: sirf tab dikhao jab request 3 sec se zyada le. Chhota version pehle (animation + message), game baad mein. Space ya tap se chale. `prefers-reduced-motion` par game nahi, sirf message. "Internet nahi hai" ka alag message (Render sleep ke saath mix mat karo) |

## 5. Study room layout

**Desktop (3 columns):**

- Left: People (avatar, naam, role/subject, status dot: green = online, amber = break)
- Middle: Synced timer card (ring + "Focus 25/5" + Pause/Reset), neeche My tasks
- Right: Chat (header mein "Doubts N" chip, messages, input neeche)

Timer ring green hai focus mein. **Break phase mein ring aur label amber** ho jaate hain (colour = meaning). Owner ko Start/Pause/Reset dikhte hain. Members ko ye buttons nahi dikhte, uski jagah sirf status ("Owner controls the timer").

## 6. Mobile

- **Neeche ka nav bar nahi hai.**
- Top-right mein **3-dot button** (44px tap area). Ye side menu kholta hai.
- Menu items: **Timer, People, Chat, Doubts, Notes, Stats, Profile**, ek divider, phir **Leave room** (danger colour).
- Menu **glass effect**: `backdrop-filter: blur(16px)` + halki safed parat (`rgb(255 255 255 / 0.7)`), 1px line border, radius 16+, soft shadow. Selected item ke peeche action ya focus tint.
- Fallback: `backdrop-filter` support na ho to solid `card`.
- Room ka background halka green aur indigo ka soft gradient.
- Menu band: bahar tap, Esc, ya item chunne par. Khulte hi focus pehle item par, band hone par 3-dot button par wapas.
- `aria-expanded`, `aria-haspopup="menu"` button par, items `role="menuitem"`.

## 7. Greeting sky (dashboard)

Dashboard banner ke upar user ke **local time** ke hisaab se aasman.

| Time | Naam | Dikhta hai | Greeting |
|---|---|---|---|
| 5 AM se 11 AM | Sunrise | Halka neela se peela-narangi, hara pahad ki line, suraj uthta hua | Good morning, {name} |
| 11 AM se 4 PM | Bright sun | Gehra neela, tez suraj (kone mein), baadal | Good afternoon, {name} |
| 4 PM se 8 PM | Sunset | Jamuni se gulabi se narangi, suraj girta hua, gehra pahad | Good evening, {name} |
| 8 PM se 5 AM | Night | Gehra neela, chaand, taare | Good night, {name} |

### Animation (natural speed, ek baar)

- **Suraj:** page khulne par horizon se apni jagah tak **dheere** uthta hai (sunrise ke liye), ya girta hai (sunset). Phir **ruk jata hai**. Ye loop nahi hai.
- Suraj ki aakhri jagah **us period mein abhi kitna time hua** us hisaab se: jaise 5:30 AM par suraj neeche, 10:30 AM par upar. `getSkyPeriod(date)` ek pure function hai jo period aur progress (0 se 1) deta hai.
- **Baadal:** dheere sarakte hain (60 second ka loop, linear).
- **Taare:** twinkle (opacity 0.4 se 1, 3 se 5 second, har taare ka alag delay).
- **Chaand:** ek baar aasman mein aata hai aur ruk jata hai.
- Speed ek constant mein (`SKY_TRAVEL_MS`, shuru mein 25 second, "natural" lagne tak tune karo).
- **Reduced motion:** `prefers-reduced-motion: reduce` par sab animation band. Aasman final jagah par ruka hua dikhta hai. Ye CSS media query + `useReducedMotion` hook dono se.
- Sirf `transform` aur `opacity` animate karo (smooth, GPU par). Aasman `aria-hidden="true"` (decorative), greeting text real heading hai.
- Greeting ka text sky ke upar padhne layak ho (white text, gradient par contrast check).

## 8. Animation map

Kahan, kya, kaise. Sab kuch `prefers-reduced-motion` par band ya instant ho jaye.

| Jagah | Kya hilta hai | Kab | Kaise |
|---|---|---|---|
| Dashboard sky | Suraj, baadal, taare | Page load par | Upar section 7 |
| Timer ring | Ring ka hissa kam hota hai | Har second | SVG `stroke-dashoffset`, CSS transition linear 1s, `remaining/phaseTotal` se |
| Phase change (focus to break) | Ring aur label ka rang | Phase khatam par | Colour transition 300ms + toast |
| Timer digits | Kuch nahi | Hamesha | Digits ke chalne par jhatka na lage (`tabular-nums`) |
| Stats bars | Neeche se upar badhte hain | Page load par ek baar | `scaleY` 400ms ease-out, har bar ka 30ms stagger |
| Heatmap | Fade in | Page load par | Opacity 300ms |
| Modal (Create room) | Fade + halka scale (0.96 se 1) | Khulne par | 150 se 200ms. Band hone par fade out |
| Toast | Slide + fade | Aane/jaane par | 200ms, 4 second baad band |
| Mobile menu | Right se slide + blur fade | Khulne par | 200ms ease-out |
| Chat message | Halka fade + 4px upar | Naya message | 150ms |
| Skeleton | Shimmer | Loading mein | 1.5s loop (reduced motion mein sirf halka pulse nahi, bilkul static) |
| Buttons | Rang halka badalta hai | Hover/press | 120ms, active par 0.98 scale |
| Landing hero card | Ring ek baar bharti hai | Page load | 800ms |

Animation library zarurat nahi, sab CSS se ho jayega. Agar kuch complex chahiye ho to `/motion-example` dekho (section 10).

## 8.5 Naye flows ka UI

**Terms popup:** `role="dialog"`, `aria-modal`. Andar ek scroll box. Checkbox `disabled` jab tak `scrollTop + clientHeight >= scrollHeight - 8`. Checkbox ke baad hi Submit khulta hai. Terms ka asli text lawyer se (design mein placeholder).

**Register:** password field mein show/hide icon button (`aria-label="Show password"`, 44px). Confirm mismatch par field border `danger` aur neeche error. Username par typing ke 400ms baad `available` check (green text "Username available hai" ya red).

**Onboarding:** upar "Step N of 3". Back aur Next. Aadha chhodne par wapas aane par wahin se (server `onboarding.step`). Progress dashboard par jaane se pehle zaruri.

**Join request (owner):** People card mein "Join requests (N)" badge, naya request aane par toast. Har row: avatar, naam, role + institution, Accept (focus green), Decline (danger outline). Jise pehle hataya gaya tha uske naam ke saath break-tint chip "Pehle remove kiya gaya tha". Requester ke liye Pending card (break-tint), reject par message "Owner ne request accept nahi ki".

**Presence popup:** `role="alertdialog"`, room ke upar halka overlay. Ek chhoti motivation line (constants mein 10-15 lines, random), bada "Main yahan hoon" button, 15 sec ki amber progress bar. Screen reader ko `aria-live="assertive"` ek baar. Popup na dikhe (tab hidden) to bhi server ka 15 sec ka window chalta hai. Pehle miss par member ke naam ke saath grey "Inactive" dot aur ek button "Main yahan hoon" jisse wapas active.

**Chat slow mode:** input ke neeche chhota text "4 second ka gap" jab slow mode ho. Input disabled nahi, bas send button 4 sec ke liye wait.

## 9. Accessibility

- Text contrast 4.5:1, bade text aur UI borders 3:1
- Touch targets kam se kam **44x44px**
- Asli `<button>`, `<a>`, `<label>`, `<input>`. `div` ko button mat banao
- Har input ka `<label>` (placeholder label nahi). Error `aria-describedby` se jude
- Modal: focus andar fasa rahe, Esc se band, band hone par trigger par wapas, `role="dialog"` + `aria-modal`
- Keyboard se poora app chale, focus ring hamesha dikhe
- Timer: har second screen reader ko mat bolo. `aria-live="off"` timer par. Sirf phase badalne par `aria-live="polite"` message ("Break shuru hua")
- Rang akele matlab nahi batata: status ke saath text bhi ("On break", "Solved")
- `prefers-reduced-motion` ka respect (section 7 aur 8)
- Images/icons jo sirf sajawat hain: `aria-hidden`. Jo matlab rakhte hain: label

## 10. UI preference memory

Ye Rizwan ki pasand hai. Naya UI banate waqt (aur kisi AI tool ko dete waqt) ye saath rakho.

**UI ki pasand:**
- Clean, modern, responsive. Blueprint ke hisaab se, screenshot diya ho to usse match
- Light aur calm, ek rang ka ek matlab
- Mobile par neeche ka nav bar nahi, top-right 3-dot glass menu
- Dashboard par time-of-day sky, natural speed, ek baar chalne wali animation
- Components chhote, consistent, reusable. Over-engineering nahi

**Code ki pasand:**
- Existing structure aur naming nahi badalni
- Clean, readable code, kam comments, AI jaisa na dikhe
- React routes: `createBrowserRouter` + `RouterProvider`, `AppRoutes` mein `MainLayout` wrapper `"/"`, nested children, catch-all `"*"` NotFound

**Inspiration shortcuts (jab chahiye ho tab):**

| Command | Site | Kis liye |
|---|---|---|
| `/motion-example` | https://motion.dev/examples | React/JS/Vue animation snippets |
| `/ui-ux-pro-max-example` | https://ui-ux-pro-max-skill.nextlevelbuilder.io/ | UI/UX design inspiration |
| `/21st-dev-example` | https://21st.dev/ | React + Tailwind component marketplace |

Inspiration lena theek hai, par copy-paste nahi. Colours aur rules is doc ke hi chalenge.

**UI se jude faisle jo pending hain:** dark mode toggle kab (v1.1 default), "My tasks" v1 mein ya baad mein, dark ke proposed tokens ka final contrast check.
