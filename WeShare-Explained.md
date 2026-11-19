# WeShare — Inside Out 🏠💸

> You built this. Here's everything that's happening under the hood.

---

## 🧠 What Is WeShare?

WeShare is a **shared household expense tracker** — think of it like Splitwise, but built from scratch by you, specifically for **3 roommates** (NSN/you, WMO, YYP). It lives on the web, is accessible from your phone's browser like an app, and all 3 of you share the same live data in real time.

**Core purpose:** When one roommate pays for groceries, rent, or dinner — everyone needs to know what they owe each other. WeShare tracks that automatically and tells you exactly who owes whom.

---

## ⚔️ WeShare vs TrackFlow — The Big Difference

| Thing | TrackFlow | WeShare |
|---|---|---|
| **Platform** | Android (Kotlin) | Web browser (any device) |
| **Language** | Kotlin | JavaScript |
| **UI framework** | Jetpack Compose / XML | React (runs in browser) |
| **Install** | APK / Play Store | Just open a URL — no install needed |
| **Works on iPhone?** | No | Yes |
| **Backend** | — | Node.js + Express + MongoDB |
| **Deployment** | — | Vercel (live on the internet) |

**TrackFlow** = a native Android app — you wrote it in Kotlin, it only ran on Android devices, and you had to install it.

**WeShare** = a web app — no installation, works on every phone/tablet/PC, just open the URL in Safari/Chrome.

---

## 🏗️ The Architecture (How the Pieces Fit Together)

```
Your Phone / Browser
       │
       │  opens URL (Vercel)
       ▼
┌─────────────────────────────────┐
│          FRONTEND               │  ← React app (deployed on Vercel)
│   React + Vite + Tailwind CSS   │
│  Dashboard, History, Overview   │
│       Roommates pages           │
└────────────┬────────────────────┘
             │
             │  HTTPS API calls (Axios)
             │  sends JWT token with every request
             ▼
┌─────────────────────────────────┐
│           BACKEND               │  ← Node.js + Express server
│   /api/auth  /api/expenses      │     (deployed separately, e.g. Railway/Render)
│   /api/balances  /api/users     │
│   /api/settlements              │
└────────────┬────────────────────┘
             │
             │  Mongoose (ODM)
             ▼
┌─────────────────────────────────┐
│          DATABASE               │  ← MongoDB Atlas (cloud database)
│   Users, Expenses, Settlements  │
└─────────────────────────────────┘
```

**You deployed the FRONTEND on Vercel.** The backend needs its own host (Railway, Render, etc.). The database lives on MongoDB Atlas (cloud).

---

## 🔑 Layer 1 — Authentication (How Login Works)

**Files:** `server/controllers/authController.js`, `server/models/User.js`, `client/src/context/AuthContext.jsx`

### Registration Flow:
1. You fill in name, email, password → hits `POST /api/auth/register`
2. Server checks if email is already taken
3. Password is **hashed** (scrambled with bcrypt — even if the database is stolen, passwords are unreadable)
4. User is saved to MongoDB
5. Server returns a **JWT token** (a special signed string, like a digital ID card)

### Login Flow:
1. You enter email + password → hits `POST /api/auth/login`
2. Server finds your account, **compares** your password against the stored hash
3. If it matches → returns a **JWT token** that expires in **7 days**
4. The token is saved in your phone's `localStorage` (browser storage)

### Every API call after login:
```
Your phone → sends request + "Authorization: Bearer eyJhbG..."
Server → reads token → verifies it → knows who you are
```

The 3 household accounts are **pre-seeded** (`/api/auth/seed`):
- `NSN (me)` — nyi@gmail.com / password123
- `WMO` — wine@gmail.com / password123
- `YYP` — yair@gmail.com / password123

---

## 💸 Layer 2 — Expenses (How Spending is Tracked)

**Files:** `server/models/Expense.js`, `server/controllers/expenseController.js`

Every expense stored in MongoDB looks like this:

