"""Flask application for the chatbot API."""
import sys
import os

# Add project root to Python path
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

from flask import Flask, request, jsonify, send_from_directory, send_file, abort
from flask_cors import CORS
from functools import wraps
from typing import Optional, List, Dict
from src.core.chatbot import Chatbot
from src.core.time_awareness import TimeAwareness
from src.core.auth import hash_password, verify_password, create_access_token, verify_token, generate_user_id
from src.storage.json_storage import JSONStorage
from src.config.config import Config
import json
import uuid
from datetime import datetime, timedelta

app = Flask(__name__, static_folder=None)
# Enhanced CORS configuration - allows all origins and methods
CORS(app, 
     resources={r"/*": {
         "origins": "*",
         "allow_headers": ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
         "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
         "expose_headers": ["Content-Type", "Authorization"],
         "supports_credentials": False
     }},
     supports_credentials=False)

# Store chatbot instances per user
chatbots: Dict[str, Chatbot] = {}
time_awareness_systems: Dict[str, TimeAwareness] = {}
storage = JSONStorage(Config.JSON_STORAGE_PATH)


def get_chatbot(user_id: str, force_refresh: bool = False) -> Chatbot:
    """Get or create chatbot instance for user."""
    if force_refresh or user_id not in chatbots:
        chatbots[user_id] = Chatbot(user_id=user_id)
        time_awareness_systems[user_id] = TimeAwareness(user_id=user_id)
    return chatbots[user_id]


def get_time_awareness(user_id: str) -> TimeAwareness:
    """Get or create time awareness instance for user."""
    if user_id not in time_awareness_systems:
        time_awareness_systems[user_id] = TimeAwareness(user_id=user_id)
    return time_awareness_systems[user_id]


def get_all_user_data(user_id: str, chatbot: Chatbot) -> Dict:
    """Get all user data for frontend synchronization."""
    try:
        # Get conversation history
        conversation_history = chatbot.context_memory.get_recent_history(limit=50)
        
        # Get activities
        activities = storage.get_activities(user_id, limit=100)
        
        # Get habits
        habits = storage.get_habits(user_id)
        
        # Get calendar events
        calendar_events = storage.get_calendar_events(user_id)
        
        # Get user profile
        user_profile = chatbot.context_memory.get_user_profile()
        if not user_profile:
            user_profile = {}
        
        # Get zone preferences
        zone_preferences = chatbot.get_zone_preferences()
        
        # Get insights (generate if needed)
        insights = None
        try:
            # Try to get existing insights or generate new ones
            habits_list = storage.get_habits(user_id)
            activities_list = storage.get_activities(user_id, limit=100)
            events_list = storage.get_calendar_events(user_id)
            
            # Calculate basic insights
            completed_habits = sum(1 for h in habits_list if h.get('total_completions', 0) > 0)
            total_habits = len(habits_list)
            sessions_attended = len([e for e in events_list if e.get('frequency') == 'weekly'])
            total_activities = len(activities_list)
            
            # Calculate progress percentage
            progress_percentage = 0
            if total_habits > 0:
                progress_percentage = min(100, int((completed_habits / total_habits) * 100))
            
            # Generate insight text using OpenAI if available
            insight_text = f"You have {total_habits} micro-habit{'s' if total_habits != 1 else ''} and {total_activities} activit{'ies' if total_activities != 1 else 'y'} tracked. Keep up the great work!"
            
            if Config.OPENAI_API_KEY:
                try:
                    from openai import OpenAI
                    openai_client = OpenAI(api_key=Config.OPENAI_API_KEY)
                    prompt = f"""Generate a brief, encouraging insight (2-3 sentences) for a user with:
- {total_habits} micro-habit{'s' if total_habits != 1 else ''}
- {completed_habits} completed habit{'s' if completed_habits != 1 else ''}
- {sessions_attended} weekly session{'s' if sessions_attended != 1 else ''} attended
- {total_activities} activit{'ies' if total_activities != 1 else 'y'} tracked
- Progress: {progress_percentage}%

Generate a personalized, encouraging insight."""
                    response = openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=150
                    )
                    insight_text = response.choices[0].message.content.strip()
                except:
                    pass
            
            insights = {
                "insight": insight_text,
                "progress_percentage": progress_percentage,
                "habits_completed": completed_habits,
                "sessions_attended": sessions_attended
            }
        except Exception as e:
            print(f"Warning: Error generating insights: {e}")
            insights = {
                "insight": "Keep tracking your progress to see insights here!",
                "progress_percentage": 0,
                "habits_completed": 0,
                "sessions_attended": 0
            }
        
        # Get Google Calendar status (optional, don't fail if not available)
        google_calendar_connected = False
        try:
            google_creds = storage.get_google_credentials(user_id)
            google_calendar_connected = google_creds is not None
        except:
            pass
        
        return {
            "conversation_history": conversation_history,
            "activities": activities,
            "habits": habits,
            "calendar_events": calendar_events,
            "user_profile": user_profile,
            "zone_preferences": zone_preferences,
            "insights": insights,
            "google_calendar_connected": google_calendar_connected
        }
    except Exception as e:
        print(f"Warning: Error getting user data: {e}")
        return {
            "conversation_history": [],
            "activities": [],
            "habits": [],
            "calendar_events": [],
            "user_profile": {},
            "zone_preferences": {},
            "insights": {
                "insight": "Keep tracking your progress to see insights here!",
                "progress_percentage": 0,
                "habits_completed": 0,
                "sessions_attended": 0
            },
            "google_calendar_connected": False
        }


