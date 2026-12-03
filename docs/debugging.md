# FocusNest: Debugging

Version 0.2 | 28 Nov 2026
Related docs: error.md, testing.md, deployment.md (jab kuch toote), architecture.md

Bug aaye to ghabrao mat. Ek tareeke se chalo: pehle samjho, phir dhoondho, phir theek karo, phir test.

---

## 1. Process (7 steps)

1. **Error pakdo.** Exact message, kahan aaya (browser console, Network tab, server log, Render log).
2. **Hinglish mein samjho.** "Ye error ka matlab ye hai..." Error ka pehla hissa (code ya message) dhyan se padho, aakhri line nahi.
3. **Reproduce karo.** Kaunse steps se aata hai? Har baar aata hai ya kabhi kabhi?
4. **Root cause dhoondo.** Kaunsi layer mein: UI, Axios, route, controller, service, DB, socket, deploy, env?
5. **Kaun si file badalni hai** tay karo. Symptom nahi, cause theek karo.
6. **Fix karo** aur chhota rakho. Sirf zaruri badlav.
7. **Test karo** aur ek test likho jo is bug ko dobara pakde (testing.md).

Pata na chale to ek-ek layer par check karo: request gayi? server tak pahunchi? validate hui? DB mein gayi? response aaya? UI ne dikhaya?

## 2. Kahan kya dekhna hai

| Jagah | Kya dikhta hai | Kaise kholein |
|---|---|---|
| Browser Console | JS errors, CORS error, `console` | F12 |
| Network tab | Request, status, response body, cookies, WebSocket frames | F12, Network, WS filter |
| Application tab | Cookies (`fn_refresh` httpOnly hona chahiye), storage | F12 |
| Redux DevTools | State, actions | Browser extension |
| Server terminal | Logs, crashes (pino) | `npm run dev` |
| Render logs | Production logs | Render dashboard, Logs |
| Vercel logs | Build errors | Vercel dashboard, Deployments |
| MongoDB Compass | Documents, indexes, explain plan | Compass |
| Postman | API ko akele test karna | Postman |
| Socket debug | Socket.io ke andar ka | `DEBUG=socket.io* npm run dev` (server) |

Error ka format hamesha `{ success: false, error: { code, message } }` hai. **`code` dekho**, message nahi (error.md).

## 3. Error se cause ki table

| Dikkat | Aam cause | Kahan dekhein / fix |
|---|---|---|
| CORS error browser mein | `CLIENT_URL` galat (http/https, trailing slash), `credentials` nahi | Server `cors.js`, Axios `withCredentials: true` |
| Login ke baad turant logout | Cookie `sameSite`/`secure` galat, ya iPhone Safari cross-site block | Network tab mein `Set-Cookie`, authentication-security.md |
| `401 TOKEN_EXPIRED` baar baar | Interceptor refresh nahi kar raha ya refresh cookie nahi ja rahi | `lib/axios.js`, cookie `path` `/api/v1/auth` |
| `403 ONBOARDING_REQUIRED` | User ka `onboarding.step` abhi `done` nahi | `/onboarding` par bhejo, middleware dekho |
| Sab users ko `429` | `trust proxy` set nahi, ya global limit kam | `app.set("trust proxy", 1)`, `config/limits.js` |
| Socket connect nahi hota | `VITE_SOCKET_URL` galat, token invalid, CORS socket mein | `connect_error` ka message |
| Timer alag alag dikhta hai | `serverNow` offset nahi lag raha, client ki ghadi par bharosa | `useServerTime.js`, `getRemainingMs` |
| Timer restart ke baad galat | `resolveTimer` ya boot par rehydrate nahi chal raha | `timer.service.js` |
| Member ko owner buttons chal jate hain | Server par owner check nahi | `timer.handlers.js`, hamesha DB se |
| Focus time count nahi hota | Timer `running` ya `phase: focus` nahi, ya member `inactive`/`break` | Session checkpoint (architecture.md) |
| `E11000 duplicate key` | Unique index (email, username, room code, Session) | Error ko `CONFLICT` mein badlo, ya retry |
| Doubt par AI jawab nahi | `AI_ENABLED` false, key galat, daily limit | Server log, `AiUsage` |
| Pehla request bahut dheema | Render free sleep (cold start) | Normal hai, UI par message |
| `MongoServerError: bad auth` | `MONGODB_URI` mein password galat ya encode nahi | Special characters URL-encode |
| DB connect nahi | Atlas Network Access, galat URI | Atlas dashboard |
| 404 `/dashboard` par refresh karke | `vercel.json` SPA rewrite nahi | deployment.md |
| Build fail Vercel par | `VITE_` env nahi, import ka case galat (Linux case-sensitive) | Build log |
| Component dobara dobara render | `useEffect` ki dependency galat, state ka naya object har baar | React DevTools Profiler |
| Strict Mode mein effect do baar | Development ka normal behaviour | Cleanup function theek likho |

