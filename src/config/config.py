"""Configuration settings for the chatbot system."""
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    """Application configuration."""
    
    # OpenAI Configuration
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL = "gpt-4-turbo-preview"  # Can be changed to gpt-3.5-turbo for cost savings
    
    # Google Calendar OAuth Configuration
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:7005/auth/google/callback")
    GOOGLE_SCOPES = ["https://www.googleapis.com/auth/calendar.events"]
    
    # Check if Google Calendar is configured (optional - won't break if not set)
    GOOGLE_CALENDAR_ENABLED = bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)
    
    # Excel File Configuration
    PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    # Check multiple possible locations for the Excel file
    excel_paths = [
        os.path.join(PROJECT_ROOT, "data", "mindN-Gym BTS Intents Responses Final.xlsx"),
        os.path.join(PROJECT_ROOT, "src", "data", "mindN-Gym BTS Intents Responses Final.xlsx"),
        os.path.join(PROJECT_ROOT, "mindN-Gym BTS Intents Responses Final.xlsx")
    ]
    EXCEL_FILE_PATH = os.getenv("EXCEL_FILE_PATH", None)
    if not EXCEL_FILE_PATH:
        for path in excel_paths:
            if os.path.exists(path):
                EXCEL_FILE_PATH = path
                break
        if not EXCEL_FILE_PATH:
            EXCEL_FILE_PATH = excel_paths[0]  # Default to first path
    
    # Application URLs
    MIND_GYM_BASE_URL = os.getenv("MIND_GYM_BASE_URL", "https://mindgym.example.com")
    MIND_N_APP_BASE_URL = os.getenv("MIND_N_APP_BASE_URL", "https://mindn.example.com")
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")  # React dev server URL
    
    # Chatbot Settings
    MAX_CONTEXT_HISTORY = 20  # Number of previous messages to keep in context
    TEMPERATURE = 0.7  # LLM temperature for response generation
    MIN_CONVERSATIONS_BEFORE_LINK = 3  # Minimum conversations before suggesting link
    
    # JSON Storage Configuration (replaces LanceDB)
    JSON_STORAGE_PATH = os.getenv("JSON_STORAGE_PATH", os.path.join(PROJECT_ROOT, "data", "chatbot_data.json"))
    
    # Safety Keywords (for safety monitoring)
    SAFETY_KEYWORDS = [
        "suicide", "kill myself", "end my life", "self harm", 
        "depression", "hopeless", "worthless", "abuse", "violence"
    ]
    
    # Zone Definitions
    ZONES = {
        "resilience": {
            "name": "Resilience Zone",
            "keywords": ["resilience_pressure", "executing_under_pressure", "mental_stamina", "stress_management_performance"],
            "scenario": "High-Performance Team Under Pressure"
        },
        "creativity": {
            "name": "Creativity Zone",
            "keywords": ["creative_breakthrough", "problem_reframing", "ideation_generation", "collaborative_creativity"],
            "scenario": "Creative Problem-Solving in Product Teams"
        },
        "focus": {
            "name": "Focus Zone",
            "keywords": ["focus_deep_work", "attention_training", "flow_state", "distraction_management"],
            "scenario": "Focus and Deep Work for Knowledge Workers"
        },
        "synergy": {
            "name": "Synergy Zone",
            "keywords": ["team_collaboration", "team_trust", "cross_functional_teams", "communication_effectiveness"],
            "scenario": "Team Synergy and Collaboration"
        }
    }

