# Quick Fix for Dev Server Error

If you're getting the `allowedHosts` error, try these solutions:

## Solution 1: Update package.json script (Windows PowerShell)

The start script has been updated. Try running:

```powershell
npm start
```

## Solution 2: Use environment variable

Create a `.env` file in the `gui` folder with:

```
SKIP_PREFLIGHT_CHECK=true
DANGEROUSLY_DISABLE_HOST_CHECK=true
```

Then run:
```powershell
npm start
```

## Solution 3: Clear cache and reinstall

```powershell
# Delete node_modules and package-lock.json
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json

# Reinstall
npm install

# Start again
npm start
```

## Solution 4: Update react-scripts

If the above doesn't work, try updating react-scripts:

```powershell
npm install react-scripts@latest
npm start
```

The error is usually related to webpack dev server configuration. The `.env` file with `DANGEROUSLY_DISABLE_HOST_CHECK=true` should resolve it.









