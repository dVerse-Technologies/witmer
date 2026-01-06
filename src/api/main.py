"""FastAPI application for the chatbot API."""
from fastapi import FastAPI, HTTPException, Request, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict
from src.core.chatbot import Chatbot
from src.core.time_awareness import TimeAwareness
from src.core.auth import hash_password, verify_password, create_access_token, verify_token, generate_user_id
from src.storage.json_storage import JSONStorage
from src.config.config import Config
import os
import json
import uuid
from datetime import datetime, timedelta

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
storage = JSONStorage(Config.JSON_STORAGE_PATH)
security = HTTPBearer()


def get_chatbot(user_id: str, force_refresh: bool = False) -> Chatbot:
    """Get or create chatbot instance for user."""
    # Force refresh to clear any cached instances with old code
    if force_refresh or user_id not in chatbots:
        chatbots[user_id] = Chatbot(user_id=user_id)
        time_awareness_systems[user_id] = TimeAwareness(user_id=user_id)
    return chatbots[user_id]


def get_time_awareness(user_id: str) -> TimeAwareness:
    """Get or create time awareness instance for user."""
    if user_id not in time_awareness_systems:
        time_awareness_systems[user_id] = TimeAwareness(user_id=user_id)
    return time_awareness_systems[user_id]


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict:
    """Get current authenticated user from token."""
    token = credentials.credentials
    payload = verify_token(token)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    user_id = payload.get("sub")
    user = storage.get_user(user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user


async def get_current_admin(current_user: Dict = Depends(get_current_user)) -> Dict:
    """Verify current user is admin."""
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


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
    action_buttons: Optional[List[Dict]] = None
    intervention_text: Optional[str] = None
    activity_url: Optional[str] = None


class ConversationResponse(BaseModel):
    """Comprehensive response including context, session info, and chatbot reply."""
    chatbot_response: ChatResponse
    conversation_history: List[Dict]
    session_info: Dict
    user_profile: Optional[Dict] = None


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
async def chat(message_data: ChatMessage, authorization: Optional[str] = Header(None)):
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
        # Optional authentication - if token provided, verify it
        if authorization and authorization.startswith("Bearer "):
            token = authorization.split(" ")[1]
            payload = verify_token(token)
            if payload:
                # Use authenticated user_id if token is valid
                authenticated_user_id = payload.get("sub")
                if authenticated_user_id:
                    message_data.user_id = authenticated_user_id
        
        # Force refresh chatbot instance to ensure latest code is used (clears any cached instances)
        chatbot = get_chatbot(message_data.user_id, force_refresh=True)
        time_awareness = get_time_awareness(message_data.user_id)
        
        # Process message
        try:
            result = chatbot.process_message(message_data.message)
        except Exception as e:
            import traceback
            error_trace = traceback.format_exc()
            print(f"Error in chatbot.process_message: {str(e)}")
            print(f"Traceback: {error_trace}")
            raise HTTPException(status_code=500, detail=f"Error processing message: {str(e)}")
        
        # Add time-based suggestion if available
        try:
            zone_prefs = chatbot.get_zone_preferences()
            time_suggestion = time_awareness.get_time_based_suggestion(zone_prefs)
            if time_suggestion:
                result["time_suggestion"] = time_suggestion
        except Exception as e:
            print(f"Warning: Error getting time suggestion: {e}")
        
        # Check for pending nudges
        try:
            pending_nudges = time_awareness.check_pending_nudges()
            if pending_nudges:
                # Add nudge information to response (could be sent separately)
                result["pending_nudges"] = [n["message"] for n in pending_nudges[:3]]
                # Mark nudges as sent
                for nudge in pending_nudges:
                    time_awareness.mark_nudge_sent(nudge["id"])
        except Exception as e:
            print(f"Warning: Error checking nudges: {e}")
        
        # Validate result has all required fields
        required_fields = ["response", "intent_id", "zone", "mood", "variation_number"]
        for field in required_fields:
            if field not in result:
                print(f"Warning: Missing field '{field}' in result, adding default")
                if field == "response":
                    result[field] = "I'm here to help you."
                elif field == "intent_id":
                    result[field] = "default"
                elif field == "zone":
                    result[field] = None
                elif field == "mood":
                    result[field] = "neutral"
                elif field == "variation_number":
                    result[field] = 1
        
        return ChatResponse(**result)
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"Error in /chat endpoint: {str(e)}")
        print(f"Traceback: {error_trace}")
        raise HTTPException(status_code=500, detail=f"Error processing message: {str(e)}")


