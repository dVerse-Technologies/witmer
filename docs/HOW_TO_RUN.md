# How to Run the Project

## Quick Start

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Set up environment:**
   Create `.env` file with:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   ```

3. **Run the server:**
   ```bash
   python run.py
   ```

4. **Access the API:**
   - Website: http://localhost:7005
   - API: http://localhost:7005
   - Docs: http://localhost:7005/docs

## Project Structure

```
├── src/
│   ├── core/          # Core chatbot logic
│   ├── storage/       # Data storage (Excel, LanceDB)
│   ├── api/           # FastAPI endpoints
│   ├── config/        # Configuration
│   └── utils/         # Utilities
├── data/              # Excel files and database
├── tests/             # Test files
├── docs/              # Documentation
└── run.py             # Main entry point
```
