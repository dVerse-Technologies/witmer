"""Context memory system for maintaining conversation history using LanceDB."""
from typing import List, Dict, Optional, Any
from datetime import datetime
import uuid
from src.storage.lancedb_storage import LanceDBStorage
from src.config.config import Config

class ContextMemory:
    """Manages conversation context and history using LanceDB."""
    
    def __init__(self, user_id: str = "default", max_history: int = None):
        """
        Initialize context memory.
        
        Args:
            user_id: Unique identifier for the user
            max_history: Maximum number of messages to keep (defaults to Config.MAX_CONTEXT_HISTORY)
        """
        self.user_id = user_id
        self.max_history = max_history or Config.MAX_CONTEXT_HISTORY
        self.storage = LanceDBStorage(Config.LANCEDB_PATH)
        self._load_memory()
    
    def _load_memory(self):
        """Load conversation history from LanceDB."""
        # History is loaded on-demand, not stored in memory
        pass
    
    def add_message(self, role: str, content: str, metadata: Dict = None):
        """
        Add a message to conversation history.
        
        Args:
            role: Message role ('user' or 'assistant')
            content: Message content
            metadata: Optional metadata (intent_id, zone, mood, etc.)
        """
        message_id = str(uuid.uuid4())
        timestamp = datetime.now().isoformat()
        
        self.storage.add_message(
            user_id=self.user_id,
            message_id=message_id,
            role=role,
            content=content,
            metadata=metadata or {},
            timestamp=timestamp
        )
        
        # Enforce max_history by getting messages and keeping only recent ones
        all_messages = self.storage.get_messages(self.user_id, limit=None)
        if len(all_messages) > self.max_history:
            # Keep only the most recent messages
            recent_messages = all_messages[-self.max_history:]
            # Clear all and re-add recent ones
            self.storage.clear_messages(self.user_id)
            for msg in recent_messages:
                msg_id = str(uuid.uuid4())
                self.storage.add_message(
                    user_id=self.user_id,
                    message_id=msg_id,
                    role=msg["role"],
                    content=msg["content"],
                    metadata=msg.get("metadata", {}),
                    timestamp=msg["timestamp"]
                )
    
    def get_recent_history(self, n: int = None) -> List[Dict]:
        """
        Get recent conversation history.
        
        Args:
            n: Number of recent messages to return (defaults to max_history)
        
        Returns:
            List of recent messages
        """
        n = n or self.max_history
        messages = self.storage.get_messages(self.user_id, limit=n, order_by="desc")
        # Reverse to get chronological order (oldest first)
        return list(reversed(messages))
    
    def get_full_history(self) -> List[Dict]:
        """Get full conversation history."""
        messages = self.storage.get_messages(self.user_id, limit=None, order_by="desc")
        # Reverse to get chronological order (oldest first)
        return list(reversed(messages))
    
    def update_user_profile(self, key: str, value: Any):
        """
        Update user profile information.
        
        Args:
            key: Profile key
            value: Profile value
        """
        self.storage.update_profile(self.user_id, key, value)
    
    def get_user_profile(self) -> Dict:
        """Get user profile."""
        return self.storage.get_profile(self.user_id)
    
    def get_context_summary(self) -> str:
        """
        Generate a summary of conversation context for LLM.
        
        Returns:
            Context summary string
        """
        messages = self.get_recent_history(10)
        if not messages:
            return "No previous conversation history."
        
        summary_parts = []
        for msg in messages:
            role = msg.get('role', 'unknown')
            content = msg.get('content', '')
            metadata = msg.get('metadata', {})
            
            summary = f"{role}: {content}"
            if metadata:
                intent = metadata.get('intent_id', '')
                zone = metadata.get('zone', '')
                if intent or zone:
                    summary += f" [Intent: {intent}, Zone: {zone}]"
            
            summary_parts.append(summary)
        
        return "\n".join(summary_parts)
    
    def clear_history(self):
        """Clear conversation history."""
        self.storage.clear_messages(self.user_id)
    
    def get_zone_preferences(self) -> Dict[str, int]:
        """
        Analyze conversation history to determine user's zone preferences.
        
        Returns:
            Dictionary with zone usage counts
        """
        zone_counts = {
            'resilience': 0,
            'creativity': 0,
            'focus': 0,
            'synergy': 0
        }
        
        messages = self.storage.get_messages(self.user_id, limit=None)
        for msg in messages:
            metadata = msg.get('metadata', {})
            zone = metadata.get('zone')
            if zone and zone in zone_counts:
                zone_counts[zone] += 1
        
        return zone_counts