@app.post("/api/chat/conversation", response_model=ConversationResponse)
async def chat_with_context(message_data: ChatMessage, authorization: Optional[str] = Header(None)):
    """
    Comprehensive chatbot conversation endpoint with context and session information.
    
    This endpoint returns:
    - Chatbot's response to the user's message
    - Full conversation history (context from same session)
    - User's current login/session information
    - User profile data
    
    Authentication:
    - Optional: If Bearer token provided, user_id will be extracted from token
    - If no token: Uses user_id from request body
    
    Request Body:
    {
        "message": "User's message here",
        "user_id": "user123"  // Optional if token provided
    }
    
    Response includes:
    - chatbot_response: The chatbot's reply with all metadata
    - conversation_history: Previous messages from this session
    - session_info: Current user session details
    - user_profile: User profile information
    """
    try:
        authenticated_user_id = None
        user_data = None
        token_payload = None
        
        # Handle authentication
        if authorization and authorization.startswith("Bearer "):
            token = authorization.split(" ")[1]
            token_payload = verify_token(token)
            if token_payload:
                authenticated_user_id = token_payload.get("sub")
                if authenticated_user_id:
                    message_data.user_id = authenticated_user_id
                    # Get user data from storage
                    user_data = storage.get_user(authenticated_user_id)
        
        # If no authenticated user, try to get user by user_id
        if not user_data and message_data.user_id:
            user_data = storage.get_user(message_data.user_id)
        
        # Get chatbot instance
        chatbot = get_chatbot(message_data.user_id, force_refresh=True)
        time_awareness = get_time_awareness(message_data.user_id)
        
        # Get conversation history (context) BEFORE processing new message
        conversation_history = chatbot.context_memory.get_recent_history()
        
        # Process the new message
        try:
            result = chatbot.process_message(message_data.message)
        except Exception as e:
            import traceback
            error_trace = traceback.format_exc()
            print(f"Error in chatbot.process_message: {str(e)}")
            print(f"Traceback: {error_trace}")
            raise HTTPException(status_code=500, detail=f"Error processing message: {str(e)}")
        
        # Add time-based suggestion if available
        try:
            zone_prefs = chatbot.get_zone_preferences()
            time_suggestion = time_awareness.get_time_based_suggestion(zone_prefs)
            if time_suggestion:
                result["time_suggestion"] = time_suggestion
        except Exception as e:
            print(f"Warning: Error getting time suggestion: {e}")
        
        # Check for pending nudges
        try:
            pending_nudges = time_awareness.check_pending_nudges()
            if pending_nudges:
                result["pending_nudges"] = [n["message"] for n in pending_nudges[:3]]
                for nudge in pending_nudges:
                    time_awareness.mark_nudge_sent(nudge["id"])
        except Exception as e:
            print(f"Warning: Error checking nudges: {e}")
        
        # Validate result has all required fields
        required_fields = ["response", "intent_id", "zone", "mood", "variation_number"]
        for field in required_fields:
            if field not in result:
                print(f"Warning: Missing field '{field}' in result, adding default")
                if field == "response":
                    result[field] = "I'm here to help you."
                elif field == "intent_id":
                    result[field] = "default"
                elif field == "zone":
                    result[field] = None
                elif field == "mood":
                    result[field] = "neutral"
                elif field == "variation_number":
                    result[field] = 1
        
        # Get updated conversation history (includes the new message and response)
        updated_history = chatbot.context_memory.get_recent_history()
        
        # Build session info
        session_info = {
            "user_id": message_data.user_id,
            "is_authenticated": authenticated_user_id is not None,
            "session_timestamp": datetime.now().isoformat(),
            "token_expiry": token_payload.get("exp") if token_payload else None,
            "user_role": user_data.get("role") if user_data else None,
            "user_email": user_data.get("email") if user_data else None,
            "conversation_count": len(updated_history),
            "zone_preferences": chatbot.get_zone_preferences()
        }
        
        # Get user profile
        user_profile = chatbot.context_memory.get_user_profile()
        if not user_profile:
            user_profile = {}
        
        # Build response
        return ConversationResponse(
            chatbot_response=ChatResponse(**result),
            conversation_history=updated_history,
            session_info=session_info,
            user_profile=user_profile
        )
        
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"Error in /api/chat/conversation endpoint: {str(e)}")
        print(f"Traceback: {error_trace}")
        raise HTTPException(status_code=500, detail=f"Error processing conversation: {str(e)}")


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
        try:
            zone_prefs = chatbot.get_zone_preferences()
        except Exception as e:
            print(f"Error getting zone preferences: {e}")
            zone_prefs = {'resilience': 0, 'creativity': 0, 'focus': 0, 'synergy': 0}
        
        return HistoryResponse(
            messages=messages,
            user_profile=profile,
            zone_preferences=zone_prefs
        )
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"Error in /history endpoint: {str(e)}")
        print(f"Traceback: {error_trace}")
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
        try:
            zone_prefs = chatbot.get_zone_preferences()
        except Exception as e:
            print(f"Error getting zone preferences: {e}")
            zone_prefs = {'resilience': 0, 'creativity': 0, 'focus': 0, 'synergy': 0}
        
        return {
            "user_id": user_id,
            "profile": profile,
            "zone_preferences": zone_prefs
        }
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"Error in /profile endpoint: {str(e)}")
        print(f"Traceback: {error_trace}")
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


