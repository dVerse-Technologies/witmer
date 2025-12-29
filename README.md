# Mind Zone Chatbot

## Quick Start

### 1. Install Dependencies

**Backend (Python):**
```bash
pip install -r requirements.txt
```

**Frontend (React):**
```bash
cd gui
npm install
```

### 2. Set Up Environment

Create `.env` file in project root:
```
OPENAI_API_KEY=your_openai_api_key_here
```

### 3. Run the Project

**Terminal 1 - Start Backend:**
```bash
python run.py
```

**Terminal 2 - Start Frontend:**
```bash
cd gui
npm start
```

### 4. Access the Application

- **Chatbot UI:** http://localhost:3000
- **API Docs:** http://localhost:7005/docs

For detailed instructions, see [HOW_TO_RUN_PROJECT.md](HOW_TO_RUN_PROJECT.md)

---

# Mind Zone Chatbot

An intelligent chatbot system that analyzes user input, detects intent, maps to zones (Resilience, Creativity, Focus, Synergy), and provides personalized responses with context memory, mood analysis, and safety monitoring.

## Project Structure

```
.
├── src/                    # Source code
│   ├── core/              # Core chatbot modules
│   │   ├── chatbot.py
│   │   ├── intent_detector.py
│   │   ├── response_selector.py
│   │   ├── context_memory.py
│   │   ├── safety_monitor.py
│   │   └── time_awareness.py
│   ├── storage/           # Storage modules
│   │   ├── excel_reader.py
│   │   └── lancedb_storage.py
│   ├── api/               # API endpoints
│   │   └── main.py
│   ├── config/            # Configuration
│   │   └── config.py
│   └── utils/             # Utility modules
├── data/                  # Data files
│   ├── mindN-Gym BTS Intents Responses Final.xlsx
│   └── lancedb_data/      # LanceDB database
├── tests/                 # Test files
├── docs/                  # Documentation
├── run.py                 # Main entry point
└── requirements.txt       # Dependencies
```

## Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure API Key (Required)
Create a `.env` file:
```env
OPENAI_API_KEY=your_openai_api_key_here
```

### 3. Run the Server
```bash
python run.py
```

The server will start at `http://localhost:8000`

## Features

- **Intent Detection & Zone Mapping**: Automatically detects user intent and maps to one of four zones
- **Response Selection**: Chooses from 6 response variations based on context and chat history
- **Context Memory**: Remembers previous conversations for personalized responses
- **Mood Analysis**: Detects emotional state from user input
- **Safety Monitoring**: Detects safety concerns and provides appropriate resources
- **Time Awareness**: Provides time-based suggestions and proactive nudges
- **Excel File Integration**: Reads configuration from Excel file
- **LanceDB Storage**: Uses LanceDB for persistent storage with separate context for each user
- **Diagnostic Conversations**: Asks diagnostic questions and requests permission before sharing links

## Zones

1. **Resilience Zone**: High-Performance Team Under Pressure
2. **Creativity Zone**: Creative Problem-Solving in Product Teams
3. **Focus Zone**: Focus and Deep Work for Knowledge Workers
4. **Synergy Zone**: Team Synergy and Collaboration

## API Endpoints

- `POST /chat` - Full chatbot endpoint
- `POST /chat/test` - Simple test endpoint for Postman
- `GET /history/{user_id}` - Get conversation history
- `GET /profile/{user_id}` - Get user profile
- `GET /zones` - Get zone information
- `GET /docs` - Interactive API documentation

## Testing

**Interactive Docs:** http://localhost:8000/docs

**Postman Collection:** Import `Mind_Zone_Chatbot.postman_collection.json`

## Configuration

All configuration is in `src/config/config.py`:
- `MIN_CONVERSATIONS_BEFORE_LINK = 3` - Number of conversations before asking for link permission
- `MAX_CONTEXT_HISTORY = 20` - Maximum conversation history to keep
- Database and file paths are automatically configured
