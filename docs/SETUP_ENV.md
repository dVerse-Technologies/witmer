# Setting Up Environment Variables

## Option 1: Create .env File (Recommended)

Create a file named `.env` in the project root with:
```
OPENAI_API_KEY=your_openai_api_key_here
```

**Note:** The `.env` file has been created for you automatically!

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