def get_current_user():
    """Get current authenticated user from token."""
    auth_header = request.headers.get('Authorization', '')
    if not auth_header or not auth_header.startswith('Bearer '):
        abort(401, description="Missing or invalid authorization header")
    
    token = auth_header.split(' ')[1]
    payload = verify_token(token)
    if payload is None:
        abort(401, description="Invalid or expired token")
    
    user_id = payload.get("sub")
    user = storage.get_user(user_id)
    if user is None:
        abort(401, description="User not found")
    
    return user


def get_current_admin():
    """Verify current user is admin."""
    user = get_current_user()
    if user.get("role") != "admin":
        abort(403, description="Admin access required")
    return user


def require_auth(f):
    """Decorator to require authentication."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        user = get_current_user()
        kwargs['current_user'] = user
        return f(*args, **kwargs)
    return decorated_function


def require_admin(f):
    """Decorator to require admin access."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        user = get_current_admin()
        kwargs['current_user'] = user
        return f(*args, **kwargs)
    return decorated_function


# Serve GUI static files (React build or development)
gui_build_path = os.path.join(Config.PROJECT_ROOT, "gui", "build")
gui_public_path = os.path.join(Config.PROJECT_ROOT, "gui", "public")


@app.route("/", methods=["GET"])
def root():
    """Root endpoint."""
    if os.path.exists(gui_build_path):
        return send_file(os.path.join(gui_build_path, "index.html"))
    elif os.path.exists(gui_public_path):
        return send_file(os.path.join(gui_public_path, "index.html"))
    else:
        return jsonify({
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
        })


