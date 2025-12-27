# ⚠️ IMPORTANT: Use the Correct URL!

## ❌ WRONG - This Will NOT Work:
```
http://0.0.0.0:8000/
```

## ✅ CORRECT - Use ONE of These:

**Option 1 (Recommended):**
```
http://localhost:8000
```

**Option 2:**
```
http://127.0.0.1:8000
```

## Quick Test:

1. Make sure server is running:
   ```bash
   python main.py
   ```

2. **COPY AND PASTE EXACTLY THIS into your browser:**
   ```
   http://localhost:8000/docs
   ```

   OR

   ```
   http://127.0.0.1:8000/docs
   ```

## Why?

- `0.0.0.0` = Server bind address (internal use only)
- `localhost` or `127.0.0.1` = Your computer's address (browser access)

**Never use 0.0.0.0 in a browser - it will NEVER work!**