```json
{
  "title": "Groceries",
  "amount": 45000,
  "category": "Groceries",
  "paidBy": "user_id_of_NSN",
  "splitBetween": ["user_id_NSN", "user_id_WMO", "user_id_YYP"],
  "date": "2026-11-18",
  "notes": "BigC supermarket run"
}
```

**Categories available:** Groceries, Utilities, Rent, Dining, Household, Entertainment, Other

**Split logic:** If NSN pays 45,000 Ks and all 3 split it → each person's share = 45,000 ÷ 3 = **15,000 Ks**. NSN paid for WMO and YYP, so both owe NSN 15,000 Ks each.

---

## ⚖️ Layer 3 — Balance Calculation (The Smart Math)

**File:** `server/controllers/balanceController.js` — this is the brain of the app.

The server builds a **2D debt matrix** — a grid of "who owes whom":

```
         NSN    WMO    YYP
NSN  [   0   ,  0   ,  0  ]
WMO  [ 15000 ,  0   ,  0  ]   ← WMO owes NSN 15,000
YYP  [ 15000 ,  0   ,  0  ]   ← YYP owes NSN 15,000
```

Then settlements are **subtracted** from the matrix. If WMO pays NSN back 10,000 Ks:
```
WMO → NSN becomes: 15,000 - 10,000 = 5,000 Ks still owed
```

Then for every pair (NSN-WMO, NSN-YYP, WMO-YYP) it calculates the **net balance**:
- If NSN owes WMO 5,000 AND WMO owes NSN 3,000 → net = WMO owes NSN **2,000 Ks**
- This avoids double-counting