@app.route("/<path:full_path>", methods=["GET"])
def serve_react_app(full_path: str):
    """Serve React app for all routes (SPA routing)."""
    # Don't serve API routes
    if full_path.startswith(("api/", "chat", "history", "profile", "zones", "docs", "openapi.json", "auth", "admin", "tracking", "calendar", "insights")):
        abort(404)
    
    if os.path.exists(gui_build_path):
        file_path = os.path.join(gui_build_path, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return send_file(file_path)
        return send_file(os.path.join(gui_build_path, "index.html"))
    elif os.path.exists(gui_public_path):
        file_path = os.path.join(gui_public_path, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return send_file(file_path)
        return send_file(os.path.join(gui_public_path, "index.html"))
    abort(404)


@app.route("/static/<path:filename>", methods=["GET"])
def serve_static(filename: str):
    """Serve static files."""
    if os.path.exists(gui_build_path):
        return send_from_directory(os.path.join(gui_build_path, "static"), filename)
    abort(404)


@app.route("/chat", methods=["POST"])
def chat():
    """
    Process a chat message and return response.
    
    This endpoint is used by the website chatbot.
    It takes the user's query (message) and user_id as request parameters.
    
    Request Body (JSON):
    {
        "message": "User's query/message",
        "user_id": "user123"  // Optional if Bearer token provided
    }
    
    Headers (Optional):
    Authorization: Bearer <token>  // If provided, user_id is extracted from token
    
    Features:
    - Intent detection
    - Zone mapping
    - Response selection (6 variations)
    - Mood analysis
    - Safety monitoring
    - Context memory
    - Uses OpenAI to generate query-specific responses
    """
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        message = data.get("message")
        user_id = data.get("user_id", "default")
        
        if not message:
            abort(400, description="Message is required")
        
        # Optional authentication - if token provided, verify it and use authenticated user_id
        auth_header = request.headers.get('Authorization', '')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            payload = verify_token(token)
            if payload:
                authenticated_user_id = payload.get("sub")
                if authenticated_user_id:
                    user_id = authenticated_user_id
                    print(f"DEBUG: Using authenticated user_id: {user_id}")
        
        # Ensure user_id is set (use from request if no auth)
        if not user_id or user_id == "default":
            # Try to get from request if not authenticated
            user_id = data.get("user_id", "default")
            print(f"DEBUG: Using user_id from request: {user_id}")
        
        print(f"DEBUG: Processing message for user_id: {user_id}, message: {message[:50]}...")
        
        # Force refresh chatbot instance to ensure latest code
        chatbot = get_chatbot(user_id, force_refresh=True)
        time_awareness = get_time_awareness(user_id)
        
        # Process message
        try:
            result = chatbot.process_message(message)
        except Exception as e:
            import traceback
            error_trace = traceback.format_exc()
            print(f"Error in chatbot.process_message: {str(e)}")
            print(f"Traceback: {error_trace}")
            abort(500, description=f"Error processing message: {str(e)}")
        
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
        
        # Get all user data for frontend synchronization
        user_data = get_all_user_data(user_id, chatbot)
        result.update(user_data)
        
        return jsonify(result)
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"Error in /chat endpoint: {str(e)}")
        print(f"Traceback: {error_trace}")
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error processing message: {str(e)}")


@app.route("/api/chat/conversation", methods=["POST"])
def chat_with_context():
    """
    Comprehensive chatbot conversation endpoint with context and session information.
    
    This endpoint returns:
    - Chatbot's response to the user's message
    - Full conversation history (context from same session)
    - User's current login/session information
    - User profile data
    """
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        message = data.get("message")
        user_id = data.get("user_id", "default")
        
        if not message:
            abort(400, description="Message is required")
        
        authenticated_user_id = None
        user_data = None
        token_payload = None
        
        # Handle authentication
        auth_header = request.headers.get('Authorization', '')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            token_payload = verify_token(token)
            if token_payload:
                authenticated_user_id = token_payload.get("sub")
                if authenticated_user_id:
                    user_id = authenticated_user_id
                    user_data = storage.get_user(authenticated_user_id)
        
        # If no authenticated user, try to get user by user_id
        if not user_data and user_id:
            user_data = storage.get_user(user_id)
        
        # Get chatbot instance
        chatbot = get_chatbot(user_id, force_refresh=True)
        time_awareness = get_time_awareness(user_id)
        
        # Get conversation history (context) BEFORE processing new message
        conversation_history = chatbot.context_memory.get_recent_history()
        
        # Process the new message
        try:
            result = chatbot.process_message(message)
        except Exception as e:
            import traceback
            error_trace = traceback.format_exc()
            print(f"Error in chatbot.process_message: {str(e)}")
            print(f"Traceback: {error_trace}")
            abort(500, description=f"Error processing message: {str(e)}")
        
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
            "user_id": user_id,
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
        return jsonify({
            "chatbot_response": result,
            "conversation_history": updated_history,
            "session_info": session_info,
            "user_profile": user_profile
        })
        
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"Error in /api/chat/conversation endpoint: {str(e)}")
        print(f"Traceback: {error_trace}")
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error processing conversation: {str(e)}")


@app.route("/chat/test", methods=["POST"])
def chat_test():
    """
    Simple test endpoint for Postman/testing.
    Accepts JSON body or form-data.
    """
    try:
        # Try JSON first
        if request.is_json:
            data = request.get_json()
            message = data.get("message") if data else None
            user_id = data.get("user_id", "default") if data else "default"
        else:
            # Try form data
            message = request.form.get("message")
            user_id = request.form.get("user_id", "default")
        
        # Try query parameters as fallback
        if not message:
            message = request.args.get("message")
        if not user_id or user_id == "default":
            user_id = request.args.get("user_id", "default")
        
        if not message:
            abort(400, description="Message is required")
        
        chatbot = get_chatbot(user_id, force_refresh=True)
        result = chatbot.process_message(message)
        
        return jsonify(result)
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error: {str(e)}")


# History Endpoints
@app.route("/history/<user_id>", methods=["GET"])
def get_history(user_id: str):
    """Get conversation history for a user."""
    try:
        limit = request.args.get("limit", type=int)
        chatbot = get_chatbot(user_id)
        messages = chatbot.get_conversation_history(limit)
        profile = chatbot.get_user_profile()
        try:
            zone_prefs = chatbot.get_zone_preferences()
        except Exception as e:
            print(f"Error getting zone preferences: {e}")
            zone_prefs = {'resilience': 0, 'creativity': 0, 'focus': 0, 'synergy': 0}
        
        return jsonify({
            "messages": messages,
            "user_profile": profile,
            "zone_preferences": zone_prefs
        })
    except Exception as e:
        abort(500, description=f"Error retrieving history: {str(e)}")


