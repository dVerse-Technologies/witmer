# Setting Up Environment Variables

## Option 1: Create .env File (Recommended)

Create a file named `.env` in the project root with:
```
OPENAI_API_KEY=your_openai_api_key_here
JWT_SECRET_KEY=your_jwt_secret_key_here
```

**Note:** The `.env` file has been created for you automatically!

### JWT Secret Key

The `JWT_SECRET_KEY` is used to sign and verify authentication tokens. It should be a long, random string.

**How to generate a JWT secret key:**

1. **Using Python (Recommended):**
   ```powershell
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```
   This will output a secure random key like: `wS9Bw0mJNR_hhEkCSOTlvN2sEFYfEJ4WAMN3tkCkl2Q`

2. **Using PowerShell:**
   ```powershell
   -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 64 | ForEach-Object {[char]$_})
   ```

3. **Online generator:** Use any secure random string generator (64+ characters recommended)

**Important:** 
- Keep this key secret and never commit it to version control
- Use a different key for production vs development
- The key should be at least 32 characters long

## Option 2: Set in PowerShell (Temporary)

If you want to set it temporarily in PowerShell:
```powershell
$env:OPENAI_API_KEY = "your_openai_api_key_here"
```

This only works for the current PowerShell session.

## Option 3: Set System Environment Variable (Windows)

1. Press `Win + R`, type `sysdm.cpl`, press Enter
2. Go to "Advanced" tab → Click "Environment Variables"
3. Under "User variables", click "New"
4. Variable name: `OPENAI_API_KEY`
5. Variable value: `your_openai_api_key_here`
6. Click OK

---

**Recommended:** Use Option 1 (`.env` file) - it's already created and ready to use!

