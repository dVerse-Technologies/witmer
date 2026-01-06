# Starting the Backend Server

The React app needs the FastAPI backend to be running. Follow these steps:

## 1. Start the Backend Server

Open a **new PowerShell terminal** (keep the React dev server running in the other terminal) and run:

```powershell
cd "E:\dVerse Technologies - From Dec\Witmar-Singam-Work"
python run.py
```

You should see:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:7005 (Press CTRL+C to quit)
```

## 2. Verify Backend is Running

The backend should be accessible at:
- API: http://localhost:7005
- Docs: http://localhost:7005/docs

## 3. React App Connection

The React app (running on http://localhost:3000) will connect to the backend at http://localhost:7005.

**Important:** Both servers need to be running:
- React dev server: `http://localhost:3000` (from `npm start`)
- FastAPI backend: `http://localhost:7005` (from `python run.py`)

## Troubleshooting

If you get "Failed to fetch" error:
1. Make sure the backend is running on port 7005
2. Check that port 7005 is not blocked by firewall
3. Verify the backend started successfully (check the terminal output)
4. Try accessing http://localhost:7005/docs in your browser to confirm the backend is running