@app.route("/history/<user_id>", methods=["DELETE"])
def clear_history(user_id: str):
    """Clear conversation history for a user."""
    try:
        chatbot = get_chatbot(user_id)
        chatbot.clear_history()
        return jsonify({"message": "History cleared successfully"})
    except Exception as e:
        abort(500, description=f"Error clearing history: {str(e)}")


@app.route("/profile/<user_id>", methods=["GET"])
def get_profile(user_id: str):
    """Get user profile information."""
    try:
        chatbot = get_chatbot(user_id)
        profile = chatbot.get_user_profile()
        try:
            zone_prefs = chatbot.get_zone_preferences()
        except Exception as e:
            print(f"Error getting zone preferences: {e}")
            zone_prefs = {'resilience': 0, 'creativity': 0, 'focus': 0, 'synergy': 0}
        
        return jsonify({
            "user_id": user_id,
            "profile": profile,
            "zone_preferences": zone_prefs
        })
    except Exception as e:
        abort(500, description=f"Error retrieving profile: {str(e)}")


# Nudges Endpoints
@app.route("/nudges/<user_id>", methods=["POST"])
def create_nudge(user_id: str):
    """Create a proactive nudge for a user."""
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        time_awareness = get_time_awareness(user_id)
        scheduled_time = datetime.fromisoformat(data.get("scheduled_time"))
        nudge = time_awareness.create_nudge(
            message=data.get("message"),
            scheduled_time=scheduled_time,
            nudge_type=data.get("nudge_type", "reminder"),
            zone=data.get("zone"),
            link_url=data.get("link_url")
        )
        
        return jsonify({"message": "Nudge created successfully", "nudge": nudge})
    except Exception as e:
        abort(500, description=f"Error creating nudge: {str(e)}")


@app.route("/nudges/<user_id>/pending", methods=["GET"])
def get_pending_nudges(user_id: str):
    """Get pending nudges for a user."""
    try:
        time_awareness = get_time_awareness(user_id)
        nudges = time_awareness.check_pending_nudges()
        return jsonify({"pending_nudges": nudges, "count": len(nudges)})
    except Exception as e:
        abort(500, description=f"Error retrieving nudges: {str(e)}")


@app.route("/nudges/<user_id>/smart", methods=["POST"])
def create_smart_nudge(user_id: str):
    """Create a smart nudge based on zone and time context."""
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        zone = data.get("zone")
        if not zone:
            abort(400, description="Zone is required")
        
        time_awareness = get_time_awareness(user_id)
        chatbot = get_chatbot(user_id)
        zone_prefs = chatbot.get_zone_preferences()
        
        nudge = time_awareness.create_smart_nudge(zone, context={"zone_preferences": zone_prefs})
        
        if nudge:
            return jsonify({"message": "Smart nudge created successfully", "nudge": nudge})
        else:
            abort(400, description="Invalid zone")
    except Exception as e:
        abort(500, description=f"Error creating smart nudge: {str(e)}")


@app.route("/time-context/<user_id>", methods=["GET"])
def get_time_context(user_id: str):
    """Get current time context for a user."""
    try:
        time_awareness = get_time_awareness(user_id)
        context = time_awareness.get_time_context()
        suggestion = time_awareness.get_time_based_suggestion()
        
        return jsonify({
            "time_context": context,
            "suggestion": suggestion
        })
    except Exception as e:
        abort(500, description=f"Error retrieving time context: {str(e)}")


@app.route("/zones", methods=["GET"])
def get_zones():
    """Get information about all zones."""
    return jsonify({
        "zones": Config.ZONES,
        "descriptions": {
            zone: {
                "name": data["name"],
                "scenario": data["scenario"],
                "keywords": data["keywords"]
            }
            for zone, data in Config.ZONES.items()
        }
    })


# Authentication Endpoints
@app.route("/auth/signup", methods=["POST"])
def signup():
    """User signup."""
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        email = data.get("email")
        password = data.get("password")
        name = data.get("name")
        team_code = data.get("team_code")
        role = data.get("role", "user")
        
        if not email or not password or not name:
            abort(400, description="Email, password, and name are required")
        
        existing_user = storage.get_user_by_email(email)
        if existing_user:
            abort(400, description="User with this email already exists")
        
        user_id = generate_user_id()
        password_hash = hash_password(password)
        
        team_id = None
        if team_code:
            team = storage.get_team_by_code(team_code)
            if team:
                team_id = team["team_id"]
        
        # Validate role
        valid_roles = ["user", "team_lead", "manager", "ceo", "admin"]
        user_role = role if role in valid_roles else "user"
        
        storage.create_user(user_id, email, password_hash, name, user_role, team_id)
        token = create_access_token(data={"sub": user_id, "email": email, "role": user_role})
        
        return jsonify({
            "token": token,
            "user_id": user_id,
            "email": email,
            "name": name,
            "role": user_role
        })
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error during signup: {str(e)}")


