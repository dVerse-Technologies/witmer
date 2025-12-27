# Git Upload Commands

## Commands to Create New Branch and Upload Project

**Run these commands in PowerShell from your project directory:**

```powershell
# 1. Navigate to your project directory (if not already there)
cd "E:\dVerse Technologies - From Dec\Witmar-Singam-Work"

# 2. Initialize git (if not already initialized)
git init

# 3. Add remote repository (if not already added)
git remote add origin https://github.com/dVerse-Technologies/witmer.git

# 4. Fetch existing branches
git fetch origin

# 5. Create and checkout new branch (replace 'chatbot-api' with your preferred branch name)
git checkout -b chatbot-api

# 6. Add all files
git add .

# 7. Commit changes
git commit -m "Add Mind Zone Chatbot API - Python FastAPI implementation"

# 8. Push to new branch (first time - sets upstream)
git push -u origin chatbot-api
```

**If remote already exists and you want to update it:**

```powershell
# Check current remote
git remote -v

# If origin points to wrong URL, update it:
git remote set-url origin https://github.com/dVerse-Technologies/witmer.git

# Then proceed with steps 4-8 above
```

**Alternative: If you want to start fresh from the existing repo:**

```powershell
# 1. Clone the repository first
git clone https://github.com/dVerse-Technologies/witmer.git
cd witmer

# 2. Create new branch
git checkout -b chatbot-api

# 3. Copy your project files to this directory
# (Copy all files from Witmar-Singam-Work to witmer directory)

# 4. Add, commit, and push
git add .
git commit -m "Add Mind Zone Chatbot API - Python FastAPI implementation"
git push -u origin chatbot-api
```

