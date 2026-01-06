# How to Run the Mind Zone Chatbot Project

This project consists of two parts:
1. **FastAPI Backend** (Python) - Runs on port 7005
2. **React Frontend** (Node.js) - Runs on port 3000

## Prerequisites

1. **Python 3.8+** installed
2. **Node.js 16+** installed (download from https://nodejs.org/)
3. **OpenAI API Key** (set in `.env` file)

## Step 1: Install Python Dependencies

Open PowerShell in the project root directory:

```powershell
# Navigate to project root
cd "E:\dVerse Technologies - From Dec\Witmar-Singam-Work"

# Install Python packages
pip install -r requirements.txt
```

## Step 2: Set Up Environment Variables

Create a `.env` file in the project root with your OpenAI API key:

```powershell
# Create .env file
@"
OPENAI_API_KEY=your_openai_api_key_here
"@ | Out-File -FilePath .env -Encoding utf8
```

Replace `your_openai_api_key_here` with your actual OpenAI API key.

## Step 3: Install React Dependencies

```powershell
# Navigate to gui folder
cd gui

# Install Node.js packages
npm install
```

## Step 4: Start the Backend Server

Open **Terminal 1** (PowerShell):

```powershell
# Navigate to project root
cd "E:\dVerse Technologies - From Dec\Witmar-Singam-Work"

# Start the FastAPI backend
python run.py
```

You should see:
```
INFO:     Started server process
INFO:     Uvicorn running on http://0.0.0.0:7005 (Press CTRL+C to quit)
```

**Keep this terminal open!**

## Step 5: Start the React Frontend

Open **Terminal 2** (PowerShell - a new window):

```powershell
# Navigate to gui folder
cd "E:\dVerse Technologies - From Dec\Witmar-Singam-Work\gui"

# Start the React development server
npm start
```

You should see:
```
Compiled successfully!
You can now view mind-zone-chatbot-gui in the browser.
  Local:            http://localhost:3000
```

The browser should automatically open to `http://localhost:3000`

**Keep this terminal open too!**

## Step 6: Access the Application

- **React Frontend (Chatbot UI):** http://localhost:3000
- **FastAPI Backend API:** http://localhost:7005
- **API Documentation:** http://localhost:7005/docs

## Quick Start Commands Summary

### Terminal 1 (Backend):
```powershell
cd "E:\dVerse Technologies - From Dec\Witmar-Singam-Work"
python run.py
```

### Terminal 2 (Frontend):
```powershell
cd "E:\dVerse Technologies - From Dec\Witmar-Singam-Work\gui"
npm start
```

## Troubleshooting

### Backend won't start:
- Check if port 7005 is already in use:
  ```powershell
  Get-NetTCPConnection -LocalPort 7005
  ```
- Kill the process if needed:
  ```powershell
  Get-NetTCPConnection -LocalPort 7005 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
  ```

### Frontend won't start:
- Make sure you ran `npm install` in the `gui` folder
- Check if port 3000 is already in use
- Clear cache: `Remove-Item -Recurse -Force node_modules\.cache`

### "Failed to fetch" error:
- Make sure the backend is running on port 7005
- Check that both servers are running
- Verify the backend is accessible at http://localhost:7005/docs

### Missing dependencies:
- Backend: `pip install -r requirements.txt`
- Frontend: `cd gui && npm install`

## Project Structure

```
Witmar-Singam-Work/
├── src/              # Backend Python code
│   ├── api/         # FastAPI endpoints
│   ├── core/        # Chatbot logic
│   ├── storage/     # Data storage
│   └── config/      # Configuration
├── gui/              # React frontend
│   ├── src/         # React components
│   └── public/      # Static files
├── data/             # Excel files and database
├── run.py           # Backend entry point
└── requirements.txt # Python dependencies
```

## Stopping the Servers

- Press `Ctrl+C` in each terminal to stop the servers
- Close the terminal windows

## Next Steps

1. Open http://localhost:3000 in your browser
2. Start chatting with the chatbot!
3. The interface will show conversation insights, zones, and mood detection