@app.route("/auth/signin", methods=["POST"])
def signin():
    """User signin."""
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        email = data.get("email")
        password = data.get("password")
        
        if not email or not password:
            abort(400, description="Email and password are required")
        
        user = storage.get_user_by_email(email)
        if not user:
            abort(401, description="Invalid email or password")
        
        if not verify_password(password, user["password_hash"]):
            abort(401, description="Invalid email or password")
        
        storage.update_user_login(user["user_id"])
        token = create_access_token(data={"sub": user["user_id"], "email": user["email"], "role": user["role"]})
        
        return jsonify({
            "token": token,
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"]
        })
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error during signin: {str(e)}")


# Admin Endpoints
@app.route("/admin/users", methods=["GET"])
@require_admin
def admin_get_users(current_user=None):
    """Get all users (admin only)."""
    try:
        users = storage.get_all_users()
        teams = storage.get_all_teams()
        team_map = {t["team_id"]: t["team_name"] for t in teams}
        
        for user in users:
            user["team_name"] = team_map.get(user.get("team_id")) if user.get("team_id") else None
        
        return jsonify({"users": users})
    except Exception as e:
        abort(500, description=f"Error retrieving users: {str(e)}")


@app.route("/admin/teams", methods=["GET"])
@require_admin
def admin_get_teams(current_user=None):
    """Get all teams (admin only)."""
    try:
        teams = storage.get_all_teams()
        return jsonify({"teams": teams})
    except Exception as e:
        abort(500, description=f"Error retrieving teams: {str(e)}")


@app.route("/admin/stats", methods=["GET"])
@require_admin
def admin_get_stats(current_user=None):
    """Get platform statistics (admin only)."""
    try:
        users = storage.get_all_users()
        teams = storage.get_all_teams()
        
        total_messages = 0
        try:
            # Count messages from all users
            for user in users:
                user_id = user.get("user_id")
                if user_id:
                    messages = storage.get_messages(user_id, limit=None)
                    total_messages += len(messages) if messages else 0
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
        
        return jsonify({
            "total_users": len(users),
            "total_teams": len(teams),
            "total_messages": total_messages,
            "active_users": active_users
        })
    except Exception as e:
        abort(500, description=f"Error retrieving stats: {str(e)}")


@app.route("/admin/team-summary", methods=["GET"])
@require_auth
def get_team_summary(current_user=None):
    """Get combined team summary for admin roles (CEO, Manager, Team Lead)."""
    try:
        user_role = current_user.get("role", "user")
        if user_role not in ["ceo", "manager", "team_lead", "admin"]:
            abort(403, description="Access denied. Admin role required.")
        
        # Get user's team
        user = storage.get_user(current_user["user_id"])
        team_id = user.get("team_id") if user else None
        
        # Get all users in the team (or all users if CEO/admin)
        all_users = storage.get_all_users()
        
        if user_role in ["ceo", "admin"]:
            team_users = all_users
        else:
            team_users = [u for u in all_users if u.get("team_id") == team_id]
        
        # Aggregate team data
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
        
        return jsonify({
            "team_summary": {
                "total_members": total_team_members,
                "active_members": active_members,
                "total_micro_habits": total_habits,
                "total_calendar_events": total_events,
                "total_activities": total_activities,
                "engagement_rate": (active_members / total_team_members * 100) if total_team_members > 0 else 0
            }
        })
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error retrieving team summary: {str(e)}")


# Tracking Endpoints
@app.route("/tracking/activity", methods=["POST"])
@require_auth
def track_activity(current_user=None):
    """Track user activity."""
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        user_id = data.get("user_id")
        if user_id != current_user["user_id"]:
            abort(403, description="Cannot track activity for another user")
        
        activity_type = data.get("activity_type")
        metadata = data.get("metadata")
        timestamp = data.get("timestamp")
        
        if not activity_type:
            abort(400, description="activity_type is required")
        
        activity_id = str(uuid.uuid4())
        storage.add_activity(user_id, activity_id, activity_type, metadata, timestamp)
        return jsonify({"message": "Activity tracked successfully", "activity_id": activity_id})
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error tracking activity: {str(e)}")


