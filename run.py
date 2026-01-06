"""Main entry point for the Mind Zone Chatbot API."""
import sys
import os

# Add project root to path
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Use Flask by default, uncomment to use FastAPI
USE_FLASK = True

if USE_FLASK:
    from src.api.main_flask import app
    if __name__ == "__main__":
        app.run(host="0.0.0.0", port=8000, debug=True)
else:
    from src.api.main import app
    import uvicorn
    if __name__ == "__main__":
        uvicorn.run(app, host="0.0.0.0", port=8000)
