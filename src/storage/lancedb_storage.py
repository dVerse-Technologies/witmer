"""LanceDB storage module for chatbot data."""
import os
import lancedb
import pyarrow as pa
import pandas as pd
from typing import List, Dict, Any, Optional
from datetime import datetime
import json
import uuid

class LanceDBStorage:
    """LanceDB storage handler for chatbot data."""
    
    def __init__(self, db_path: str):
        """
        Initialize LanceDB storage.
        
        Args:
            db_path: Path to the LanceDB database directory
        """
        self.db_path = db_path
        os.makedirs(db_path, exist_ok=True)
        self.db = lancedb.connect(db_path)
        self._initialize_tables()
    
    def _initialize_tables(self):
        """Initialize database tables if they don't exist."""
        # Tables are created on first data insertion
        # This method just ensures the database connection is established
        pass
    
    def _ensure_table_exists(self, table_name: str, sample_record: Dict):
        """Ensure a table exists, creating it with sample record if needed."""
        try:
            table_names = self.db.table_names()
        except:
            table_names = []
        
        if table_name not in table_names:
            df = pd.DataFrame([sample_record])
            self.db.create_table(table_name, df, mode="overwrite")
    
    # Conversation Methods
    def add_message(self, user_id: str, message_id: str, role: str, content: str, 
                   metadata: Dict = None, timestamp: str = None):
        """Add a message to conversation history."""
        if timestamp is None:
            timestamp = datetime.now().isoformat()
        
        record = {
            "user_id": user_id,
            "message_id": message_id,
            "role": role,
            "content": content,
            "timestamp": timestamp,
            "metadata": json.dumps(metadata or {}),
            "created_at": datetime.now()
        }
        
        # Ensure table exists
        self._ensure_table_exists("conversations", record)
        
        # Get existing data and append
        try:
            table = self.db.open_table("conversations")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("conversations", df, mode="overwrite")
        else:
            self.db.create_table("conversations", new_df, mode="overwrite")
    
    def get_messages(self, user_id: str, limit: Optional[int] = None, 
                    order_by: str = "desc") -> List[Dict[str, Any]]:
        """Get messages for a user."""
        try:
            table = self.db.open_table("conversations")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        # Filter by user_id
        df = df[df["user_id"] == user_id]
        
        if df.empty:
            return []
        
        # Convert to list of dicts
        messages = []
        for _, row in df.iterrows():
            try:
                metadata_str = row["metadata"] if pd.notna(row["metadata"]) else "{}"
                metadata = json.loads(metadata_str) if metadata_str else {}
            except (json.JSONDecodeError, TypeError):
                metadata = {}
            
            message = {
                "role": row["role"],
                "content": row["content"],
                "timestamp": row["timestamp"],
                "metadata": metadata
            }
            messages.append(message)
        
        # Sort by timestamp
        messages.sort(key=lambda x: x["timestamp"], reverse=(order_by == "desc"))
        
        # Apply limit
        if limit:
            messages = messages[:limit]
        
        return messages
    
    def clear_messages(self, user_id: str):
        """Clear all messages for a user."""
        try:
            table = self.db.open_table("conversations")
            df = table.to_pandas()
        except:
            return
        
        if df.empty:
            return
        
        # Filter out user's messages
        df_filtered = df[df["user_id"] != user_id]
        
        # Recreate table with filtered data
        if df_filtered.empty:
            # Create empty table with sample to preserve schema
            sample_record = {
                "user_id": "",
                "message_id": "",
                "role": "",
                "content": "",
                "timestamp": "",
                "metadata": "{}",
                "created_at": datetime.now()
            }
            empty_df = pd.DataFrame([sample_record])
            self.db.create_table("conversations", empty_df, mode="overwrite")
            # Delete the sample
            table = self.db.open_table("conversations")
            df_all = table.to_pandas()
            df_empty = df_all[df_all["user_id"] != ""]
            if df_empty.empty:
                # Truly empty - just recreate with schema
                self.db.create_table("conversations", pd.DataFrame(columns=list(sample_record.keys())), mode="overwrite")
        else:
            self.db.create_table("conversations", df_filtered, mode="overwrite")
    
    # User Profile Methods
    def update_profile(self, user_id: str, key: str, value: Any):
        """Update user profile."""
        record = {
            "user_id": user_id,
            "profile_key": key,
            "profile_value": json.dumps(value) if not isinstance(value, str) else value,
            "updated_at": datetime.now()
        }
        
        # Ensure table exists
        self._ensure_table_exists("user_profiles", record)
        
        # Get existing data
        try:
            table = self.db.open_table("user_profiles")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        # Remove existing entry for this user+key if exists
        if not df.empty:
            df = df[~((df["user_id"] == user_id) & (df["profile_key"] == key))]
        
        # Add new record
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("user_profiles", df, mode="overwrite")
        else:
            self.db.create_table("user_profiles", new_df, mode="overwrite")
    
    def get_profile(self, user_id: str) -> Dict[str, Any]:
        """Get user profile."""
        try:
            table = self.db.open_table("user_profiles")
            df = table.to_pandas()
        except:
            return {}
        
        if df.empty:
            return {}
        
        # Filter by user_id
        df = df[df["user_id"] == user_id]
        
        if df.empty:
            return {}
        
        profile = {}
        for _, row in df.iterrows():
            key = row["profile_key"]
            value = row["profile_value"]
            try:
                profile[key] = json.loads(value)
            except (json.JSONDecodeError, TypeError):
                profile[key] = value
        
        return profile
    
    # Nudge Methods
    def add_nudge(self, user_id: str, nudge_id: str, message: str, scheduled_time: str,
                  nudge_type: str, zone: Optional[str] = None, link_url: Optional[str] = None):
        """Add a nudge."""
        record = {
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
        
        # Ensure table exists
        self._ensure_table_exists("nudges", record)
        
        # Get existing data and append
        try:
            table = self.db.open_table("nudges")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("nudges", df, mode="overwrite")
        else:
            self.db.create_table("nudges", new_df, mode="overwrite")
    
    def get_nudges(self, user_id: str, status: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get nudges for a user."""
        try:
            table = self.db.open_table("nudges")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        # Filter by user_id
        df = df[df["user_id"] == user_id]
        
        # Filter by status if provided
        if status:
            df = df[df["status"] == status]
        
        if df.empty:
            return []
        
        nudges = []
        for _, row in df.iterrows():
            nudge = {
                "id": row["nudge_id"],
                "message": row["message"],
                "scheduled_time": row["scheduled_time"],
                "nudge_type": row["nudge_type"],
                "zone": row["zone"] if pd.notna(row["zone"]) and row["zone"] else None,
                "link_url": row["link_url"] if pd.notna(row["link_url"]) and row["link_url"] else None,
                "status": row["status"],
                "created_at": row["created_at"],
                "sent_at": row["sent_at"] if pd.notna(row["sent_at"]) and row["sent_at"] else None
            }
            nudges.append(nudge)
        
        return nudges
    
    def update_nudge_status(self, user_id: str, nudge_id: str, status: str):
        """Update nudge status."""
        try:
            table = self.db.open_table("nudges")
            df = table.to_pandas()
        except:
            return
        
        if df.empty:
            return
        
        # Find the nudge
        mask = (df["user_id"] == user_id) & (df["nudge_id"] == nudge_id)
        
        if mask.any():
            # Update the status
            df.loc[mask, "status"] = status
            if status == "sent":
                df.loc[mask, "sent_at"] = datetime.now().isoformat()
            
            # Recreate table with updated data
            self.db.create_table("nudges", df, mode="overwrite")
    
    # Schedule Methods
    def update_schedule(self, user_id: str, key: str, value: Any):
        """Update user schedule."""
        record = {
            "user_id": user_id,
            "schedule_key": key,
            "schedule_value": json.dumps(value) if not isinstance(value, str) else value,
            "updated_at": datetime.now()
        }
        
        # Ensure table exists
        self._ensure_table_exists("user_schedules", record)
        
        # Get existing data
        try:
            table = self.db.open_table("user_schedules")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        # Remove existing entry for this user+key if exists
        if not df.empty:
            df = df[~((df["user_id"] == user_id) & (df["schedule_key"] == key))]
        
        # Add new record
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("user_schedules", df, mode="overwrite")
        else:
            self.db.create_table("user_schedules", new_df, mode="overwrite")
    
    def get_schedule(self, user_id: str) -> Dict[str, Any]:
        """Get user schedule."""
        try:
            table = self.db.open_table("user_schedules")
            df = table.to_pandas()
        except:
            return {}
        
        if df.empty:
            return {}
        
        # Filter by user_id
        df = df[df["user_id"] == user_id]
        
        if df.empty:
            return {}
        
        schedule = {}
        for _, row in df.iterrows():
            key = row["schedule_key"]
            value = row["schedule_value"]
            try:
                schedule[key] = json.loads(value)
            except (json.JSONDecodeError, TypeError):
                schedule[key] = value
        
        return schedule
    
    # User Authentication Methods
    def create_user(self, user_id: str, email: str, password_hash: str, name: str, role: str = "user", team_id: Optional[str] = None):
        """Create a new user."""
        record = {
            "user_id": user_id,
            "email": email,
            "password_hash": password_hash,
            "name": name,
            "role": role,
            "team_id": team_id or "",
            "created_at": datetime.now().isoformat(),
            "last_login": ""
        }
        
        self._ensure_table_exists("users", record)
        
        try:
            table = self.db.open_table("users")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        # Check if user already exists
        if not df.empty and (df["email"] == email).any():
            raise ValueError("User with this email already exists")
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("users", df, mode="overwrite")
        else:
            self.db.create_table("users", new_df, mode="overwrite")
    
    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """Get user by email."""
        try:
            table = self.db.open_table("users")
            df = table.to_pandas()
        except:
            return None
        
        if df.empty:
            return None
        
        df = df[df["email"] == email]
        if df.empty:
            return None
        
        row = df.iloc[0]
        return {
            "user_id": row["user_id"],
            "email": row["email"],
            "password_hash": row["password_hash"],
            "name": row["name"],
            "role": row["role"],
            "team_id": row["team_id"] if pd.notna(row["team_id"]) and row["team_id"] else None,
            "created_at": row["created_at"],
            "last_login": row["last_login"] if pd.notna(row["last_login"]) and row["last_login"] else None
        }
    
    def get_user(self, user_id: str) -> Optional[Dict[str, Any]]:
        """Get user by user_id."""
        try:
            table = self.db.open_table("users")
            df = table.to_pandas()
        except:
            return None
        
        if df.empty:
            return None
        
        df = df[df["user_id"] == user_id]
        if df.empty:
            return None
        
        row = df.iloc[0]
        return {
            "user_id": row["user_id"],
            "email": row["email"],
            "name": row["name"],
            "role": row["role"],
            "team_id": row["team_id"] if pd.notna(row["team_id"]) and row["team_id"] else None,
            "created_at": row["created_at"],
            "last_login": row["last_login"] if pd.notna(row["last_login"]) and row["last_login"] else None
        }
    
    def update_user_login(self, user_id: str):
        """Update user's last login time."""
        try:
            table = self.db.open_table("users")
            df = table.to_pandas()
        except:
            return
        
        if df.empty:
            return
        
        mask = df["user_id"] == user_id
        if mask.any():
            df.loc[mask, "last_login"] = datetime.now().isoformat()
            self.db.create_table("users", df, mode="overwrite")
    
    def get_all_users(self) -> List[Dict[str, Any]]:
        """Get all users (admin only)."""
        try:
            table = self.db.open_table("users")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        users = []
        for _, row in df.iterrows():
            users.append({
                "user_id": row["user_id"],
                "email": row["email"],
                "name": row["name"],
                "role": row["role"],
                "team_id": row["team_id"] if pd.notna(row["team_id"]) and row["team_id"] else None,
                "created_at": row["created_at"]
            })
        return users
    
    # Team Methods
    def create_team(self, team_id: str, team_name: str, team_code: str, admin_id: str):
        """Create a new team."""
        record = {
            "team_id": team_id,
            "team_name": team_name,
            "team_code": team_code,
            "admin_id": admin_id,
            "created_at": datetime.now().isoformat()
        }
        
        self._ensure_table_exists("teams", record)
        
        try:
            table = self.db.open_table("teams")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("teams", df, mode="overwrite")
        else:
            self.db.create_table("teams", new_df, mode="overwrite")
    
    def get_team_by_code(self, team_code: str) -> Optional[Dict[str, Any]]:
        """Get team by code."""
        try:
            table = self.db.open_table("teams")
            df = table.to_pandas()
        except:
            return None
        
        if df.empty:
            return None
        
        df = df[df["team_code"] == team_code]
        if df.empty:
            return None
        
        row = df.iloc[0]
        return {
            "team_id": row["team_id"],
            "team_name": row["team_name"],
            "team_code": row["team_code"],
            "admin_id": row["admin_id"],
            "created_at": row["created_at"]
        }
    
    def get_all_teams(self) -> List[Dict[str, Any]]:
        """Get all teams."""
        try:
            table = self.db.open_table("teams")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        teams = []
        for _, row in df.iterrows():
            # Count team members
            users_table = self.db.open_table("users")
            users_df = users_table.to_pandas()
            member_count = len(users_df[users_df["team_id"] == row["team_id"]]) if not users_df.empty else 0
            
            teams.append({
                "team_id": row["team_id"],
                "team_name": row["team_name"],
                "team_code": row["team_code"],
                "admin_id": row["admin_id"],
                "member_count": member_count,
                "created_at": row["created_at"]
            })
        return teams
    
    # Activity Tracking Methods
    def add_activity(self, user_id: str, activity_id: str, activity_type: str, metadata: Dict = None, timestamp: str = None):
        """Add an activity record."""
        if timestamp is None:
            timestamp = datetime.now().isoformat()
        
        record = {
            "user_id": user_id,
            "activity_id": activity_id,
            "activity_type": activity_type,
            "metadata": json.dumps(metadata or {}),
            "timestamp": timestamp,
            "created_at": datetime.now()
        }
        
        self._ensure_table_exists("activities", record)
        
        try:
            table = self.db.open_table("activities")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("activities", df, mode="overwrite")
        else:
            self.db.create_table("activities", new_df, mode="overwrite")
    
    def get_activities(self, user_id: str, limit: Optional[int] = 100) -> List[Dict[str, Any]]:
        """Get activities for a user."""
        try:
            table = self.db.open_table("activities")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        df = df[df["user_id"] == user_id]
        df = df.sort_values("timestamp", ascending=False)
        
        if limit:
            df = df.head(limit)
        
        activities = []
        for _, row in df.iterrows():
            try:
                metadata = json.loads(row["metadata"]) if pd.notna(row["metadata"]) else {}
            except:
                metadata = {}
            
            activities.append({
                "activity_id": row["activity_id"],
                "activity_type": row["activity_type"],
                "metadata": metadata,
                "timestamp": row["timestamp"]
            })
        
        return activities
    
    # Behavior Tracking Methods
    def add_behavior(self, user_id: str, behavior_id: str, pattern: str, frequency: str, description: str):
        """Add a behavior pattern."""
        record = {
            "user_id": user_id,
            "behavior_id": behavior_id,
            "pattern": pattern,
            "frequency": frequency,
            "description": description,
            "created_at": datetime.now().isoformat()
        }
        
        self._ensure_table_exists("behaviors", record)
        
        try:
            table = self.db.open_table("behaviors")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("behaviors", df, mode="overwrite")
        else:
            self.db.create_table("behaviors", new_df, mode="overwrite")
    
    def get_behaviors(self, user_id: str) -> List[Dict[str, Any]]:
        """Get behaviors for a user."""
        try:
            table = self.db.open_table("behaviors")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        df = df[df["user_id"] == user_id]
        
        behaviors = []
        for _, row in df.iterrows():
            behaviors.append({
                "behavior_id": row["behavior_id"],
                "pattern": row["pattern"],
                "frequency": row["frequency"],
                "description": row["description"],
                "created_at": row["created_at"]
            })
        
        return behaviors
    
    # Micro Habits Methods
    def add_habit(self, user_id: str, habit_id: str, name: str, frequency: str):
        """Add a micro habit."""
        record = {
            "user_id": user_id,
            "habit_id": habit_id,
            "name": name,
            "frequency": frequency,
            "current_streak": 0,
            "total_completions": 0,
            "created_at": datetime.now().isoformat()
        }
        
        self._ensure_table_exists("habits", record)
        
        try:
            table = self.db.open_table("habits")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("habits", df, mode="overwrite")
        else:
            self.db.create_table("habits", new_df, mode="overwrite")
    
    def get_habits(self, user_id: str) -> List[Dict[str, Any]]:
        """Get habits for a user."""
        try:
            table = self.db.open_table("habits")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        df = df[df["user_id"] == user_id]
        
        habits = []
        for _, row in df.iterrows():
            habits.append({
                "habit_id": row["habit_id"],
                "name": row["name"],
                "frequency": row["frequency"],
                "current_streak": int(row["current_streak"]) if pd.notna(row["current_streak"]) else 0,
                "total_completions": int(row["total_completions"]) if pd.notna(row["total_completions"]) else 0,
                "created_at": row["created_at"]
            })
        
        return habits
    
    def mark_habit_complete(self, user_id: str, habit_id: str, date: str):
        """Mark a habit as complete for a date."""
        try:
            table = self.db.open_table("habits")
            df = table.to_pandas()
        except:
            return
        
        if df.empty:
            return
        
        mask = (df["user_id"] == user_id) & (df["habit_id"] == habit_id)
        if mask.any():
            df.loc[mask, "total_completions"] = df.loc[mask, "total_completions"].astype(int) + 1
            df.loc[mask, "current_streak"] = df.loc[mask, "current_streak"].astype(int) + 1
            self.db.create_table("habits", df, mode="overwrite")
    
    # Calendar Events Methods
    def add_calendar_event(self, user_id: str, event_id: str, title: str, description: str, 
                          start_time: str, end_time: str, frequency: str = "weekly", 
                          google_calendar_id: Optional[str] = None):
        """Add a calendar event."""
        record = {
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
        
        self._ensure_table_exists("calendar_events", record)
        
        try:
            table = self.db.open_table("calendar_events")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("calendar_events", df, mode="overwrite")
        else:
            self.db.create_table("calendar_events", new_df, mode="overwrite")
    
    def get_calendar_events(self, user_id: str) -> List[Dict[str, Any]]:
        """Get calendar events for a user."""
        try:
            table = self.db.open_table("calendar_events")
            df = table.to_pandas()
        except:
            return []
        
        if df.empty:
            return []
        
        df = df[df["user_id"] == user_id]
        
        events = []
        for _, row in df.iterrows():
            events.append({
                "event_id": row["event_id"],
                "title": row["title"],
                "description": row["description"],
                "start_time": row["start_time"],
                "end_time": row["end_time"],
                "frequency": row["frequency"],
                "google_calendar_id": row["google_calendar_id"] if pd.notna(row["google_calendar_id"]) and row["google_calendar_id"] else None,
                "created_at": row["created_at"]
            })
        
        return events
    
    def update_calendar_event_google_id(self, user_id: str, event_id: str, google_calendar_id: str):
        """Update Google Calendar ID for an event."""
        try:
            table = self.db.open_table("calendar_events")
            df = table.to_pandas()
        except:
            return
        
        if df.empty:
            return
        
        mask = (df["user_id"] == user_id) & (df["event_id"] == event_id)
        if mask.any():
            df.loc[mask, "google_calendar_id"] = google_calendar_id
            df.loc[mask, "updated_at"] = datetime.now().isoformat()
            self.db.create_table("calendar_events", df, mode="overwrite")
    
    # Google Calendar OAuth Methods
    def save_google_credentials(self, user_id: str, credentials: Dict[str, Any]):
        """Save Google OAuth credentials for a user."""
        record = {
            "user_id": user_id,
            "credentials": json.dumps(credentials),
            "updated_at": datetime.now().isoformat()
        }
        
        self._ensure_table_exists("google_credentials", record)
        
        try:
            table = self.db.open_table("google_credentials")
            df = table.to_pandas()
        except:
            df = pd.DataFrame()
        
        # Remove existing entry for this user if exists
        if not df.empty:
            df = df[df["user_id"] != user_id]
        
        new_df = pd.DataFrame([record])
        if not df.empty:
            df = pd.concat([df, new_df], ignore_index=True)
            self.db.create_table("google_credentials", df, mode="overwrite")
        else:
            self.db.create_table("google_credentials", new_df, mode="overwrite")
    
    def get_google_credentials(self, user_id: str) -> Optional[Dict[str, Any]]:
        """Get Google OAuth credentials for a user."""
        try:
            table = self.db.open_table("google_credentials")
            df = table.to_pandas()
        except:
            return None
        
        if df.empty:
            return None
        
        df = df[df["user_id"] == user_id]
        if df.empty:
            return None
        
        row = df.iloc[0]
        try:
            return json.loads(row["credentials"])
        except (json.JSONDecodeError, TypeError):
            return None