@app.route("/tracking/activities/<user_id>", methods=["GET"])
@require_auth
def get_activities(user_id: str, current_user=None):
    """Get user activities."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            abort(403, description="Access denied")
        
        activities = storage.get_activities(user_id, limit=100)
        return jsonify({"activities": activities})
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error retrieving activities: {str(e)}")


@app.route("/tracking/behaviors/<user_id>", methods=["GET"])
@require_auth
def get_behaviors(user_id: str, current_user=None):
    """Get user behavior patterns."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            abort(403, description="Access denied")
        
        behaviors = storage.get_behaviors(user_id)
        return jsonify({"behaviors": behaviors})
    except Exception as e:
        abort(500, description=f"Error retrieving behaviors: {str(e)}")


@app.route("/tracking/habits/<user_id>", methods=["POST"])
@require_auth
def create_habit(user_id: str, current_user=None):
    """Create a micro habit."""
    try:
        if user_id != current_user["user_id"]:
            abort(403, description="Cannot create habit for another user")
        
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        name = data.get("name")
        frequency = data.get("frequency")
        
        if not name or not frequency:
            abort(400, description="name and frequency are required")
        
        habit_id = str(uuid.uuid4())
        storage.add_habit(user_id, habit_id, name, frequency)
        return jsonify({"message": "Habit created successfully", "habit_id": habit_id})
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error creating habit: {str(e)}")


