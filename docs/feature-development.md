# FocusNest: Feature Development

Version 0.2 | 28 Nov 2026
Related docs: phases.md, folder-file-structure.md, rule.md, testing.md, api.md

Ye doc batata hai ki ek naya feature **kaise** banana hai, shuru se aakhir tak. Har feature ek poora flow hota hai: UI to API to controller to service to DB to response to UI.

---

## 1. Shuru karne se pehle (5 sawal)

1. Ye feature `phases.md` ke kis phase mein hai? Nahi hai to pehle `future-planning-decisions.md` mein daalo, abhi mat banao.
2. `prd.md` mein iski user story hai?
3. Kaun se models, endpoints ya socket events badlenge? (`architecture.md`, `api.md`)
4. Plan limit ya rate limit lagti hai? (`rule.md` section 7, `config/limits.js`)
5. Permission kya hai: koi bhi login user, member, ya sirf owner? (`security-risk.md` ki permission table)

Jawab nahi pata to pehle doc mein likho, phir code.

## 2. Build order (har feature par yahi)

| # | Kaam | Kahan | Check |
|---|---|---|---|
| 1 | Doc update (model, endpoint, event) | `architecture.md`, `api.md` | Naam aur shape tay |
| 2 | Model aur indexes | `server/src/models/` | Index query se match karta hai |
| 3 | Zod validator | `server/src/validators/` | Strict, length limits |
| 4 | Service (asli logic) | `server/src/services/` | Permission, limits, errors `ApiError` se |
| 5 | Controller aur route | `controllers/`, `routes/` | Middleware order: limiter, auth, onboarding, validate |
| 6 | Socket handler (agar live hai) | `sockets/` | Ack format, membership check |
| 7 | Server tests | `server/tests/` | Happy path + permission + limit |
| 8 | Client api aur slice | `features/<naam>/` | Axios sirf `*Api.js` mein |
| 9 | UI components | `features/<naam>/`, `pages/` | Loading, empty, error teeno states |
| 10 | Client tests (zaruri ho to) | `*.test.jsx` | Owner vs member jaisi cheezein |
| 11 | Manual test | browser, do tabs | testing.md ka QA checklist |
| 12 | Docs aur memory update | `memory.md` | Session log mein entry |

## 3. Definition of Done

Feature tab "done" hai jab:

- [ ] Poora flow chalta hai (UI se DB tak aur wapas)
- [ ] Validation hai (server par Zod, client par UX ke liye)
- [ ] Permission check server par hai
- [ ] Plan limits aur rate limits lage hain
- [ ] Error codes `error.md` ke hisaab se, user ko friendly message
- [ ] Loading skeleton, empty state, error state hain
- [ ] Mobile par kaam karta hai (375px)
- [ ] Keyboard se chalta hai, labels hain (design.md accessibility)
- [ ] Automated tests pass (testing.md ke "Must have" mein jo lagta hai)
- [ ] `api.md`, `architecture.md` aur baaki docs match karte hain
- [ ] `memory.md` update
- [ ] Koi secret ya `console.log` commit mein nahi

## 4. Git

- Branch: `feat/<chhota-naam>` (jaise `feat/join-requests`), bugs ke liye `fix/<naam>`
- Chhote commits: `feat(rooms): add join request model`, `fix(timer): handle resume after restart`
- PR (khud ko bhi): kya badla, kaise test kiya, kaunse docs badle
- `main` mein tabhi merge jab CI green. `main` auto-deploy hota hai.

## 5. Ek poora example: "Join request accept"

**Sawal 1 se 5 ke jawab:** Phase 2, prd v1 item 2, `JoinRequest` model, `POST .../accept`, sirf Owner, request limit 5 per user / 20 per room.

**Server (is order mein):**
1. `JoinRequest.js` model + unique partial index
2. `validators/joinRequest.js`: params ke `roomId`, `requestId` valid ObjectId
3. `joinRequest.service.js` `acceptRequest(ownerId, roomId, requestId)`:
   room owner check, request pending check, plan limit aur `ROOM_FULL` dobara check, member add, `bannedUserIds` se hatao, status accepted, socket emit
4. `joinRequest.controller.js` + route `POST /rooms/:roomId/join-requests/:requestId/accept`
5. Test: owner accept kar sakta hai, member nahi (`403`), expire ho chuki request `404`, room full par fail

**Client:**
1. `joinRequestsApi.js` `acceptJoinRequest(roomId, requestId)`
2. `joinRequestsSlice.js` pending list, accept par list se hatao
3. `JoinRequestList.jsx`: Accept / Decline buttons (44px), loading par disabled, error par toast
4. `useSocket` mein `join-request-created` sunke list refresh, badge

## 6. AI tool ko kaam dene ka template

Claude ya kisi aur AI tool ko feature dete waqt ye format use karo, taaki code tumhare rules ke hisaab se aaye:

```
Project: FocusNest (docs/ folder mein hain, `rule.md` aur `architecture.md` follow karo).
Feature: <naam>, Phase <N>
Kaam: <ek-do line mein kya banana hai>
Files (pehle structure dikhao, phir code):
  server: <list>
  client: <list>
Rules: existing naming/structure mat badlo. Error ApiError se (error.md ke codes). Zod validation.
       Permission check server par. Limits config/limits.js se.
Missing info (mat invent karo, placeholder/"Open decision" likho): <list>
Output: multi-file structure pehle, phir har file ka code, phir kaise test karna hai.
```

Aur ye bhi bolo: "code ko mentally check karke do (imports, async, error handling)". Secrets (API key, connection string) is prompt mein kabhi nahi.

## 7. Aam galtiyan (bacho)

- Sirf UI banana, server par permission check bhoolna
- Limit ya rate limit baad mein "laga denge"
- Error ka `code` na dena, sirf message
- Loading aur empty state chhod dena
- `api.md` update na karna (doc aur code alag ho jate hain)
- Ek commit mein 10 cheezein
- Phase se bahar ka feature (scope creep)
