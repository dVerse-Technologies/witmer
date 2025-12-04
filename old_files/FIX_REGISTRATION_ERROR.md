# Fix Registration Error - Step by Step

## The Problem

"Registration failed" usually means the database tables haven't been created yet.

## Quick Fix

### Step 1: Check if Database Tables Exist

The registration needs these tables:
- `users`
- `consent_tracking`
- `user_context_memory`

**If these don't exist, registration will fail!**

### Step 2: Create the Tables

**Option A: Using pgAdmin (Easiest)**

1. Open **pgAdmin**
2. Enter your PostgreSQL password
3. Right-click on **mindn_db** database → **Query Tool**
4. Open file: `database\schema.sql`
5. Copy ALL contents (Ctrl+A, Ctrl+C)
6. Paste into Query Tool (Ctrl+V)
7. Click **Execute** (F5)
8. Wait for "Success" messages

**Option B: Using Command Line**

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d mindn_db -f database\schema.sql
```

Enter your PostgreSQL password when prompted.

### Step 3: Restart Backend Server

After creating tables, restart your backend:

1. Stop backend (Ctrl+C in backend terminal)
2. Start again:
```powershell
cd backend
npm run dev
```

### Step 4: Try Registration Again

1. Go to http://localhost:3000/register
2. Fill in the form
3. Check consent box ✅
4. Click Register

---

## Check Backend Logs

Look at your backend terminal. You should see error messages like:

- `relation "users" does not exist` → Tables not created
- `relation "consent_tracking" does not exist` → Tables not created
- `duplicate key value` → User already exists

The improved error handling will now show you exactly what's wrong!

---

## Common Issues

### Issue 1: "relation does not exist"
**Solution:** Run `database/schema.sql` to create tables

### Issue 2: "User already exists"
**Solution:** Use a different email or delete the existing user

### Issue 3: "Cannot connect to database"
**Solution:** 
- Check PostgreSQL is running
- Check password in `.env` is correct
- Check `DATABASE_URL` in backend `.env`

### Issue 4: Backend not running
**Solution:** Make sure backend is running on port 3001

---

## Verify Tables Were Created

After running schema.sql, verify tables exist:

**In pgAdmin:**
1. Expand **mindn_db** → **Schemas** → **public** → **Tables**
2. You should see: `users`, `consent_tracking`, `user_context_memory`, etc.

**Or using command line:**
```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d mindn_db -c "\dt"
```

---

## Still Having Issues?

1. **Check backend terminal** - Look for error messages
2. **Check browser console** - Press F12, look at Console tab
3. **Check database connection** - Verify `.env` file has correct password
4. **Check PostgreSQL is running** - Windows Services → PostgreSQL

---

## Success!

Once tables are created and backend restarted, registration should work! ✅