@app.route("/tracking/habits/<user_id>", methods=["GET"])
@require_auth
def get_habits(user_id: str, current_user=None):
    """Get user habits."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            abort(403, description="Access denied")
        
        habits = storage.get_habits(user_id)
        return jsonify({"habits": habits})
    except Exception as e:
        abort(500, description=f"Error retrieving habits: {str(e)}")


@app.route("/tracking/habits/<user_id>/<habit_id>/mark", methods=["POST"])
@require_auth
def mark_habit(user_id: str, habit_id: str, current_user=None):
    """Mark a habit as complete."""
    try:
        if user_id != current_user["user_id"]:
            abort(403, description="Cannot mark habit for another user")
        
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        date = data.get("date")
        if not date:
            abort(400, description="date is required")
        
        storage.mark_habit_complete(user_id, habit_id, date)
        return jsonify({"message": "Habit marked as complete"})
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error marking habit: {str(e)}")


# Button Action Endpoint
@app.route("/chat/button-action", methods=["POST"])
def handle_button_action():
    """Handle button actions from chat interface."""
    try:
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        user_id = data.get("user_id")
        button_action = data.get("button_action")
        button_value = data.get("button_value")
        zone = data.get("zone")
        activity_url = data.get("activity_url")
        
        if not user_id or not button_action:
            abort(400, description="user_id and button_action are required")
        
        # Optional authentication
        authenticated_user_id = None
        auth_header = request.headers.get('Authorization', '')
        if auth_header:
            try:
                token = auth_header.replace("Bearer ", "") if auth_header.startswith("Bearer ") else auth_header
                payload = verify_token(token)
                if payload:
                    authenticated_user_id = payload.get("sub")
            except:
                pass
        
        if authenticated_user_id:
            if user_id != authenticated_user_id:
                abort(403, description="Cannot perform action for another user")
            user_id = authenticated_user_id
        
        chatbot = get_chatbot(user_id)
        
        # Create a synthetic user message to track the button action
        button_message_content = f"Button clicked: {button_action}"
        
        # Save button action as a user message with metadata
        chatbot.context_memory.add_message(
            role="user",
            content=button_message_content,
            metadata={
                "button_action": button_action,
                "button_value": button_value,
                "zone": zone,
                "activity_url": activity_url
            }
        )
        
        # Handle specific actions
        if button_action == "accept_micro_habit":
            habit_id = str(uuid.uuid4())
            habit_name = "10 min breathwork"
            if zone == "creativity":
                habit_name = "5 min creative journaling"
            elif zone == "focus":
                habit_name = "5 min mindfulness"
            elif zone == "synergy":
                habit_name = "10 min team reflection"
            
            storage.add_habit(user_id, habit_id, habit_name, "daily")
            
            # Get chatbot response for the button action
            result = chatbot.process_message(button_message_content)
            
            # Get all user data
            user_data = get_all_user_data(user_id, chatbot)
            result.update(user_data)
            
            return jsonify(result)
        
        elif button_action == "accept_weekly_session":
            event_id = str(uuid.uuid4())
            # Default to next Monday at 10 AM
            from datetime import datetime, timedelta
            next_monday = datetime.now() + timedelta(days=(7 - datetime.now().weekday()) % 7)
            if next_monday <= datetime.now():
                next_monday += timedelta(days=7)
            start_time = next_monday.replace(hour=10, minute=0, second=0, microsecond=0).isoformat()
            end_time = (next_monday.replace(hour=10, minute=0, second=0, microsecond=0) + timedelta(hours=1)).isoformat()
            
            storage.add_calendar_event(
                user_id, event_id, "Weekly Wellness Session",
                "Weekly check-in and wellness session", start_time, end_time, "weekly"
            )
            
            # Get chatbot response for the button action
            result = chatbot.process_message(button_message_content)
            
            # Get all user data
            user_data = get_all_user_data(user_id, chatbot)
            result.update(user_data)
            
            return jsonify(result)
        
        elif button_action == "accept_activity":
            activity_id = str(uuid.uuid4())
            storage.add_activity(user_id, activity_id, "zone_activity", {
                "zone": zone,
                "activity_url": activity_url
            })
            
            # Get chatbot response for the button action
            result = chatbot.process_message(button_message_content)
            
            # Get all user data
            user_data = get_all_user_data(user_id, chatbot)
            result.update(user_data)
            
            return jsonify(result)
        
        else:
            # Generic button action - just process as a message
            result = chatbot.process_message(button_message_content)
            
            # Get all user data
            user_data = get_all_user_data(user_id, chatbot)
            result.update(user_data)
            
            return jsonify(result)
            
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error handling button action: {str(e)}")


# Calendar Endpoints
@app.route("/calendar/events/<user_id>", methods=["GET"])
def get_calendar_events(user_id: str):
    """Get calendar events for a user (upcoming events only)."""
    try:
        events = storage.get_calendar_events(user_id)
        # Filter for upcoming events only
        now = datetime.now()
        upcoming_events = []
        for event in events:
            try:
                start_time_str = event.get("start_time", "").replace("Z", "+00:00")
                event_start = datetime.fromisoformat(start_time_str)
                # Handle timezone-aware datetime
                if event_start.tzinfo:
                    event_start = event_start.replace(tzinfo=None)
                if event_start >= now:
                    upcoming_events.append(event)
            except (ValueError, AttributeError):
                # If parsing fails, include the event anyway
                upcoming_events.append(event)
        
        # Sort by start_time
        upcoming_events.sort(key=lambda x: x.get("start_time", ""))
        return jsonify({"events": upcoming_events})
    except Exception as e:
        abort(500, description=f"Error retrieving calendar events: {str(e)}")


@app.route("/calendar/events/<user_id>", methods=["POST"])
@require_auth
def create_calendar_event(user_id: str, current_user=None):
    """Create a calendar event."""
    try:
        if user_id != current_user["user_id"]:
            abort(403, description="Cannot create event for another user")
        
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        title = data.get("title")
        description = data.get("description")
        start_time = data.get("start_time")
        end_time = data.get("end_time")
        frequency = data.get("frequency", "once")
        
        if not title or not start_time or not end_time:
            abort(400, description="title, start_time, and end_time are required")
        
        event_id = str(uuid.uuid4())
        storage.add_calendar_event(user_id, event_id, title, description, start_time, end_time, frequency)
        
        return jsonify({
            "message": "Event created successfully",
            "event_id": event_id
        })
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error creating calendar event: {str(e)}")


# Insights Endpoint
@app.route("/insights/<user_id>", methods=["GET"])
@require_auth
def get_insights(user_id: str, current_user=None):
    """Get AI-generated insights for a user."""
    try:
        if user_id != current_user["user_id"] and current_user["role"] != "admin":
            abort(403, description="Access denied")
        
        habits = storage.get_habits(user_id)
        events = storage.get_calendar_events(user_id)
        
        # Calculate statistics
        total_habits = len(habits)
        completed_habits = sum(1 for h in habits if h.get('total_completions', 0) > 0)
        total_events = len(events)
        
        # Calculate progress percentage
        habit_progress = (completed_habits / total_habits * 100) if total_habits > 0 else 0
        event_progress = (total_events / 4 * 100) if total_events > 0 else 0
        progress_percentage = (habit_progress + event_progress) / 2
        
        # Generate insight using OpenAI
        from openai import OpenAI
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
        
        return jsonify({
            "insight": insight,
            "progress_percentage": int(progress_percentage),
            "habits_completed": completed_habits,
            "sessions_attended": total_events,
            "total_habits": total_habits
        })
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error generating insights: {str(e)}")


@app.route("/calendar/sync/<user_id>", methods=["POST"])
@require_auth
def sync_google_calendar(user_id: str, current_user=None):
    """Sync calendar event with Google Calendar."""
    try:
        if user_id != current_user["user_id"]:
            abort(403, description="Cannot sync calendar for another user")
        
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        event_id = data.get("event_id")
        google_calendar_id = data.get("google_calendar_id")
        
        if not event_id or not google_calendar_id:
            abort(400, description="event_id and google_calendar_id are required")
        
        storage.update_calendar_event_google_id(user_id, event_id, google_calendar_id)
        return jsonify({"message": "Calendar event synced with Google Calendar"})
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error syncing calendar: {str(e)}")


# Google Calendar OAuth Endpoints
@app.route("/auth/google", methods=["GET"])
@require_auth
def google_auth_start(current_user=None):
    """Start Google OAuth flow."""
    try:
        if not Config.GOOGLE_CALENDAR_ENABLED:
            abort(400, description="Google Calendar is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env file")
        
        from src.utils.google_calendar import GoogleCalendarService
        calendar_service = GoogleCalendarService()
        
        state = f"{current_user['user_id']}_{uuid.uuid4().hex[:8]}"
        authorization_url = calendar_service.get_authorization_url(state=state)
        
        return jsonify({"authorization_url": authorization_url, "state": state})
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error starting OAuth flow: {str(e)}")


@app.route("/auth/google/callback", methods=["GET"])
def google_auth_callback():
    """Handle Google OAuth callback."""
    try:
        code = request.args.get("code")
        state = request.args.get("state")
        
        if not code or not state:
            abort(400, description="Missing code or state parameter")
        
        from src.utils.google_calendar import GoogleCalendarService
        calendar_service = GoogleCalendarService()
        
        # Extract user_id from state
        user_id = state.split('_')[0] if '_' in state else None
        if not user_id:
            abort(400, description="Invalid state parameter")
        
        # Exchange code for tokens
        credentials = calendar_service.exchange_code_for_token(code)
        
        # Save credentials
        storage.save_google_credentials(user_id, credentials)
        
        # Redirect to frontend with success message
        from flask import redirect
        frontend_url = Config.FRONTEND_URL if hasattr(Config, 'FRONTEND_URL') else "http://localhost:3000"
        return redirect(f"{frontend_url}?google_auth=success")
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error handling OAuth callback: {str(e)}")


@app.route("/calendar/google/status/<user_id>", methods=["GET"])
@require_auth
def get_google_calendar_status(user_id: str, current_user=None):
    """Check Google Calendar connection status."""
    try:
        if user_id != current_user["user_id"]:
            abort(403, description="Access denied")
        
        credentials = storage.get_google_credentials(user_id)
        return jsonify({
            "connected": credentials is not None,
            "user_id": user_id
        })
    except Exception as e:
        abort(500, description=f"Error checking Google Calendar status: {str(e)}")


@app.route("/calendar/google/sync-event/<user_id>", methods=["POST"])
@require_auth
def sync_event_to_google_calendar(user_id: str, current_user=None):
    """Sync a specific calendar event to Google Calendar."""
    try:
        if user_id != current_user["user_id"]:
            abort(403, description="Access denied")
        
        data = request.get_json()
        if not data:
            abort(400, description="Request body must be JSON")
        
        event_id = data.get("event_id")
        if not event_id:
            abort(400, description="event_id is required")
        
        # Get user's Google credentials
        credentials = storage.get_google_credentials(user_id)
        if not credentials:
            abort(400, description="Google Calendar not connected")
        
        # Get event from database
        events = storage.get_calendar_events(user_id)
        event = next((e for e in events if e["event_id"] == event_id), None)
        if not event:
            abort(404, description="Event not found")
        
        # Create recurrence rule if needed
        recurrence = None
        if event.get("frequency") == "weekly":
            recurrence = "RRULE:FREQ=WEEKLY;BYDAY=MO"
        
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
        storage.update_calendar_event_google_id(user_id, event_id, google_event["id"])
        
        return jsonify({
            "message": "Event synced to Google Calendar",
            "google_calendar_id": google_event["id"],
            "html_link": google_event.get("htmlLink")
        })
    except Exception as e:
        if hasattr(e, 'code'):
            abort(e.code, description=str(e))
        abort(500, description=f"Error syncing event: {str(e)}")


@app.errorhandler(400)
@app.errorhandler(401)
@app.errorhandler(403)
@app.errorhandler(404)
@app.errorhandler(500)
def handle_error(e):
    """Handle errors and return JSON response."""
    code = getattr(e, 'code', 500)
    description = getattr(e, 'description', str(e))
    return jsonify({"error": description, "status_code": code}), code


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)

