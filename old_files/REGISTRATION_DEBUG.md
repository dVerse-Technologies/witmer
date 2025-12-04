# Registration Debug Guide

## ✅ Good News!

Your database tables **all exist**! The check passed:
- ✅ users
- ✅ user_context_memory  
- ✅ consent_tracking
- ✅ All other tables

So the registration error is likely something else.

---

## 🔍 Next Steps to Debug

### Step 1: Check Backend Server is Running

Make sure backend is running:

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1\backend
npm run dev
```

You should see:
```
🚀 Mindn 2.0 Backend running on port 3001
```

**Keep this terminal open!**

---

### Step 2: Try Registration Again

1. Go to http://localhost:3000/register
2. Fill in:
   - Email: `test@example.com`
   - Password: `password123` (at least 6 characters)
   - Check consent box ✅
3. Click Register

---

### Step 3: Check Backend Terminal for Errors

After clicking Register, **immediately check your backend terminal**. You should now see:

**If tables are missing:**
```
Error: relation "users" does not exist
```

**If user already exists:**
```
Error: duplicate key value violates unique constraint
```

**If database connection fails:**
```
Error: connect ECONNREFUSED
```

**If JWT_SECRET is missing:**
```
Error: secretOrPrivateKey must have a value
```

---

### Step 4: Check Browser Console

1. Press **F12** in your browser
2. Go to **Console** tab
3. Try registering again
4. Look for any red error messages

---

## 🐛 Common Issues & Fixes

### Issue 1: "Cannot connect to server"
**Fix:** Backend not running. Start it with `npm run dev` in backend folder.

### Issue 2: "User already exists"
**Fix:** Use a different email address.

### Issue 3: "JWT_SECRET must have a value"
**Fix:** Check `backend/.env` file has `JWT_SECRET=something`

### Issue 4: "Database connection error"
**Fix:** 
- Check PostgreSQL is running (Windows Services)
- Check `DATABASE_URL` in `backend/.env` has correct password
- Password in `.env` should match your PostgreSQL password

### Issue 5: Frontend can't reach backend
**Fix:**
- Check backend is running on port 3001
- Check `frontend/.env` has `REACT_APP_API_URL=http://localhost:3001/api`
- Check browser console for CORS errors

---

## 📋 Checklist

- [ ] Backend server running (shows "port 3001")
- [ ] Frontend server running (browser opens)
- [ ] Database tables exist (✅ confirmed!)
- [ ] `.env` file has correct database password
- [ ] `.env` file has `JWT_SECRET` set
- [ ] PostgreSQL is running
- [ ] Try registering with a NEW email (not used before)

---

## 🔧 What I Fixed

1. ✅ Fixed database check script path
2. ✅ Improved error messages in backend
3. ✅ Improved error display in frontend
4. ✅ Database check confirms all tables exist

---

## 💡 Next Steps

1. **Start backend** (if not running)
2. **Try registration** again
3. **Check backend terminal** for specific error message
4. **Check browser console** (F12) for errors
5. **Share the error message** you see - it will now be much more specific!

---

The improved error handling will now show you **exactly** what's wrong! 🎯

