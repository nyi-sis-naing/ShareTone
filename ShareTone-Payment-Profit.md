# ShareTone — Payment & Profit Guide 💰

---

## 🏦 The Core Problem: How Do You Collect Money?

This depends entirely on **how** someone pays you. There are 3 paths:

---

## Path 1 — Google Play Billing (In-App Purchase / Subscription)

If you sell a premium plan **through the Play Store itself**, Google handles the payment.

### How it works:
```
User clicks "Go Premium" in app
        ↓
Google Play payment screen (card, carrier billing, Google Pay)
        ↓
Google takes their 15–30% cut
        ↓
You get the rest → paid to your Google Play Developer account
        ↓
Google pays you via bank transfer (needs international bank or Payoneer/Wise)
```

### The cut:
| Revenue | Google's Cut | You Keep |
|---|---|---|
| First $1M USD/year | **15%** | **85%** |
| Above $1M USD/year | **30%** | **70%** |

### Myanmar Problem ⚠️
- Google pays developers via **wire transfer to a bank**
- Myanmar banks have **limited international wire capability** after 2021
- You need a **Payoneer** or **Wise** account to receive USD internationally
- **Payoneer** is available for Myanmar — many freelancers use it
- Alternatively, register the developer account under a family member abroad (Thailand, Singapore)

### Also — PWA Problem ⚠️
- If ShareTone is a **PWA (web app wrapped for Play Store)**, you **cannot** use Google Play's billing system directly
- Play Store rules require native in-app purchases for apps distributed on Play Store
- A PWA would have to handle payments on its own backend → this means **you cannot charge through Play Store for a PWA**

---

## Path 2 — Your Own Payment System (Best for Myanmar)

You build the premium subscription yourself, users pay via **KPay or Wave Money**, and money comes directly to you. No Google middleman.

### How it works:
```
User clicks "Go Premium" in your web app
        ↓
They see: "Send 8,000 Ks to KPay number 09xxxxxxxx"
   OR: QR code to scan in KPay
        ↓
They send payment → you verify it → you mark their account as Premium in your database
        ↓
100% of the money comes to you (minus KPay's tiny fee ~1%)
```

### KPay Business Account
- You can get a **KPay Business Account** (KBZ Pay Merchant)
- Customers scan your QR → payment auto-confirmed
- You can set up a webhook (automatic notification when payment arrives)
- Then your app auto-upgrades their account → no manual work

### Wave Money Merchant
- Same idea — Wave Money has merchant accounts
- More popular in rural areas

### This is actually BETTER than Play Store for Myanmar because:
- ✅ No 15–30% Google cut
- ✅ Money arrives in your Myanmar bank account directly
- ✅ Myanmar users already know KPay — lower friction
- ✅ You control everything
- ❌ You have to build the verification system yourself

---

## Path 3 — Manual / Semi-Manual (Start Here)

While building the proper system, do this first:

```
User wants Premium → they message you on Facebook/Viber/Telegram
They send 8,000 Ks via KPay
You manually mark them as Premium in your database
```

Ugly but works for first 50–100 users. Zero dev work needed. Use it to validate demand before building the payment system.

---

## 💎 Premium Plan — What to Charge?

### Myanmar Price Research

| App | Monthly Price |
|---|---|
| Netflix Myanmar | ~6,000–9,000 Ks |
| Spotify Myanmar | ~3,500 Ks |
| Mobile game subscriptions | 2,000–5,000 Ks |
| **ShareTone Premium (suggested)** | **5,000–8,000 Ks** |

### Recommended Tier Structure

```
🆓 FREE
   ✅ 1 group
   ✅ Up to 5 members
   ✅ Basic expense splitting
   ✅ Balance tracking
   ✅ Last 3 months history

💎 PREMIUM — 7,000 Ks/month or 60,000 Ks/year (save 2 months)
   ⭐ Unlimited groups
   ⭐ Unlimited members
   ⭐ Full history (no limit)
   ⭐ Export to PDF
   ⭐ Expense categories & analytics
   ⭐ Recurring expense automation (rent every month)
   ⭐ Priority support

🏢 BUSINESS — 50,000 Ks/month
   🏢 Everything in Premium
   🏢 Admin dashboard
   🏢 Multiple managers per account
   🏢 Custom branding (logo)
   🏢 Invoice export
   🏢 Dedicated support
   → Target: tour agencies, hostels, small businesses
```

---

## 📊 Realistic Income Scenarios

### Year 1 — Building & Early Users
*(assume 500 total users, 5% convert to premium)*

```
25 premium users × 7,000 Ks/month     = 175,000 Ks/month
2 business clients × 50,000 Ks/month  = 100,000 Ks/month
─────────────────────────────────────────────────────────
Monthly:                               ≈ 275,000 Ks (~$125 USD)
Annual:                                ≈ 3,300,000 Ks (~$1,500 USD)
```
> Honest: This is side-project income. Not quit-your-job money yet.

---

### Year 2 — If It Catches On
*(3,000 users, 8% premium, 10 businesses)*

```
240 premium users × 7,000 Ks/month     = 1,680,000 Ks/month
10 business clients × 50,000 Ks/month  = 500,000 Ks/month
─────────────────────────────────────────────────────────────
Monthly:                                ≈ 2,180,000 Ks (~$1,000 USD)
Annual:                                 ≈ 26,000,000 Ks (~$12,000 USD)
```
> This is real supplemental income. Possibly a full salary in Myanmar.

---

### Year 3 — If It Goes Viral
*(20,000 users, 10% premium, 30 businesses)*

```
2,000 premium users × 7,000 Ks/month    = 14,000,000 Ks/month
30 business clients × 80,000 Ks/month   = 2,400,000 Ks/month
─────────────────────────────────────────────────────────────
Monthly:                                 ≈ 16,400,000 Ks (~$7,500 USD)
Annual:                                  ≈ 197,000,000 Ks (~$90,000 USD)
```
> At this point you have a real startup. Investors would be interested.

---

## 🧮 The Math That Matters Most

**Freemium conversion rate** (% of free users who pay) is usually **2–8%** for apps like this.

The formula:
```
Monthly Revenue = Total Users × Conversion Rate × Monthly Price

Example:
10,000 users × 5% × 7,000 Ks = 3,500,000 Ks/month
```

So **getting users is the job.** Revenue follows automatically.

---

## 🚀 The Play Store Decision

| Option | Play Store Cut | Myanmar Payment | Dev Effort |
|---|---|---|---|
| Native app + Play Store billing | 15% | ✅ Works | High (rewrite needed) |
| PWA + your own KPay system | 0% | ✅ Works best | Medium |
| PWA on Play Store + KPay | 0% | ✅ Works best | Medium |

**Recommendation:** Launch as PWA with KPay payments first. If you hit 2,000+ users, invest in a proper native app that uses Play Store billing.

---

## ✅ Action Plan for Payment

1. **Now:** Get a KPay Business (Merchant) account → KBZ Bank branch
2. **Phase 1:** Manual payment confirmation (you check KPay → upgrade user manually)
3. **Phase 2:** Build a simple payment verification system in your backend
4. **Phase 3:** KPay API integration for auto-confirmation
5. **Later:** If going native, add Google Play subscriptions

---

## 💡 One More Thing — The Annual Plan Trick

Always offer a yearly plan at a discount:
```
Monthly: 7,000 Ks × 12 = 84,000 Ks/year
Annual:  60,000 Ks/year (you save 24,000 Ks)
```

Why this matters for YOU: Annual subscribers pay upfront → you get cash flow → you can invest it back. For the user: they feel they're saving. Everyone wins.
