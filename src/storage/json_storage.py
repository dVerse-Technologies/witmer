"""JSON storage module for chatbot data - single file with real-time updates."""
import os
import json
import threading
from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid

class JSONStorage:
    """JSON file storage handler for chatbot data - all data in one JSON file."""
    
    def __init__(self, json_file_path: str):
        """
        Initialize JSON storage.
        
        Args:
            json_file_path: Path to the JSON file for storing all data
        """
        self.json_file_path = json_file_path
        self.lock = threading.Lock()  # Thread lock for safe concurrent access
        
        # Ensure directory exists
        os.makedirs(os.path.dirname(json_file_path) if os.path.dirname(json_file_path) else '.', exist_ok=True)
        
        # Initialize JSON file if it doesn't exist
        if not os.path.exists(json_file_path):
            self._initialize_json_file()
    
    def _initialize_json_file(self):
        """Initialize empty JSON file with default structure."""
        default_data = {
            "conversations": [],
            "user_profiles": [],
            "nudges": [],
            "user_schedules": [],
            "users": [],
            "teams": [],
            "activities": [],
            "behaviors": [],
            "habits": [],
            "calendar_events": [],
            "google_credentials": []
        }
        self._write_json(default_data)
    
    def _read_json(self) -> Dict[str, Any]:
        """Read JSON file with thread safety."""
        with self.lock:
            try:
                if not os.path.exists(self.json_file_path):
                    self._initialize_json_file()
                
                with open(self.json_file_path, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except (json.JSONDecodeError, FileNotFoundError):
                # If file is corrupted or missing, reinitialize
                self._initialize_json_file()
                return self._read_json()
    
    def _write_json(self, data: Dict[str, Any]):
        """Write JSON file with thread safety and real-time update."""
        with self.lock:
            # Write to temporary file first, then rename (atomic operation)
            temp_file = self.json_file_path + '.tmp'
            try:
                with open(temp_file, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
                
                # Atomic rename
                if os.name == 'nt':  # Windows
                    if os.path.exists(self.json_file_path):
                        os.remove(self.json_file_path)
                    os.rename(temp_file, self.json_file_path)
                else:  # Unix/Linux
                    os.replace(temp_file, self.json_file_path)
            except Exception as e:
                # Clean up temp file on error
                if os.path.exists(temp_file):
                    try:
                        os.remove(temp_file)
                    except:
                        pass
                raise e
    
    # Conversation Methods
    def add_message(self, user_id: str, message_id: str, role: str, content: str, 
                   metadata: Dict = None, timestamp: str = None):
        """Add a message to conversation history."""
        if timestamp is None:
            timestamp = datetime.now().isoformat()
        
        data = self._read_json()
        
        message = {
            "user_id": user_id,
            "message_id": message_id,
            "role": role,
            "content": content,
            "metadata": json.dumps(metadata) if metadata else "{}",
            "timestamp": timestamp,
            "created_at": timestamp
        }
        
        data["conversations"].append(message)
        self._write_json(data)
    
    def get_messages(self, user_id: str, limit: Optional[int] = 100) -> List[Dict]:
        """Get conversation messages for a user."""
        data = self._read_json()
        messages = [
            msg for msg in data["conversations"] 
            if msg.get("user_id") == user_id
        ]
        # Sort by timestamp and limit
        messages.sort(key=lambda x: x.get("timestamp", ""), reverse=False)  # Oldest first
        if limit:
            messages = messages[-limit:] if limit > 0 else messages
        return messages
    
    def clear_messages(self, user_id: str):
        """Clear all messages for a user (used for history management)."""
        data = self._read_json()
        data["conversations"] = [
            msg for msg in data["conversations"]
            if msg.get("user_id") != user_id
        ]
        self._write_json(data)
    
    # User Profile Methods
    def get_profile(self, user_id: str) -> Dict[str, Any]:
        """Get user profile (alias for get_user_profile)."""
        return self.get_user_profile(user_id)
    
    def get_user_profile(self, user_id: str) -> Dict[str, Any]:
        """Get user profile."""
        data = self._read_json()
        profiles = [
            p for p in data["user_profiles"] 
            if p.get("user_id") == user_id
        ]
        result = {}
        for profile in profiles:
            try:
                profile_value = json.loads(profile.get("profile_value", "{}"))
                result[profile.get("profile_key")] = profile_value
            except:
                pass
        return result
    
    def update_profile(self, user_id: str, key: str, value: Any):
        """Update user profile (alias for update_user_profile)."""
        self.update_user_profile(user_id, key, value)
    
    def update_user_profile(self, user_id: str, profile_key: str, profile_value: Any):
        """Update user profile."""
        data = self._read_json()
        
        # Remove existing entry
        data["user_profiles"] = [
            p for p in data["user_profiles"]
            if not (p.get("user_id") == user_id and p.get("profile_key") == profile_key)
        ]
        
        # Add new entry
        profile = {
            "user_id": user_id,
            "profile_key": profile_key,
            "profile_value": json.dumps(profile_value) if not isinstance(profile_value, str) else profile_value,
            "updated_at": datetime.now().isoformat()
        }
        data["user_profiles"].append(profile)
        self._write_json(data)
    
    # Nudge Methods
    def add_nudge(self, user_id: str, nudge_id: str, message: str, scheduled_time: str,
                 nudge_type: str = "proactive", zone: str = None, link_url: str = None):
        """Add a nudge."""
        data = self._read_json()
        
        nudge = {
            "user_id": user_id,
            "nudge_id": nudge_id,
            "message": message,
            "scheduled_time": scheduled_time,
            "nudge_type": nudge_type,
            "zone": zone or "",
            "link_url": link_url or "",
            "status": "pending",
            "created_at": datetime.now().isoformat(),
            "sent_at": ""
        }
        
        data["nudges"].append(nudge)
        self._write_json(data)
    
    def get_nudges(self, user_id: str, status: Optional[str] = None) -> List[Dict]:
        """Get nudges for a user, optionally filtered by status."""
        data = self._read_json()
        nudges = [
            n for n in data["nudges"]
            if n.get("user_id") == user_id
        ]
        if status:
            nudges = [n for n in nudges if n.get("status") == status]
        return nudges
    
    def get_pending_nudges(self, user_id: str = None) -> List[Dict]:
        """Get pending nudges."""
        data = self._read_json()
        nudges = [
            n for n in data["nudges"]
            if n.get("status") == "pending"
        ]
        if user_id:
            nudges = [n for n in nudges if n.get("user_id") == user_id]
        return nudges
    
    def update_nudge_status(self, user_id: str, nudge_id: str, status: str):
        """Update nudge status."""
        data = self._read_json()
        for nudge in data["nudges"]:
            if nudge.get("user_id") == user_id and nudge.get("nudge_id") == nudge_id:
                nudge["status"] = status
                if status == "sent":
                    nudge["sent_at"] = datetime.now().isoformat()
                break
        self._write_json(data)
    
    def mark_nudge_sent(self, nudge_id: str):
        """Mark a nudge as sent."""
        data = self._read_json()
        for nudge in data["nudges"]:
            if nudge.get("nudge_id") == nudge_id:
                nudge["status"] = "sent"
                nudge["sent_at"] = datetime.now().isoformat()
                break
        self._write_json(data)
    
    # Schedule Methods
    def get_schedule(self, user_id: str) -> Dict[str, Any]:
        """Get user schedule (alias for get_user_schedule)."""
        return self.get_user_schedule(user_id)
    
    def get_user_schedule(self, user_id: str) -> Dict[str, Any]:
        """Get user schedule."""
        data = self._read_json()
        schedules = [
            s for s in data["user_schedules"]
            if s.get("user_id") == user_id
        ]
        result = {}
        for schedule in schedules:
            try:
                schedule_value = json.loads(schedule.get("schedule_value", "{}"))
                result[schedule.get("schedule_key")] = schedule_value
            except:
                pass
        return result
    
    def update_schedule(self, user_id: str, key: str, value: Any):
        """Update user schedule (alias for update_user_schedule)."""
        self.update_user_schedule(user_id, key, value)
    
    def update_user_schedule(self, user_id: str, schedule_key: str, schedule_value: Any):
        """Update user schedule."""
        data = self._read_json()
        
        # Remove existing entry
        data["user_schedules"] = [
            s for s in data["user_schedules"]
            if not (s.get("user_id") == user_id and s.get("schedule_key") == schedule_key)
        ]
        
        # Add new entry
        schedule = {
            "user_id": user_id,
            "schedule_key": schedule_key,
            "schedule_value": json.dumps(schedule_value) if not isinstance(schedule_value, str) else schedule_value,
            "updated_at": datetime.now().isoformat()
        }
        data["user_schedules"].append(schedule)
        self._write_json(data)
    
    # User Authentication Methods
    def create_user(self, user_id: str, email: str, password_hash: str, name: str, role: str = "user", team_id: Optional[str] = None):
        """Create a new user."""
        data = self._read_json()
        
        user = {
            "user_id": user_id,
            "email": email,
            "password_hash": password_hash,
            "name": name,
            "role": role,
            "team_id": team_id or "",
            "created_at": datetime.now().isoformat(),
            "last_login": ""
        }
        
        data["users"].append(user)
        self._write_json(data)
    
    def get_user(self, user_id: str) -> Optional[Dict]:
        """Get user by ID."""
        data = self._read_json()
        users = [u for u in data["users"] if u.get("user_id") == user_id]
        return users[0] if users else None
    
    def get_user_by_email(self, email: str) -> Optional[Dict]:
        """Get user by email."""
        data = self._read_json()
        users = [u for u in data["users"] if u.get("email") == email]
        return users[0] if users else None
    
    def update_user_login(self, user_id: str):
        """Update user's last login time (alias for update_user_last_login)."""
        self.update_user_last_login(user_id)
    
    def update_user_last_login(self, user_id: str):
        """Update user's last login time."""
        data = self._read_json()
        for user in data["users"]:
            if user.get("user_id") == user_id:
                user["last_login"] = datetime.now().isoformat()
                break
        self._write_json(data)
    
    def get_all_users(self) -> List[Dict]:
        """Get all users."""
        data = self._read_json()
        return data["users"]
    
    # Team Methods
    def create_team(self, team_id: str, team_name: str, team_code: str, created_by: str):
        """Create a new team."""
        data = self._read_json()
        
        team = {
            "team_id": team_id,
            "team_name": team_name,
            "team_code": team_code,
            "created_by": created_by,
            "created_at": datetime.now().isoformat(),
            "member_count": 0
        }
        
        data["teams"].append(team)
        self._write_json(data)
    
    def get_team(self, team_id: str) -> Optional[Dict]:
        """Get team by ID."""
        data = self._read_json()
        teams = [t for t in data["teams"] if t.get("team_id") == team_id]
        return teams[0] if teams else None
    
    def get_team_by_code(self, team_code: str) -> Optional[Dict]:
        """Get team by code."""
        data = self._read_json()
        teams = [t for t in data["teams"] if t.get("team_code") == team_code]
        return teams[0] if teams else None
    
    def get_all_teams(self) -> List[Dict]:
        """Get all teams."""
        data = self._read_json()
        return data["teams"]
    
    def update_team_member_count(self, team_id: str, count: int):
        """Update team member count."""
        data = self._read_json()
        for team in data["teams"]:
            if team.get("team_id") == team_id:
                team["member_count"] = count
                break
        self._write_json(data)
    
    # Activity Tracking Methods
    def add_activity(self, user_id: str, activity_id: str, activity_type: str, metadata: Dict = None):
        """Add an activity."""
        data = self._read_json()
        
        activity = {
            "user_id": user_id,
            "activity_id": activity_id,
            "activity_type": activity_type,
            "metadata": json.dumps(metadata) if metadata else "{}",
            "timestamp": datetime.now().isoformat()
        }
        
        data["activities"].append(activity)
        self._write_json(data)
    
    def get_activities(self, user_id: str, limit: int = 100) -> List[Dict]:
        """Get user activities."""
        data = self._read_json()
        activities = [
            a for a in data["activities"]
            if a.get("user_id") == user_id
        ]
        activities.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
        return activities[:limit]
    
    # Behavior Tracking Methods
    def add_behavior(self, user_id: str, behavior_id: str, pattern: str, frequency: str, description: str):
        """Add a behavior pattern."""
        data = self._read_json()
        
        behavior = {
            "user_id": user_id,
            "behavior_id": behavior_id,
            "pattern": pattern,
            "frequency": frequency,
            "description": description,
            "created_at": datetime.now().isoformat()
        }
        
        data["behaviors"].append(behavior)
        self._write_json(data)
    
    def get_behaviors(self, user_id: str) -> List[Dict]:
        """Get user behaviors."""
        data = self._read_json()
        return [
            b for b in data["behaviors"]
            if b.get("user_id") == user_id
        ]
    
    # Habit Tracking Methods
    def add_habit(self, user_id: str, habit_id: str, name: str, frequency: str):
        """Add a habit."""
        data = self._read_json()
        
        habit = {
            "user_id": user_id,
            "habit_id": habit_id,
            "name": name,
            "frequency": frequency,
            "current_streak": 0,
            "total_completions": 0,
            "completion_dates": [],
            "created_at": datetime.now().isoformat()
        }
        
        data["habits"].append(habit)
        self._write_json(data)
    
    def get_habits(self, user_id: str) -> List[Dict]:
        """Get user habits."""
        data = self._read_json()
        habits = [
            h for h in data["habits"]
            if h.get("user_id") == user_id
        ]
        # Parse completion_dates if it's a string
        for habit in habits:
            if isinstance(habit.get("completion_dates"), str):
                try:
                    habit["completion_dates"] = json.loads(habit["completion_dates"])
                except:
                    habit["completion_dates"] = []
        return habits
    
    def mark_habit_complete(self, user_id: str, habit_id: str, date: str):
        """Mark a habit as complete for a date."""
        data = self._read_json()
        for habit in data["habits"]:
            if habit.get("user_id") == user_id and habit.get("habit_id") == habit_id:
                # Parse completion_dates
                completion_dates = habit.get("completion_dates", [])
                if isinstance(completion_dates, str):
                    try:
                        completion_dates = json.loads(completion_dates)
                    except:
                        completion_dates = []
                
                if date not in completion_dates:
                    completion_dates.append(date)
                    habit["completion_dates"] = json.dumps(completion_dates)
                    habit["total_completions"] = len(completion_dates)
                    
                    # Calculate streak (simplified - consecutive days)
                    completion_dates.sort()
                    streak = 1
                    for i in range(len(completion_dates) - 1, 0, -1):
                        from datetime import datetime as dt
                        try:
                            date1 = dt.fromisoformat(completion_dates[i].replace('Z', '+00:00'))
                            date2 = dt.fromisoformat(completion_dates[i-1].replace('Z', '+00:00'))
                            if (date1.date() - date2.date()).days == 1:
                                streak += 1
                            else:
                                break
                        except:
                            pass
                    habit["current_streak"] = streak
                break
        self._write_json(data)
    
    # Calendar Event Methods
    def add_calendar_event(self, user_id: str, event_id: str, title: str, description: str, 
                          start_time: str, end_time: str, frequency: str = "weekly", 
                          google_calendar_id: Optional[str] = None):
        """Add a calendar event."""
        data = self._read_json()
        
        event = {
            "user_id": user_id,
            "event_id": event_id,
            "title": title,
            "description": description,
            "start_time": start_time,
            "end_time": end_time,
            "frequency": frequency,
            "google_calendar_id": google_calendar_id or "",
            "created_at": datetime.now().isoformat(),
            "updated_at": datetime.now().isoformat()
        }
        
        data["calendar_events"].append(event)
        self._write_json(data)
    
    def get_calendar_events(self, user_id: str) -> List[Dict]:
        """Get user calendar events."""
        data = self._read_json()
        return [
            e for e in data["calendar_events"]
            if e.get("user_id") == user_id
        ]
    
    def update_calendar_event_google_id(self, user_id: str, event_id: str, google_calendar_id: str):
        """Update calendar event with Google Calendar ID."""
        data = self._read_json()
        for event in data["calendar_events"]:
            if event.get("user_id") == user_id and event.get("event_id") == event_id:
                event["google_calendar_id"] = google_calendar_id
                event["updated_at"] = datetime.now().isoformat()
                break
        self._write_json(data)
    
    # Google Credentials Methods
    def save_google_credentials(self, user_id: str, credentials: Dict[str, Any]):
        """Save Google OAuth credentials for a user."""
        data = self._read_json()
        
        # Remove existing entry
        data["google_credentials"] = [
            c for c in data["google_credentials"]
            if c.get("user_id") != user_id
        ]
        
        # Add new entry
        cred = {
            "user_id": user_id,
            "credentials": json.dumps(credentials),
            "updated_at": datetime.now().isoformat()
        }
        
        data["google_credentials"].append(cred)
        self._write_json(data)
    
    def get_google_credentials(self, user_id: str) -> Optional[Dict[str, Any]]:
        """Get Google OAuth credentials for a user."""
        data = self._read_json()
        creds = [
            c for c in data["google_credentials"]
            if c.get("user_id") == user_id
        ]
        if creds:
            try:
                return json.loads(creds[0].get("credentials", "{}"))
            except:
                return None
        return None

