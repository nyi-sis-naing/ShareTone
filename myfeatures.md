# ShareTone — Feature Ideas 🗂️

---

## 🎨 Branding & Theme (Completed)
- [x] Rename app to ShareTone (Navbar, Sidebar, Auth, HTML, PWA manifest)
- [x] Integrate light & dark mode official logos (`LightLogo.svg` / `DarkLogo.svg`)
- [x] Light mode / Dark mode toggle (Warm Parchment & Night Owl neon palettes with CSS variables)

---

## 🔐 Auth & User Management
- [ ] Sign Up / Sign In / Sign Out
- [ ] Login with Google (OAuth)
- [ ] Invite system — share a link → friend joins your group
- [ ] Clear permission model — users can only see their own or related transactions (not strangers' data)

---

## 👥 Groups
- [ ] Group creation — any number of people, not hardcoded
- [ ] Add / remove members from a group
- [ ] Invite members (link, QR code, username search)
- [ ] Multiple groups per user (roommates group + travel group + friend group, etc.)

---

## 💸 Expenses & Splitting
- [ ] Add / Edit / Delete a transaction
- [ ] **Expense Distributor** — Expense distribution
- [ ] **split a bill multiple ways**:
  - Equal split (everyone pays the same)
  - Custom split (each person pays a different amount)
  - **"On-the-spot" split** — e.g. dinner total 12,000 Ks, each of 3 people paid their own 4,000 Ks → no one is in debt, but it still logs as a shared expense for record keeping
- [ ] Categories for expenses (Groceries, Rent, Dining, etc.)
- [ ] Notes / receipts on expenses
- [ ] View recently added transactions
- [ ] Transaction history with filters

---

## 📊 Personal Expense Tracker
- [ ] **Personal / Offline mode** — track your own expenses separately, not tied to any group
- [ ] Recent personal transactions visible quickly
- [ ] Monthly spending overview for personal use

---

## 🔔 Notifications
- [ ] Push notifications for group activities:
  - Someone added an expense that involves you
  - Someone settled up with you
  - Someone joined your group
- [ ] Notification settings — choose what to get notified about

---

## 📴 Offline Support
- [ ] Offline mode — view recent group transactions without internet
- [ ] Offline personal expense tracking (sync when back online)
- [ ] Store recent data on device (via IndexedDB / Service Worker cache)

---

## 🤖 AI Features
- [ ] AI expense split suggester — "based on your history, here's a fair split"
- [ ] AI monthly budget planner — "you spent X on dining last month, here's a plan"
- [ ] *(Location TBD — needs more thought on where it fits in the UI)*

---

## 💳 Payments Integration *(Later)*
- [ ] KPay integration — settle debts directly inside app
- [ ] Wave Money integration
- [ ] Payment confirmation / receipt inside app

---

## 🎨 UI & Design
- [ ] New homepage UI (landing page for non-logged-in users)
- [ ] Burmese language UI — Myanmar Unicode fonts, full Burmese text option
- [x] Light mode / Dark mode toggle
- [ ] Android home screen widget — quick balance view without opening app

---

## 📱 Platform *(Later / Big Decisions)*
- [ ] **Web app → Native app** — React Native or Flutter rewrite *(decide after validating user demand)*
- [ ] Play Store listing
- [ ] iOS support

---

## ☁️ Storage & Infrastructure *(Needs Decision)*
- [ ] **What to store where:**
  - Cloud (MongoDB Atlas) — all shared group data, must be online ✅ already done
  - Device (IndexedDB) — recent transactions cache for offline viewing
  - Google Cloud — option if scaling gets expensive
- [ ] Decide: is a cloud server always necessary? → **Yes, for shared data between users**

---

## 📝 Notes & Open Questions
- The "on-the-spot" expense (everyone pays their own share at the time) → still worth logging for record keeping, just mark it as `type: on-the-spot` with zero net debt
- AI placement — maybe a floating "✨ Suggest" button when adding an expense or planning a month?
- Burmese UI — could be a toggle (ENG / မြန်မာ) rather than full separate version
- Web app widgets on Android home screen are possible via PWA shortcuts, but limited compared to native widgets
