# Quick Fix: Can't Access Server

## Problem
You're trying to access `http://0.0.0.0:8000/` and getting an error.

## Solution

**Use one of these URLs instead:**
- ✅ http://localhost:8000
- ✅ http://127.0.0.1:8000

**NOT:**
- ❌ http://0.0.0.0:8000 (This won't work in browsers!)

## Explanation

`0.0.0.0` is a bind address - it tells the server to listen on all network interfaces. But you can't use it to access the server from a browser. Use `localhost` or `127.0.0.1` instead.

## Quick Test

1. Make sure the server is running:
   ```bash
   python main.py
   ```

2. Open your browser and go to:
   - http://localhost:8000/docs (Interactive API documentation)
   - http://localhost:8000/ (API root)

That's it!