The result for the logged-in user shows:
- **Your Net Position** (green = you're owed, red = you owe)
- **You are Owed** (total money coming to you)
- **You Owe** (total money you must pay back)
- **Pairwise cards** — one card per pair showing exact debt

---

## 🎨 Layer 4 — The Frontend (What You See on Screen)

**Built with:** React 19 + Vite + Tailwind CSS + Lucide icons

The app has **5 pages**:

| Page | Route | What it does |
|---|---|---|
| **Dashboard** | `/` | Pairwise balances, Add Expense, Settle Up |
| **History** | `/history` | Full list of all expenses with filters |
| **Overview** | `/overview` | Charts, category breakdown, spending trends |
| **Roommates** | `/roommates` | Shows all 3 household members and their info |
| **Login / Register** | `/login` `/register` | Authentication pages |

### The dark blue color scheme comes from code like:
- Background: `#011627` (very dark navy)
- Cards: `#0b253a`
- Teal accent: `#7fdbca`
- Green (owed): `#22da6e`
- Red (owe): `#ff5874`

This is the **Night Owl** color palette — it looks like a code editor theme.

### Protected Routes:
Every page except Login/Register is **protected** — if you're not logged in, the app redirects you to `/login` automatically. This is handled by `ProtectedRoute.jsx`.

---

## 🤝 Layer 5 — Settlements (Paying Back Debts)

**File:** `server/controllers/settlementController.js`, `server/models/Settlement.js`

When WMO pays NSN back:
1. Click **"Settle Up"** on the Dashboard
2. Choose who is paying whom, and how much
3. App posts to `POST /api/settlements`
4. The settlement is saved in MongoDB
5. Balance calculation runs again → new net is shown immediately

Settlements are permanent records — they don't delete expenses, they just offset the debt math.

---

## 📱 Why It Works on Your Phone (PWA)

**File:** `client/public/manifest.json`

WeShare has a `manifest.json` which makes it a **Progressive Web App (PWA)**:
```json
{
  "display": "standalone",
  "start_url": "/"
}
```

`"standalone"` means when you **"Add to Home Screen"** from your phone's browser, it opens like a native app — no browser toolbar, no address bar. It looks and feels like a real app.

---

## 🚀 Deployment — Why Vercel?

**File:** `client/vercel.json`

Vercel is a free hosting platform perfect for React apps:

1. You push your code to GitHub
2. Vercel auto-builds it (`vite build`) → produces static HTML/JS/CSS files
3. These files are served from Vercel's CDN worldwide
4. When your phone opens the URL → it downloads these files and runs React in the browser

> [!IMPORTANT]
> **Vercel only hosts the FRONTEND.** The backend (Node.js server) needs a separate host like **Railway** or **Render**. The `VITE_API_URL` environment variable in Vercel must point to wherever the backend is running.

---

## 🔄 The Full Data Flow — Step by Step

Here's what happens when **NSN logs in and adds a 60,000 Ks grocery expense split 3 ways**:

```
1. NSN opens the Vercel URL on phone
2. Browser downloads the React app (HTML + JS from Vercel CDN)
3. React checks localStorage → no token → redirects to /login
4. NSN enters email/password → POST /api/auth/login → server returns JWT
5. JWT saved to localStorage, NSN is now logged in
6. Dashboard loads → GET /api/balances + GET /api/users (parallel)
7. Server reads all expenses + settlements from MongoDB
8. Server calculates the debt matrix, returns pairwise balances
9. Dashboard shows: WMO owes NSN X Ks, YYP owes NSN X Ks
10. NSN clicks "Add Expense" → fills form → POST /api/expenses
11. Server saves expense to MongoDB
12. Dashboard auto-refreshes → new balances calculated and shown
13. WMO opens app on their phone → logs in → sees they owe NSN 20,000 Ks
14. WMO clicks "Settle Up" → POST /api/settlements
15. Everyone's balance updates instantly
```

---

## 📁 File Map

```
WeShare/
├── client/                          ← Everything the user sees
│   ├── public/
│   │   └── manifest.json            ← Makes it a PWA (installable on phone)
│   └── src/
│       ├── App.jsx                  ← Router, page layout, auth wrapper
│       ├── context/AuthContext.jsx  ← Login state shared across all pages
│       ├── services/api.js          ← Axios client (auto-attaches JWT token)
│       ├── pages/
│       │   ├── Dashboard.jsx        ← Main balance view
│       │   ├── HistoryPage.jsx      ← Expense log
│       │   ├── OverviewPage.jsx     ← Charts & analytics
│       │   ├── RoommatesPage.jsx    ← Member info
│       │   ├── Login.jsx
│       │   └── Register.jsx
│       └── components/
│           ├── AddExpenseModal.jsx  ← Form to add new expense
│           ├── SettleUpModal.jsx    ← Form to record a payment
│           ├── ExpenseList.jsx      ← Sortable/filterable expense cards
│           ├── PairwiseCard.jsx     ← Shows NSN↔WMO, NSN↔YYP, WMO↔YYP
│           └── ActivityCalendarView.jsx ← Calendar with spending heatmap
│
└── server/                          ← The brain running in the cloud
    ├── server.js                    ← Entry point, connects everything
    ├── models/
    │   ├── User.js                  ← Schema: name, email, password (hashed)
    │   ├── Expense.js               ← Schema: title, amount, paidBy, splitBetween
    │   └── Settlement.js            ← Schema: payer, receiver, amount
    ├── controllers/
    │   ├── authController.js        ← register, login, getMe, seedHousehold
    │   ├── expenseController.js     ← add, edit, delete expenses
    │   ├── balanceController.js     ← the debt matrix math ← CORE LOGIC
    │   └── settlementController.js  ← record debt repayments
    └── routes/                      ← URL paths that map to controllers
```

---

## 🆚 TL;DR Summary

| Concept | What It Means in Plain English |
|---|---|
| **React** | The UI framework — builds the interactive screens you see |
| **Vite** | Builds and bundles React into fast files for the browser |
| **Node.js + Express** | The server that handles data requests |
| **MongoDB Atlas** | Cloud database where all users, expenses, settlements live |
| **JWT** | Your login "ID card" — stored on phone, sent with every request |
| **bcrypt** | Password scrambler — keeps passwords safe even if DB is hacked |
| **Vercel** | Hosts the frontend — serves your React app to any browser in the world |
| **Axios** | HTTP client in React — makes API calls to the backend |
| **PWA** | Makes the web app installable on your phone's home screen |
| **Pairwise balances** | Smart math that knows exactly who owes whom across all 3 people |
