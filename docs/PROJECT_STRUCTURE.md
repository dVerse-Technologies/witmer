# Project Structure

```
mind-zone-chatbot/
├── src/                       # Source code
│   ├── core/                 # Core chatbot logic
│   │   ├── chatbot.py        # Main chatbot orchestrator
│   │   ├── intent_detector.py
│   │   ├── response_selector.py
│   │   ├── context_memory.py
│   │   ├── safety_monitor.py
│   │   └── time_awareness.py
│   ├── storage/              # Data storage
│   │   ├── excel_reader.py   # Excel file reader
│   │   └── lancedb_storage.py # LanceDB storage
│   ├── api/                  # API endpoints
│   │   └── main.py           # FastAPI application
│   ├── config/               # Configuration
│   │   └── config.py         # Settings and config
│   └── utils/                # Utilities (empty for now)
├── data/                     # Data files
│   ├── mindN-Gym BTS Intents Responses Final.xlsx
│   └── lancedb_data/         # LanceDB database
├── tests/                    # Test files
├── docs/                     # Documentation
├── run.py                    # Main entry point
├── requirements.txt          # Dependencies
├── .env                      # Environment variables
└── README.md                 # Project documentation
```

## Folder Purposes

- **src/core/**: Core chatbot logic (intent detection, response selection, memory)
- **src/storage/**: Data storage modules (Excel reader, LanceDB)
- **src/api/**: FastAPI endpoints and routes
- **src/config/**: Configuration settings
- **src/utils/**: Utility functions (for future use)
- **data/**: Excel files and database storage
- **tests/**: Test scripts and examples
- **docs/**: Documentation files

## Running the Project

```bash
python run.py
```

