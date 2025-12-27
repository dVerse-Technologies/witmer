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
