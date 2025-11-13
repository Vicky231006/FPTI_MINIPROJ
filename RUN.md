# 🚀 How to Run SaveMore - Quick Reference

## Prerequisites
- Node.js 18+ installed
- Python 3.10+ installed
- Gemini API key from https://ai.google.dev (optional but recommended)

## ⚡ Quick Start

### Terminal 1: Backend
```bash
cd c:/Users/Vicky/fpti_proj
python -m flask --app backend.save_more.main run --port 8000
```

**Expected output:**
```
 * Running on http://127.0.0.1:8000
 * Debug mode: off
```

### Terminal 2: Frontend
```bash
cd c:/Users/Vicky/fpti_proj/frontend
npm run dev
```

**Expected output:**
```
  ➜  Local:   http://localhost:5174/
  ➜  press h to show help
```

### Terminal 3: Open Browser
Navigate to: **http://localhost:5174**

---

## 🔑 Gemini API Key Setup

### Get Your Free API Key:
1. Go to https://ai.google.dev
2. Click "Get API Key"
3. Click "Create API Key in new project"
4. Copy the generated key

### Add to Frontend:
Edit `frontend/.env`:
```properties
VITE_API_URL=http://localhost:8000
VITE_GEMINI_API_KEY=YOUR_KEY_HERE
```

### Restart Frontend Dev Server:
```bash
# Ctrl+C to stop current server
cd c:/Users/Vicky/fpti_proj/frontend
npm run dev
```

---

## 📋 Test Workflow

### 1. Register Account
```
Email: test@example.com
Password: password123
Monthly Income: 50000
Savings Goal: 20%
Risk: Moderate
```

### 2. Create Sample CSV
File: `transactions.csv`
```csv
date,amount,description
2024-11-01,5000,Amazon Grocery
2024-11-02,20000,Landlord Rent
2024-11-03,1500,Uber Ride
2024-11-04,800,Spotify Sub
2024-11-05,2000,Restaurant Dinner
```

### 3. Upload CSV
- Click "Import Transactions" on Dashboard
- Upload the CSV file
- See summary with total spend and categories
- Click "View All" to see full transaction list
- Click "Upload All" to save

### 4. Generate Budget
- Click "Generate AI Budget"
- See AI-suggested budgets per category
- Check spending alerts

### 5. Chat with AI
- On Budget page, click "💬 Ask AI"
- Ask questions like:
  - "What are my top spending categories?"
  - "How can I save more money?"
  - "What's my average monthly spend?"
- Get personalized advice based on YOUR transactions

### 6. Try Dark Mode
- Click moon icon (🌙) in top-right
- All pages switch instantly
- Preference saves automatically

---

## 🐛 Troubleshooting

### Backend Won't Start
```bash
# Check if port 8000 is in use
netstat -ano | grep 8000

# If in use, try different port
python -m flask --app backend.save_more.main run --port 8001
```

### Frontend Won't Start
```bash
# Clear cache
rm -rf frontend/node_modules
rm -rf frontend/dist
npm install

# Try again
npm run dev
```

### API Key Not Working
1. Check `frontend/.env` has `VITE_GEMINI_API_KEY=AIzaSy...`
2. Restart frontend dev server
3. Open DevTools (F12) → Console
4. Should see either:
   - ✅ Successful AI response
   - ❌ "API returned 404" means key is invalid

### CSV Not Showing Data
1. Ensure CSV has columns: `date,amount,description`
2. Check browser console for errors
3. Verify transactions saved: check database or `/api/transactions`

### Dark Mode Not Changing
1. Hard refresh: `Ctrl+Shift+R`
2. Check localStorage: DevTools → Application → Local Storage
3. Should see `theme: "dark"` or `theme: "light"`

---

## 📊 File Locations

| File | Purpose |
|------|---------|
| `frontend/src/pages/Onboarding.tsx` | Registration form with proper theming |
| `frontend/src/pages/Dashboard.tsx` | Main dashboard, CSV upload |
| `frontend/src/pages/BudgetSuggestion.tsx` | Budget analysis, AI chat |
| `frontend/src/services/aiService.ts` | Gemini API integration |
| `frontend/.env` | Frontend config (API key here!) |
| `backend/save_more/main.py` | Flask backend |

---

## 🎨 Features Working

✅ User registration with 4-step onboarding  
✅ Dark/light mode toggle with persistence  
✅ CSV import with auto-categorization  
✅ Transaction preview and full listing  
✅ Real-time data propagation across pages  
✅ AI-powered budget suggestions  
✅ AI chat overlay with transaction context  
✅ Spending alerts and projections  
✅ Responsive mobile-friendly design  

---

## 📈 Next Steps

- [ ] Upload your real transaction data (CSV)
- [ ] Get Gemini API key for AI features
- [ ] Set savings goals and budget limits
- [ ] Check spending alerts weekly
- [ ] Ask AI for savings advice

---

## 💬 Support

If something breaks:
1. Check the console (F12)
2. Read error message carefully
3. See `FIXES_APPLIED.md` for detailed solutions
4. Check `PRODUCTION_READY.md` for architecture notes

---

**Happy budgeting! 💰**
