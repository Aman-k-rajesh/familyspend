# 💰 FamilySpend — Family Expense Tracker

A beautiful, full-featured family expense tracker with AI-powered bill scanning, wallet management, and Supabase-backed permanent storage.

---

## ✨ Features

- 📊 **Dashboard** — Monthly overview, daily chart, category pie, member spending
- 🧾 **Expenses** — Add/filter expenses by member/month, with bill image upload
- 🤖 **AI Bill Scan** — Upload a receipt and Claude AI auto-fills title, amount, category & date
- 💸 **Wallet** — Track money received (e.g. from father), per-member balance, net remaining
- 📅 **Budget** — Set monthly budgets, track progress, get over-budget alerts
- 👨‍👩‍👧 **Members** — Add all family members with names, roles, and avatar colors

---

## 🚀 Setup Instructions

### 1. Clone & Install

```bash
git clone <your-repo>
cd family-expense-tracker
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) → Create a new project
2. Go to **SQL Editor** → paste & run the contents of `supabase_schema.sql`
3. Go to **Settings → API** → copy your `Project URL` and `anon public` key

### 3. Set Up Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:
```
VITE_SUPABASE_URL=https://yourproject.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
VITE_ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

Get your Anthropic API key at [console.anthropic.com](https://console.anthropic.com)

### 4. Run Locally

```bash
npm run dev
```

### 5. Deploy to Vercel

1. Push to GitHub
2. Go to [vercel.com](https://vercel.com) → Import your repo
3. Add all 3 environment variables in Vercel's **Settings → Environment Variables**
4. Deploy! ✅

---

## 🗄️ Database Tables

| Table | Purpose |
|-------|---------|
| `members` | Family member profiles |
| `wallet_topups` | Money received (from father, etc.) |
| `expenses` | Every expense with category & bill image |
| `budgets` | Monthly budget limits |

---

## 💡 Usage Tips

- **Add your family first** → go to Members tab and add everyone
- **Set a monthly budget** → go to Budget tab and set limits per month
- **Add money from father** → go to Wallet → "Add Money" → select "Given By" = Father
- **Upload a bill** → In Expenses → "Add Expense" → upload photo → Claude auto-fills everything!
- **View balance** → Dashboard shows exactly how much is left in the wallet

---

## 🛠 Tech Stack

- **React** (Vite)
- **Supabase** (Database + Storage for bill images)
- **Claude AI** (Bill/receipt scanning via Anthropic API)
- **Recharts** (Charts)
- **Vercel** (Deployment)

