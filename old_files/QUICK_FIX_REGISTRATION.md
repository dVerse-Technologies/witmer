# Quick Fix: Registration Error

## Most Likely Cause

**Database tables don't exist yet!** 

Registration needs these tables:
- `users`
- `consent_tracking`  
- `user_context_memory`

## Quick Fix (2 Steps)

### Step 1: Check Database Tables

Run this command in PowerShell:

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1\backend
npm run check-db
```

This will tell you which tables are missing.

### Step 2: Create Missing Tables

**Using pgAdmin (Easiest):**

1. Open **pgAdmin**
2. Right-click **mindn_db** → **Query Tool**
3. Open `database\schema.sql` file
4. Copy ALL text (Ctrl+A, Ctrl+C)
5. Paste into Query Tool (Ctrl+V)
6. Click **Execute** (F5)
7. Wait for "Success" messages

**Or using command line:**

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d mindn_db -f database\schema.sql
```

Enter your PostgreSQL password when prompted.

### Step 3: Restart Backend

1. Stop backend (Ctrl+C)
2. Start again:
```powershell
cd backend
npm run dev
```

### Step 4: Try Registration Again

Go to http://localhost:3000/register and try again!

---

## What I Fixed

1. ✅ Better error messages - now shows exactly what's wrong
2. ✅ Database check script - `npm run check-db` to verify tables
3. ✅ Frontend shows detailed errors

---

## Check Backend Terminal

After trying to register, check your backend terminal. You'll now see:
- Exact error message
- Which table is missing
- What went wrong

---

## Still Not Working?

1. **Check backend is running** - Should see "running on port 3001"
2. **Check database connection** - Verify `.env` has correct password
3. **Check PostgreSQL is running** - Windows Services → PostgreSQL
4. **Run database check** - `npm run check-db` in backend folder

---

**The improved error messages will now tell you exactly what's wrong!** ✅