## 4. Technique

### Console/log se (chhote bugs)

- Pehle sirf ek jagah log lagao jahan shak hai, kai nahi.
- Log mein **value ke saath label** (`console.log("roomId", roomId)`), aur kaam hone par **hatao**.
- Server par `logger.debug`, production mein `LOG_LEVEL=info`. Password, token, cookie kabhi log mein nahi.

### Binary search (kab shuru hua)

Pata nahi kab tuta: `git log` aur `git bisect` se pata karo kis commit se bug aaya.

### Isolation

- API ko Postman se bulao. Chalta hai to bug UI mein hai, nahi to server mein.
- Socket event ko do browsers mein dekho (Network, WS).
- DB data Compass mein dekho. Kya store hua asli mein?

### Time ke bugs (timer, streak)

- `getRemainingMs` pure function hai, isko test mein alag-alag `serverNow` se chalao (fake timers).
- Din ki seema ke bugs (IST din badalna) ke liye `getDay` ko alag-alag time par test karo.
- Browser ki ghadi 5 min aage karke dekho, timer phir bhi sahi hona chahiye.

### Rate limit aur limits

- Header `Retry-After` dekho. `429` ka `code` batata hai kaunsa limit (`RATE_LIMITED`, `AI_LIMIT_REACHED`, `CHAT_TOO_FAST`...).
- Plan limit (`PLAN_LIMIT_REACHED`) ke liye user ka `plan` aur `config/limits.js` dekho.

## 5. Bug report template

Bug likhte waqt (GitHub Issue ya `memory.md` ke known bugs mein):

```
Title: <ek line>
Kahan: <page ya endpoint>, Environment: local / production, Browser: <>
Steps: 1) ... 2) ... 3) ...
Expected: <kya hona chahiye>
Actual: <kya hua>
Error: <code + message, screenshot (secret chhupa kar)>
Logs: <server ya Render ka relevant hissa>
Kab se: <aakhri kaam karta commit/din>
```

AI tool ko bug dikhana ho to **sirf zaruri file/code** do, aur ye template. `.env` ya secrets kabhi nahi.

## 6. Fix ke baad

- [ ] Root cause samjha (sirf symptom nahi hataya)
- [ ] Regression test likha (pehle fail, ab pass)
- [ ] Aas-paas ke flow dobara chalaye
- [ ] Docs ya `error.md` badli ho to update
- [ ] `memory.md` mein ek line (kya bug tha, cause, fix)

## 7. Production par bug

1. Pehle dekho: ye sabko ho raha hai ya ek user ko? Render logs, health check.
2. Blocker hai (login, timer, data loss)? Seedha pichhla deploy rollback (Vercel "Promote", Render "Rollback"), phir aaram se debug.
3. Fix chhota rakho, test karo, deploy.
4. Secret leak ka shak ho to turant rotate (security-risk.md).
