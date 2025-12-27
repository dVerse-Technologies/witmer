# Project Structure

```
Witmar-Singam-Work/
├── run.py                          # Main entry point - Run this to start the server
├── requirements.txt                # Python dependencies
├── README.md                       # Main documentation
├── HOW_TO_RUN.md                  # Quick start guide
├── .env                           # Environment variables (create this)
│
├── src/                           # Source code
│   ├── __init__.py
│   ├── api/                       # FastAPI endpoints
│   │   ├── __init__.py
│   │   └── main.py               # API routes
│   ├── core/                      # Core chatbot logic
│   │   ├── __init__.py
│   │   ├── chatbot.py            # Main chatbot orchestrator
│   │   ├── context_memory.py     # Conversation history
│   │   ├── intent_detector.py    # Intent detection
│   │   ├── response_selector.py  # Response selection
│   │   ├── safety_monitor.py     # Safety checks
│   │   └── time_awareness.py     # Time-based features
│   ├── storage/                   # Data storage
│   │   ├── __init__.py
│   │   ├── excel_reader.py       # Excel file reader
│   │   └── lancedb_storage.py    # LanceDB storage
│   ├── config/                     # Configuration
│   │   ├── __init__.py
│   │   └── config.py             # App configuration
│   └── utils/                      # Utilities
│       └── __init__.py
│
├── data/                          # Data files
│   ├── mindN-Gym BTS Intents Responses Final.xlsx  # Excel data
│   └── lancedb_data/              # LanceDB database
│
├── docs/                          # Documentation
│   ├── *.md                       # Various documentation files
│   └── *.json                     # Postman collections
│
└── tests/                         # Test files
    └── test_*.py
```

## How to Run

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Create `.env` file:
   ```
   OPENAI_API_KEY=your_key_here
   ```

3. Run the server:
   ```bash
   python run.py
   ```

4. Access API:
   - API: http://localhost:8000
   - Docs: http://localhost:8000/docs

