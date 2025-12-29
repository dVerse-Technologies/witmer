"""FastAPI application for the chatbot API."""
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List, Dict
from src.core.chatbot import Chatbot
from src.core.time_awareness import TimeAwareness
from src.config.config import Config
import os
import json

app = FastAPI(title="Mind Zone Chatbot API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store chatbot instances per user
chatbots: Dict[str, Chatbot] = {}
time_awareness_systems: Dict[str, TimeAwareness] = {}


def get_chatbot(user_id: str) -> Chatbot:
    """Get or create chatbot instance for user."""
    if user_id not in chatbots:
        chatbots[user_id] = Chatbot(user_id=user_id)
        time_awareness_systems[user_id] = TimeAwareness(user_id=user_id)
    return chatbots[user_id]


def get_time_awareness(user_id: str) -> TimeAwareness:
    """Get or create time awareness instance for user."""
    if user_id not in time_awareness_systems:
        time_awareness_systems[user_id] = TimeAwareness(user_id=user_id)
    return time_awareness_systems[user_id]


# Request/Response Models
class ChatMessage(BaseModel):
    message: str
    user_id: str = "default"


class ChatResponse(BaseModel):
    response: str
    intent_id: str
    zone: Optional[str]
    mood: str
    safety_concern: bool
    safety_resources: Optional[List[Dict]]
    link_type: Optional[str]
    link_url: Optional[str]
    zone_activation: Optional[Dict]
    variation_number: Optional[int]
    keywords: List[str]
    time_suggestion: Optional[Dict] = None
    conversation_stage: Optional[str] = None


class HistoryResponse(BaseModel):
    messages: List[Dict]
    user_profile: Dict
    zone_preferences: Dict[str, int]


class NudgeRequest(BaseModel):
    message: str
    scheduled_time: str  # ISO format datetime
    nudge_type: str = "reminder"
    zone: Optional[str] = None
    link_url: Optional[str] = None


# Serve GUI static files (React build or development)
gui_build_path = os.path.join(Config.PROJECT_ROOT, "gui", "build")
gui_public_path = os.path.join(Config.PROJECT_ROOT, "gui", "public")

# Check for React build first (production), then fallback to public folder
if os.path.exists(gui_build_path):
    app.mount("/static", StaticFiles(directory=os.path.join(gui_build_path, "static")), name="static")
    @app.get("/")
    async def root():
        """Root endpoint - serve React build."""
        return FileResponse(os.path.join(gui_build_path, "index.html"))
    @app.get("/{full_path:path}")
    async def serve_react_app(full_path: str):
        """Serve React app for all routes (SPA routing)."""
        # Don't serve API routes
        if full_path.startswith("api/") or full_path.startswith("chat") or full_path.startswith("history") or full_path.startswith("profile") or full_path.startswith("zones") or full_path.startswith("docs") or full_path.startswith("openapi.json"):
            raise HTTPException(status_code=404)
        file_path = os.path.join(gui_build_path, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        # For SPA routing, return index.html
        return FileResponse(os.path.join(gui_build_path, "index.html"))
elif os.path.exists(gui_public_path):
    app.mount("/gui", StaticFiles(directory=gui_public_path, html=True), name="gui")
    @app.get("/")
    async def root():
        """Root endpoint - serve GUI."""
        return FileResponse(os.path.join(gui_public_path, "index.html"))
else:
    @app.get("/")
    async def root():
        """Root endpoint."""
        return {
            "message": "Mind Zone Chatbot API",
            "version": "1.0.0",
            "features": [
                "Intent detection and zone mapping",
                "Context memory",
                "Mood analysis",
                "Safety monitoring",
                "Time awareness and proactive nudges"
            ],
            "gui": "GUI not found. Run 'npm install && npm start' in the gui folder, or build with 'npm run build'."
        }


@app.post("/chat", response_model=ChatResponse)
async def chat(message_data: ChatMessage):
    """
    Process a chat message and return response.
    
    Features:
    - Intent detection
    - Zone mapping
    - Response selection (6 variations)
    - Mood analysis
    - Safety monitoring
    - Context memory
    """
    try:
        chatbot = get_chatbot(message_data.user_id)
        time_awareness = get_time_awareness(message_data.user_id)
        
        # Process message
        result = chatbot.process_message(message_data.message)
        
        # Add time-based suggestion if available
        zone_prefs = chatbot.get_zone_preferences()
        time_suggestion = time_awareness.get_time_based_suggestion(zone_prefs)
        if time_suggestion:
            result["time_suggestion"] = time_suggestion
        
        # Check for pending nudges
        pending_nudges = time_awareness.check_pending_nudges()
        if pending_nudges:
            # Add nudge information to response (could be sent separately)
            result["pending_nudges"] = [n["message"] for n in pending_nudges[:3]]
            # Mark nudges as sent
            for nudge in pending_nudges:
                time_awareness.mark_nudge_sent(nudge["id"])
        
        return ChatResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing message: {str(e)}")


@app.post("/chat/test")
async def chat_test(request: Request):
    """
    Simple test endpoint for Postman/testing.
    Accepts JSON body or form-data.
    
    JSON Body Example:
    {
        "message": "I'm feeling stressed",
        "user_id": "user1"
    }
    
    Form-data Example:
    message=I'm feeling stressed
    user_id=user1
    """
    try:
        content_type = request.headers.get("content-type", "")
        
        if "application/json" in content_type:
            # JSON body
            body = await request.json()
            message = body.get("message")
            user_id = body.get("user_id", "test_user")
        else:
            # Form-data
            form_data = await request.form()
            message = form_data.get("message")
            user_id = form_data.get("user_id", "test_user")
        
        if not message:
            return {
                "success": False,
                "error": "Message is required. Send 'message' in JSON body or form-data."
            }
        
        chatbot = get_chatbot(user_id)
        result = chatbot.process_message(message)
        
        return {
            "success": True,
            "message": result["response"],
            "intent_id": result.get("intent_id"),
            "zone": result.get("zone"),
            "mood": result.get("mood"),
            "link_url": result.get("link_url")
        }
    except Exception as e:
        import traceback
        return {
            "success": False,
            "error": str(e)
        }


@app.get("/history/{user_id}", response_model=HistoryResponse)
async def get_history(user_id: str, limit: Optional[int] = None):
    """Get conversation history for a user."""
    try:
        chatbot = get_chatbot(user_id)
        messages = chatbot.get_conversation_history(limit)
        profile = chatbot.get_user_profile()
        zone_prefs = chatbot.get_zone_preferences()
        
        return HistoryResponse(
            messages=messages,
            user_profile=profile,
            zone_preferences=zone_prefs
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving history: {str(e)}")


@app.delete("/history/{user_id}")
async def clear_history(user_id: str):
    """Clear conversation history for a user."""
    try:
        chatbot = get_chatbot(user_id)
        chatbot.clear_history()
        return {"message": "History cleared successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error clearing history: {str(e)}")


@app.get("/profile/{user_id}")
async def get_profile(user_id: str):
    """Get user profile information."""
    try:
        chatbot = get_chatbot(user_id)
        profile = chatbot.get_user_profile()
        zone_prefs = chatbot.get_zone_preferences()
        
        return {
            "user_id": user_id,
            "profile": profile,
            "zone_preferences": zone_prefs
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving profile: {str(e)}")


@app.post("/nudges/{user_id}")
async def create_nudge(user_id: str, nudge_data: NudgeRequest):
    """Create a proactive nudge for a user."""
    try:
        from datetime import datetime
        time_awareness = get_time_awareness(user_id)
        
        scheduled_time = datetime.fromisoformat(nudge_data.scheduled_time)
        nudge = time_awareness.create_nudge(
            message=nudge_data.message,
            scheduled_time=scheduled_time,
            nudge_type=nudge_data.nudge_type,
            zone=nudge_data.zone,
            link_url=nudge_data.link_url
        )
        
        return {"message": "Nudge created successfully", "nudge": nudge}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating nudge: {str(e)}")


@app.get("/nudges/{user_id}/pending")
async def get_pending_nudges(user_id: str):
    """Get pending nudges for a user."""
    try:
        time_awareness = get_time_awareness(user_id)
        nudges = time_awareness.check_pending_nudges()
        
        return {"pending_nudges": nudges, "count": len(nudges)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving nudges: {str(e)}")


@app.post("/nudges/{user_id}/smart")
async def create_smart_nudge(user_id: str, zone: str):
    """Create a smart nudge based on zone and time context."""
    try:
        time_awareness = get_time_awareness(user_id)
        chatbot = get_chatbot(user_id)
        zone_prefs = chatbot.get_zone_preferences()
        
        nudge = time_awareness.create_smart_nudge(zone, context={"zone_preferences": zone_prefs})
        
        if nudge:
            return {"message": "Smart nudge created successfully", "nudge": nudge}
        else:
            raise HTTPException(status_code=400, detail="Invalid zone")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating smart nudge: {str(e)}")


@app.get("/time-context/{user_id}")
async def get_time_context(user_id: str):
    """Get current time context for a user."""
    try:
        time_awareness = get_time_awareness(user_id)
        context = time_awareness.get_time_context()
        suggestion = time_awareness.get_time_based_suggestion()
        
        return {
            "time_context": context,
            "suggestion": suggestion
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving time context: {str(e)}")


@app.get("/zones")
async def get_zones():
    """Get information about all zones."""
    return {
        "zones": Config.ZONES,
        "descriptions": {
            zone: {
                "name": data["name"],
                "scenario": data["scenario"],
                "keywords": data["keywords"]
            }
            for zone, data in Config.ZONES.items()
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=7005)
