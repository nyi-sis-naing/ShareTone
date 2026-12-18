# ShareTone — Feature Ideas 🗂️

---

## 🎨 Branding & Theme (Completed)
- [x] Rename app to ShareTone (Navbar, Sidebar, Auth, HTML, PWA manifest)
- [x] Integrate light & dark mode official logos (`LightLogo.svg` / `DarkLogo.svg`)
- [x] Light mode / Dark mode toggle (Warm Parchment & Night Owl neon palettes with CSS variables)
- [ ] Need to look for better logos and also create an official one.
- [x] Ks -> MMK

---

## 🔐 Auth & User Management
- [ ] Sign Up / Sign In / Sign Out
- [ ] Login with Google (OAuth)
- [ ] Invite system — share a link → friend joins your group
- [ ] Clear permission model — users can only see their own or related transactions (not strangers' data)
- [ ] Choosing your own color of oneself - uses :: color when custom splitting (most important), profile default color (important), theme color (optional)

---

## 👥 Groups
- [ ] Group creation — any number of people, not hardcoded
- [ ] Add / remove members from a group
- [ ] Invite members (link, QR code, username search)
- [ ] Multiple groups per user (roommates group + travel group + friend group, etc.)

---

## 💸 Expenses & Splitting
- [x] Add / Edit / Delete a transaction
- [ ] **Expense Distributor** — Expense distribution

- [ ] **Categories for expenses** (Groceries, Rent, Dining, etc.)
  - [ ] Categories --- loan , borrow , split
- [ ] **Notes / receipts on expenses**
- [x] **View recent added transactions on the home page**
- [x] **Who added what** - those transactions must have their creator name on them
- [x] **Multiple Items** - on the expense list , sometimes there can be multiple things to split , like that night , we bought eggs , and a snack , and if i were to add them i gotta make two separate records , which is a hassale , so i am thinking like there should be a feature to add multiple items in a single transaction.
- [x] **Transaction history with filters**
- [x] **In Group template** , let say there is a card saying that i owe ko nyi 3000 MMKs , but i have no ideas what is it that i owe him on , so i am thinking like there should be records that are not already seteled , when i clicked on it it will show the list of transactions that are not already setelled.but the setellment we do are just put in cash amount and the corresponding amount is reduced. soooo we will show records , let say i owe 3000 , to ko Nyi , 2000 is for that latest record for that snack or eggs , and in that latest 3000 is for another , so on the Ui we would show the 3000 record but i will also show that only 1000 left to paid.

---

## Add new Expense
- [ ] Who paid should not be a question? It should be default by the logged in user
- [ ] **split a bill multiple ways**:
  - **Equal split** (everyone pays the same)
  - **Custom split** (each person pays a different amount)
  - **"On-the-spot" split** — e.g. dinner total 12,000 Ks, each of 3 people paid their own 4,000 Ks → no one is in debt, but it still logs as a shared expense for record keeping
- [ ] **Expense types** - loan , borrow , split 
- [ ] **Debt Transfer** - on settlement 
---

## 📊 Personal Expense Tracker on a branch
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
- [ ] side bar opening and closing on the left side , on close there should be icons?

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

## Easy to Use 
- [ ] take the commonly used words and suggest back ,