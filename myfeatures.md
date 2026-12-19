# ShareTone — Feature Ideas 🗂️

> Reorganized into clean sections with verified progress checked off (`[x]`). No items removed.

---

## 🎨 Branding & Theme
- [x] Rename app to ShareTone (Navbar, Sidebar, Auth, HTML, PWA manifest)
- [x] Integrate light & dark mode official logos (`LightLogo.svg` / `DarkLogo.svg`)
- [x] Light mode / Dark mode toggle (Warm Parchment & Night Owl neon palettes with CSS variables)
- [x] Ks -> MMK
- [ ] Need to look for better logos and also create an official one.

---

## 🔐 Auth & User Management
- [x] Sign Up / Sign In / Sign Out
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
- [x] **View recent added transactions on the home page**
- [x] **Who added what** - those transactions must have their creator name on them
- [x] **Multiple Items** - on the expense list , sometimes there can be multiple things to split , like that night , we bought eggs , and a snack , and if i were to add them i gotta make two separate records , which is a hassale , so i am thinking like there should be a feature to add multiple items in a single transaction.
- [x] **Transaction history with filters**
- [x] **In Group template** , let say there is a card saying that i owe ko nyi 3000 MMKs , but i have no ideas what is it that i owe him on , so i am thinking like there should be records that are not already seteled , when i clicked on it it will show the list of transactions that are not already setelled.but the setellment we do are just put in cash amount and the corresponding amount is reduced. soooo we will show records , let say i owe 3000 , to ko Nyi , 2000 is for that latest record for that snack or eggs , and in that latest 3000 is for another , so on the Ui we would show the 3000 record but i will also show that only 1000 left to paid.
- [ ] **Expense Distributor** — Expense distribution
- [ ] **Categories for expenses** (Groceries, Rent, Dining, etc.)
  - [ ] Categories --- loan , borrow , split
- [ ] **Notes / receipts on expenses**
- [ ] **Debt Transfer** - on settlement

---

## ➕ Add New Expense & Easy-to-Use Controls
- [x] drop the between text
- [x] equal/custom - turn it into a button , when i click on it ,it would turn like the light/dark button
- [ ] **split a bill multiple ways**:
  - [x] **Equal split** (everyone pays the same)
  - [x] **Custom split** (each person pays a different amount)
  - [ ] **"On-the-spot" split** — e.g. dinner total 12,000 Ks, each of 3 people paid their own 4,000 Ks → no one is in debt, but it still logs as a shared expense for record keeping
- [ ] Who paid should not be a question? It should be default by the logged in user *(already defaults to logged-in user; dropdown is still shown)*
- [ ] no more [ who paid? ] log in user as default payer
- [ ] **Expense types** - loan , borrow , split
- [ ] take the commonly used words and suggest back ,
- [ ] features : [+1000] , [+5000] , [+10000] - like that , turn it into a button , when i click on it , it would add that amount to the input value

### 📏 Split Bar Rules *(Custom Split)*
- [x] the bar glitch : rules ,
  - [x] the total amount of each person can't be more than the total
  - [x] expandable bar graph
  - [x] one put one amount , the other split equal
  - [x] Custom Split : in custom split : If one pays more or less than others , the other 2 payment amount should be split equally on custom split bar graph
    e.g : Total Amount - 4000
          1 pays : 2000
          Other 2 should be eqaully (1000:1000)
          - conflicting scenrios - let say we make one pay one amount and the others get equal , it is ok when setting one person , 1 pay 2000 and the other pay equally , but when one pay 2000 and another pay 500 , we set it twice , first time set to 2000 , the other become 1000 equally and next time for the other one set to 500 , the other become 1250 ... that will make user confusing . so when one user amount is set , it should stay the same ( but would it conflit when the user want to change? this is confusing)
          *(resolved: pinned users glow & stay fixed, unpinned/auto users split the rest equally, overflow clamps instead of resetting)*
  - [x] so when using custom split , when editing the last person's amount , the previous one's amount should also change to reflect that also the bar , the diamond shape on the bar should always stuck at the end *(also anchors last user to the right edge with an unfilled gap when earlier users are pinned)*
  - [x] the bar should be a ruler meaning , when editing with the diamond , it would raise certain amount (100) on each push not just one , like a set of unit on a ruler
- [x] take just the initials of the user on the bar *(multi-word names show initials; single-word names currently show up to 6 chars)*

---

## 🎨 UI & Design
- [x] Light mode / Dark mode toggle *(also listed under Branding & Theme)*
- [ ] New homepage UI (landing page for non-logged-in users)
- [ ] welcome text - welcome page
- [ ] Burmese language UI — Myanmar Unicode fonts, full Burmese text option
- [ ] pie chart <-> bar chart
- [ ] Android home screen widget — quick balance view without opening app
- [ ] side bar opening and closing on the left side , on close there should be icons?

---

## 📊 Personal Expense Tracker *(On a Branch)*
- [ ] **Personal / Offline mode** — track your own expenses separately, not tied to any group
- [ ] Recent personal transactions visible quickly
- [ ] Monthly spending overview for personal use

---

## 🔔 Notifications
- [ ] Push notifications for group activities:
  - [ ] Someone added an expense that involves you
  - [ ] Someone settled up with you
  - [ ] Someone joined your group
- [ ] would you accept the record or not? :: like one user adds a record , another relevant user can accept or reject it as a notification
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

## 📱 Platform *(Later / Big Decisions)*
- [ ] **Web app → Native app** — React Native or Flutter rewrite *(decide after validating user demand)*
- [ ] Play Store listing
- [ ] iOS support

---

## ☁️ Storage & Infrastructure *(Needs Decision)*
- [ ] **What to store where:**
  - [x] Cloud (MongoDB Atlas) — all shared group data, must be online ✅ already done
  - [ ] Device (IndexedDB) — recent transactions cache for offline viewing
  - [ ] Google Cloud — option if scaling gets expensive
- [x] Decide: is a cloud server always necessary? → **Yes, for shared data between users**

---

## 📝 Notes & Open Questions
- The "on-the-spot" expense (everyone pays their own share at the time) → still worth logging for record keeping, just mark it as `type: on-the-spot` with zero net debt
- AI placement — maybe a floating "✨ Suggest" button when adding an expense or planning a month?
- Burmese UI — could be a toggle (ENG / မြန်မာ) rather than full separate version
- Web app widgets on Android home screen are possible via PWA shortcuts, but limited compared to native widgets