# Authentication Endpoints
class SignUpRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    team_code: Optional[str] = None
    role: str = "user"  # user, team_lead, manager, ceo


class SignInRequest(BaseModel):
    email: EmailStr
    password: str


@app.post("/auth/signup")
async def signup(request: SignUpRequest):
    """User signup."""
    try:
        existing_user = storage.get_user_by_email(request.email)
        if existing_user:
            raise HTTPException(status_code=400, detail="User with this email already exists")
        
        user_id = generate_user_id()
        password_hash = hash_password(request.password)
        
        team_id = None
        if request.team_code:
            team = storage.get_team_by_code(request.team_code)
            if team:
                team_id = team["team_id"]
        
        # Validate role
        valid_roles = ["user", "team_lead", "manager", "ceo", "admin"]
        user_role = request.role if request.role in valid_roles else "user"
        
        storage.create_user(user_id, request.email, password_hash, request.name, user_role, team_id)
        token = create_access_token(data={"sub": user_id, "email": request.email, "role": user_role})
        
        return {
            "token": token,
            "user_id": user_id,
            "email": request.email,
            "name": request.name,
            "role": user_role
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error during signup: {str(e)}")


@app.post("/auth/signin")
async def signin(request: SignInRequest):
    """User signin."""
    try:
        user = storage.get_user_by_email(request.email)
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        if not verify_password(request.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        storage.update_user_login(user["user_id"])
        token = create_access_token(data={"sub": user["user_id"], "email": user["email"], "role": user["role"]})
        
        return {
            "token": token,
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error during signin: {str(e)}")


# Admin Endpoints
@app.get("/admin/users")
async def admin_get_users(current_user: Dict = Depends(get_current_admin)):
    """Get all users (admin only)."""
    try:
        users = storage.get_all_users()
        teams = storage.get_all_teams()
        team_map = {t["team_id"]: t["team_name"] for t in teams}
        
        for user in users:
            user["team_name"] = team_map.get(user.get("team_id")) if user.get("team_id") else None
        
        return {"users": users}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving users: {str(e)}")


@app.get("/admin/teams")
async def admin_get_teams(current_user: Dict = Depends(get_current_admin)):
    """Get all teams (admin only)."""
    try:
        teams = storage.get_all_teams()
        return {"teams": teams}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving teams: {str(e)}")


@app.get("/admin/stats")
async def admin_get_stats(current_user: Dict = Depends(get_current_admin)):
    """Get platform statistics (admin only)."""
    try:
        users = storage.get_all_users()
        teams = storage.get_all_teams()
        
        total_messages = 0
        try:
            table = storage.db.open_table("conversations")
            df = table.to_pandas()
            if not df.empty:
                total_messages = len(df)
        except:
            pass
        
        active_users = 0
        try:
            cutoff = (datetime.now() - timedelta(days=30)).isoformat()
            for user in users:
                if user.get("last_login") and user["last_login"] >= cutoff:
                    active_users += 1
        except:
            pass
        
        return {
            "total_users": len(users),
            "total_teams": len(teams),
            "total_messages": total_messages,
            "active_users": active_users
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving stats: {str(e)}")


@app.get("/admin/team-summary")
async def get_team_summary(current_user: Dict = Depends(get_current_user)):
    """Get combined team summary for admin roles (CEO, Manager, Team Lead)."""
    try:
        user_role = current_user.get("role", "user")
        if user_role not in ["ceo", "manager", "team_lead", "admin"]:
            raise HTTPException(status_code=403, detail="Access denied. Admin role required.")
        
        # Get user's team
        user = storage.get_user(current_user["user_id"])
        team_id = user.get("team_id") if user else None
        
        # Get all users in the team (or all users if CEO/admin)
        all_users = storage.get_all_users()
        
        if user_role in ["ceo", "admin"]:
            # CEO/Admin sees all teams
            team_users = all_users
        else:
            # Manager/Team Lead sees only their team
            team_users = [u for u in all_users if u.get("team_id") == team_id]
        
        # Aggregate team data (combined summary, no individual details)
        total_team_members = len(team_users)
        total_habits = 0
        total_events = 0
        total_activities = 0
        
        for user in team_users:
            user_id = user.get("user_id")
            if user_id:
                habits = storage.get_habits(user_id)
                events = storage.get_calendar_events(user_id)
                activities = storage.get_activities(user_id, limit=1000)
                total_habits += len(habits)
                total_events += len(events)
                total_activities += len(activities)
        
        # Calculate engagement metrics
        active_members = 0
        for user in team_users:
            user_id = user.get("user_id")
            if user_id:
                habits = storage.get_habits(user_id)
                if len(habits) > 0:
                    active_members += 1
        
        return {
            "team_summary": {
                "total_members": total_team_members,
                "active_members": active_members,
                "total_micro_habits": total_habits,
                "total_calendar_events": total_events,
                "total_activities": total_activities,
                "engagement_rate": (active_members / total_team_members * 100) if total_team_members > 0 else 0
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving team summary: {str(e)}")


# Tracking Endpoints
class ActivityRequest(BaseModel):
    user_id: str
    activity_type: str
    metadata: Optional[Dict] = None
    timestamp: Optional[str] = None


@app.post("/tracking/activity")
async def track_activity(request: ActivityRequest, current_user: Dict = Depends(get_current_user)):
    """Track user activity."""
    try:
        if request.user_id != current_user["user_id"]:
            raise HTTPException(status_code=403, detail="Cannot track activity for another user")
        
        activity_id = str(uuid.uuid4())
        storage.add_activity(request.user_id, activity_id, request.activity_type, request.metadata, request.timestamp)
        return {"message": "Activity tracked successfully", "activity_id": activity_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error tracking activity: {str(e)}")


@app.get("/tracking/activities/{user_id}")
async def get_activities(user_id: str, current_user: Dict = Depends(get_current_user)):
    """Get user activities."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            raise HTTPException(status_code=403, detail="Access denied")
        
        activities = storage.get_activities(user_id, limit=100)
        return {"activities": activities}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving activities: {str(e)}")


@app.get("/tracking/behaviors/{user_id}")
async def get_behaviors(user_id: str, current_user: Dict = Depends(get_current_user)):
    """Get user behavior patterns."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            raise HTTPException(status_code=403, detail="Access denied")
        
        behaviors = storage.get_behaviors(user_id)
        return {"behaviors": behaviors}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving behaviors: {str(e)}")


class HabitRequest(BaseModel):
    name: str
    frequency: str


@app.post("/tracking/habits/{user_id}")
async def create_habit(user_id: str, habit: HabitRequest, current_user: Dict = Depends(get_current_user)):
    """Create a micro habit."""
    try:
        if user_id != current_user["user_id"]:
            raise HTTPException(status_code=403, detail="Cannot create habit for another user")
        
        habit_id = str(uuid.uuid4())
        storage.add_habit(user_id, habit_id, habit.name, habit.frequency)
        return {"message": "Habit created successfully", "habit_id": habit_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating habit: {str(e)}")


@app.get("/tracking/habits/{user_id}")
async def get_habits(user_id: str, current_user: Dict = Depends(get_current_user)):
    """Get user habits."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            raise HTTPException(status_code=403, detail="Access denied")
        
        habits = storage.get_habits(user_id)
        return {"habits": habits}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving habits: {str(e)}")


class MarkHabitRequest(BaseModel):
    date: str


@app.post("/tracking/habits/{user_id}/{habit_id}/mark")
async def mark_habit(user_id: str, habit_id: str, request: MarkHabitRequest, current_user: Dict = Depends(get_current_user)):
    """Mark a habit as complete."""
    try:
        if user_id != current_user["user_id"]:
            raise HTTPException(status_code=403, detail="Cannot mark habit for another user")
        
        storage.mark_habit_complete(user_id, habit_id, request.date)
        return {"message": "Habit marked as complete"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error marking habit: {str(e)}")


# Button Action Endpoint
class ButtonActionRequest(BaseModel):
    user_id: str
    button_action: str
    button_value: Optional[str] = None
    zone: Optional[str] = None
    activity_url: Optional[str] = None


@app.post("/chat/button-action")
async def handle_button_action(request: ButtonActionRequest, authorization: Optional[str] = Header(None)):
    """Handle button actions from chat interface."""
    try:
        # Optional authentication - similar to /chat endpoint
        authenticated_user_id = None
        if authorization:
            try:
                # Handle both "Bearer token" and just "token" formats
                token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
                payload = verify_token(token)
                if payload:
                    authenticated_user_id = payload.get("sub")
            except Exception as e:
                # Token validation failed - continue without authentication
                print(f"Token validation error (non-fatal): {e}")
                authenticated_user_id = None
        
        # Use authenticated user_id if available, otherwise use request user_id
        # This allows the endpoint to work even without valid authentication
        if authenticated_user_id:
            if request.user_id != authenticated_user_id:
                raise HTTPException(status_code=403, detail="Cannot perform action for another user")
            user_id = authenticated_user_id
        else:
            # No valid token - use user_id from request (works for unauthenticated users)
            user_id = request.user_id
        
        chatbot = get_chatbot(user_id)
        
        # Create a synthetic user message to track the button action
        button_message_content = f"Button clicked: {request.button_action}"
        
        # Save button action as a user message with metadata
        chatbot.context_memory.add_message(
            role="user",
            content=button_message_content,
            metadata={
                "button_action": request.button_action,
                "button_value": request.button_value,
                "zone": request.zone,
                "activity_url": request.activity_url
            }
        )
        
        # Handle specific actions - NEW MULTI-STEP FLOW
        if request.button_action == "accept_micro_habit":
            # User accepted micro-habit - store it
            habit_id = str(uuid.uuid4())
            # Determine habit name based on zone
            habit_name = "10 min breathwork"  # default
            if request.zone == "creativity":
                habit_name = "5 min creative journaling"
            elif request.zone == "focus":
                habit_name = "10 min meditation"
            elif request.zone == "synergy":
                habit_name = "5 min team reflection"
            
            storage.add_habit(request.user_id, habit_id, habit_name, "daily")
            
            # Process message to get weekly session question
            result = chatbot.process_message(button_message_content)
            return ChatResponse(**result)
        
        elif request.button_action == "accept_weekly_session":
            # User accepted weekly session - add to calendar
            from datetime import datetime, timedelta
            event_id = str(uuid.uuid4())
            next_week = datetime.now() + timedelta(days=7)
            start_time = next_week.replace(hour=10, minute=0, second=0, microsecond=0).isoformat()
            end_time = next_week.replace(hour=11, minute=0, second=0, microsecond=0).isoformat()
            
            storage.add_calendar_event(
                user_id=request.user_id,
                event_id=event_id,
                title="Weekly Live Expert Session",
                description="Weekly live expert session for your wellness program",
                start_time=start_time,
                end_time=end_time,
                frequency="weekly"
            )
            
            # Process message to get gym activity question
            result = chatbot.process_message(button_message_content)
            return ChatResponse(**result)
        
        elif request.button_action == "accept_gym_activity":
            # User accepted gym activity - share random activity link
            from src.storage.excel_reader import ExcelReader
            from src.config.config import Config
            excel_reader = ExcelReader(Config.EXCEL_FILE_PATH)
            intents = excel_reader.get_intents_and_responses()
            
            # Get random activity URL for zone
            import random
            zone_activities = [intent.get('activity_url') for intent in intents 
                             if intent.get('zone') == request.zone and intent.get('activity_url')]
            
            activity_url = random.choice(zone_activities) if zone_activities else (
                f"{Config.MIND_GYM_BASE_URL}/activity/deck-of-cards-challenge/"
            )
            
            result = {
                "response": f"Wonderful! Here's a personalized activity for you. I've added everything to your plan: micro-habits, weekly sessions, and this activity.",
                "intent_id": "GYM_ACTIVITY_SHARED",
                "zone": request.zone or "resilience",
                "mood": "positive",
                "safety_concern": False,
                "safety_resources": None,
                "link_type": "activity",
                "link_url": activity_url,
                "zone_activation": None,
                "variation_number": 1,
                "keywords": [],
                "conversation_stage": "gym_activity_shared",
                "action_buttons": None,
                "intervention_text": None,
                "activity_url": activity_url
            }
            return ChatResponse(**result)
        
        elif request.button_action == "reject_micro_habit" or request.button_action == "reject_weekly_session" or request.button_action == "reject_gym_activity":
            # User rejected any step - ask what additional support they need
            result = {
                "response": "I understand. What additional support would be most helpful for you right now?",
                "intent_id": "ADDITIONAL_SUPPORT",
                "zone": request.zone,
                "mood": "neutral",
                "safety_concern": False,
                "safety_resources": None,
                "link_type": None,
                "link_url": None,
                "zone_activation": None,
                "variation_number": 1,
                "keywords": [],
                "conversation_stage": "additional_support_needed",
                "action_buttons": None,
                "intervention_text": None,
                "activity_url": None
            }
            return ChatResponse(**result)
        
        elif request.button_action == "accept_intervention":
            # Legacy support - redirect to micro-habit flow
            return await handle_button_action(
                ButtonActionRequest(
                    user_id=request.user_id,
                    button_action="accept_micro_habit",
                    button_value=request.button_value,
                    zone=request.zone,
                    activity_url=request.activity_url
                ),
                current_user
            )
        
        elif request.button_action == "redirect_to_activity":
            # User wants to go to activity - return success message with activity URL
            activity_url = request.activity_url or request.button_value
            
            # Try to get from conversation context or last bot message
            if not activity_url:
                chat_history = chatbot.context_memory.get_recent_history()
                for msg in reversed(chat_history):
                    # Check metadata for activity_url or activityUrl
                    metadata = msg.get('metadata', {})
                    if metadata.get('activity_url'):
                        activity_url = metadata['activity_url']
                        break
                    elif metadata.get('activityUrl'):
                        activity_url = metadata['activityUrl']
                        break
            
            # If still no URL, try to get from intent data
            if not activity_url:
                try:
                    from src.storage.excel_reader import ExcelReader
                    from src.config.config import Config
                    excel_reader = ExcelReader(Config.EXCEL_FILE_PATH)
                    intents = excel_reader.get_intents_and_responses()
                    # Try to find activity URL in intents for the zone
                    if request.zone:
                        for intent in intents:
                            if intent.get('zone') == request.zone and intent.get('activity_url'):
                                activity_url = intent['activity_url']
                                break
                except:
                    pass
            
            # If still no URL, use default activity URL pattern
            if not activity_url:
                from src.config.config import Config
                activity_url = f"{Config.MIND_GYM_BASE_URL}/activity/deck-of-cards-challenge/"
            
            result = {
                "response": "Great! Here's your activity link. I've added the micro habits and calendar events for you.",
                "intent_id": "ACTIVITY_REDIRECT",
                "zone": request.zone or "resilience",
                "mood": "positive",
                "safety_concern": False,
                "safety_resources": None,
                "link_type": "activity",
                "link_url": activity_url,
                "zone_activation": None,
                "variation_number": 1,
                "keywords": [],
                "conversation_stage": "activity_redirect",
                "action_buttons": None,
                "intervention_text": None,
                "activity_url": activity_url
            }
            return ChatResponse(**result)
        
        elif request.button_action == "reject_intervention" or request.button_action == "skip_activity":
            # User rejected or skipped - continue conversation with friendly message
            result = {
                "response": "No problem! Feel free to come back whenever you're ready. I'm here to help whenever you need support.",
                "intent_id": "SKIP_ACTIVITY",
                "zone": request.zone,
                "mood": "neutral",
                "safety_concern": False,
                "safety_resources": None,
                "link_type": None,
                "link_url": None,
                "zone_activation": None,
                "variation_number": 1,
                "keywords": [],
                "conversation_stage": "intervention_rejected",
                "action_buttons": None,
                "intervention_text": None,
                "activity_url": None
            }
            return ChatResponse(**result)
        
        elif request.button_action == "confirm_dig_deeper":
            # User confirmed to proceed with dig deeper - return confirmation message
            # The next user message will trigger diagnostic response
            result = {
                "response": "Perfect! I'm ready to understand your situation better. Please tell me more about what's happening.",
                "intent_id": "DIG_DEEPER_CONFIRMED",
                "zone": request.zone,
                "mood": "neutral",
                "safety_concern": False,
                "safety_resources": None,
                "link_type": None,
                "link_url": None,
                "zone_activation": None,
                "variation_number": 1,
                "keywords": [],
                "conversation_stage": "dig_deeper_confirmation",
                "action_buttons": None,
                "intervention_text": None,
                "activity_url": None
            }
            return ChatResponse(**result)
        
        else:
            # Default: process as normal message
            result = chatbot.process_message(button_message_content)
            return ChatResponse(**result)
            
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"Error handling button action: {str(e)}")
        print(f"Traceback: {error_details}")
        raise HTTPException(status_code=500, detail=f"Error handling button action: {str(e)}")


# Calendar Endpoints
@app.get("/calendar/events/{user_id}")
async def get_calendar_events(user_id: str, current_user: Dict = Depends(get_current_user)):
    """Get upcoming calendar events for a user."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            raise HTTPException(status_code=403, detail="Access denied")
        
        events = storage.get_calendar_events(user_id)
        # Filter for upcoming events only
        now = datetime.now()
        upcoming_events = []
        for event in events:
            try:
                start_time = datetime.fromisoformat(event.get("start_time", "").replace("Z", "+00:00"))
                # Handle timezone-aware datetime
                if start_time.tzinfo:
                    start_time = start_time.replace(tzinfo=None)
                if start_time >= now:
                    upcoming_events.append(event)
            except (ValueError, AttributeError):
                # If parsing fails, include the event anyway
                upcoming_events.append(event)
        
        # Sort by start_time
        upcoming_events.sort(key=lambda x: x.get("start_time", ""))
        return {"events": upcoming_events}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving calendar events: {str(e)}")


class CalendarEventRequest(BaseModel):
    title: str
    description: str
    start_time: str  # ISO format
    end_time: str  # ISO format
    frequency: str = "once"


@app.post("/calendar/events/{user_id}")
async def create_calendar_event(user_id: str, event: CalendarEventRequest, current_user: Dict = Depends(get_current_user)):
    """Create a calendar event."""
    try:
        if user_id != current_user["user_id"]:
            raise HTTPException(status_code=403, detail="Cannot create event for another user")
        
        event_id = str(uuid.uuid4())
        storage.add_calendar_event(
            user_id=user_id,
            event_id=event_id,
            title=event.title,
            description=event.description,
            start_time=event.start_time,
            end_time=event.end_time,
            frequency=event.frequency
        )
        return {"message": "Calendar event created successfully", "event_id": event_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating calendar event: {str(e)}")


class GoogleCalendarSyncRequest(BaseModel):
    event_id: str
    google_calendar_id: str


# Insights Endpoint
@app.get("/insights/{user_id}")
async def get_user_insights(user_id: str, current_user: Dict = Depends(get_current_user)):
    """Get LLM-generated insights about user's progress."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            raise HTTPException(status_code=403, detail="Access denied")
        
        # Get user's habits and calendar events
        habits = storage.get_habits(user_id)
        events = storage.get_calendar_events(user_id)
        
        # Calculate statistics
        total_habits = len(habits)
        completed_habits = sum(1 for h in habits if h.get('total_completions', 0) > 0)
        total_events = len(events)
        
        # Calculate progress percentage
        habit_progress = (completed_habits / total_habits * 100) if total_habits > 0 else 0
        event_progress = (total_events / 4 * 100) if total_events > 0 else 0  # Assuming 4 events is full
        progress_percentage = (habit_progress + event_progress) / 2
        
        # Generate insight using LLM
        from openai import OpenAI
        from src.config.config import Config
        
        client = OpenAI(api_key=Config.OPENAI_API_KEY)
        
        prompt = f"""Based on the following user data, provide a brief two-line insight about their progress:
        
        Total Habits: {total_habits}
        Habits with Completions: {completed_habits}
        Calendar Events: {total_events}
        Progress: {progress_percentage:.0f}%
        
        Provide a brief, encouraging two-line insight about whether they are consistently following their micro-habits and attending calendar sessions."""
        
        response = client.chat.completions.create(
            model=Config.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": "You are a wellness coach providing brief, encouraging insights."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=100,
            temperature=0.7
        )
        
        insight = response.choices[0].message.content.strip()
        
        return {
            "insight": insight,
            "progress_percentage": int(progress_percentage),
            "habits_completed": completed_habits,
            "sessions_attended": total_events,
            "total_habits": total_habits
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating insights: {str(e)}")


@app.post("/calendar/sync/{user_id}")
async def sync_google_calendar(user_id: str, sync_request: GoogleCalendarSyncRequest, current_user: Dict = Depends(get_current_user)):
    """Sync calendar event with Google Calendar."""
    try:
        if user_id != current_user["user_id"]:
            raise HTTPException(status_code=403, detail="Cannot sync calendar for another user")
        
        storage.update_calendar_event_google_id(user_id, sync_request.event_id, sync_request.google_calendar_id)
        return {"message": "Calendar event synced with Google Calendar"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error syncing calendar: {str(e)}")


# Google Calendar OAuth Endpoints
@app.get("/auth/google")
async def google_auth_start(current_user: Dict = Depends(get_current_user)):
    """Start Google OAuth flow."""
    try:
        if not Config.GOOGLE_CALENDAR_ENABLED:
            raise HTTPException(
                status_code=400, 
                detail="Google Calendar is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env file"
            )
        
        from src.utils.google_calendar import GoogleCalendarService
        calendar_service = GoogleCalendarService()
        
        state = f"{current_user['user_id']}_{uuid.uuid4().hex[:8]}"
        authorization_url = calendar_service.get_authorization_url(state=state)
        
        return {"authorization_url": authorization_url, "state": state}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error starting OAuth flow: {str(e)}")


@app.get("/auth/google/callback")
async def google_auth_callback(code: str, state: str):
    """Handle Google OAuth callback."""
    try:
        from src.utils.google_calendar import GoogleCalendarService
        calendar_service = GoogleCalendarService()
        
        # Extract user_id from state
        user_id = state.split('_')[0] if '_' in state else None
        if not user_id:
            raise HTTPException(status_code=400, detail="Invalid state parameter")
        
        # Exchange code for tokens
        credentials = calendar_service.exchange_code_for_token(code)
        
        # Save credentials
        storage.save_google_credentials(user_id, credentials)
        
        # Redirect to frontend with success message
        frontend_url = Config.FRONTEND_URL
        return RedirectResponse(url=f"{frontend_url}?google_auth=success")
    except HTTPException:
        raise
    except Exception as e:
        frontend_url = Config.FRONTEND_URL
        return RedirectResponse(url=f"{frontend_url}?google_auth=error&message={str(e)}")


@app.get("/calendar/google/status/{user_id}")
async def get_google_calendar_status(user_id: str, current_user: Dict = Depends(get_current_user)):
    """Check if user has connected Google Calendar."""
    try:
        if user_id != current_user["user_id"]:
            raise HTTPException(status_code=403, detail="Access denied")
        
        credentials = storage.get_google_credentials(user_id)
        return {"connected": credentials is not None}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error checking status: {str(e)}")


class SyncEventRequest(BaseModel):
    event_id: str


@app.post("/calendar/google/sync-event/{user_id}")
async def sync_event_to_google_calendar(user_id: str, request: SyncEventRequest, current_user: Dict = Depends(get_current_user)):
    """Sync a specific calendar event to Google Calendar."""
    try:
        if user_id != current_user["user_id"]:
            raise HTTPException(status_code=403, detail="Access denied")
        
        # Get user's Google credentials
        credentials = storage.get_google_credentials(user_id)
        if not credentials:
            raise HTTPException(status_code=400, detail="Google Calendar not connected")
        
        # Get event from database
        events = storage.get_calendar_events(user_id)
        event = next((e for e in events if e["event_id"] == request.event_id), None)
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
        
        # Create recurrence rule if needed
        recurrence = None
        if event.get("frequency") == "weekly":
            recurrence = "RRULE:FREQ=WEEKLY;BYDAY=MO"  # Every Monday, adjust as needed
        
        # Create event in Google Calendar
        from src.utils.google_calendar import GoogleCalendarService
        calendar_service = GoogleCalendarService()
        
        google_event = calendar_service.create_calendar_event(
            credentials_dict=credentials,
            title=event["title"],
            description=event["description"],
            start_time=event["start_time"],
            end_time=event["end_time"],
            recurrence=recurrence
        )
        
        # Update event with Google Calendar ID
        storage.update_calendar_event_google_id(user_id, request.event_id, google_event["id"])
        
        return {
            "message": "Event synced to Google Calendar",
            "google_calendar_id": google_event["id"],
            "html_link": google_event.get("htmlLink")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error syncing event: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=7005)
