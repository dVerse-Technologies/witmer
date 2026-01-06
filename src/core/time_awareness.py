"""Time awareness and proactive nudge system using JSON storage."""
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from src.storage.json_storage import JSONStorage
from src.config.config import Config
import uuid

class TimeAwareness:
    """Manages time-aware features and proactive nudges using JSON storage."""
    
    def __init__(self, user_id: str = "default"):
        """
        Initialize time awareness system.
        
        Args:
            user_id: Unique identifier for the user
        """
        self.user_id = user_id
        self.storage = JSONStorage(Config.JSON_STORAGE_PATH)
    
    def get_time_context(self) -> Dict[str, Any]:
        """
        Get current time context for the user.
        
        Returns:
            Dictionary with time-related information
        """
        now = datetime.now()
        hour = now.hour
        day_of_week = now.weekday()  # 0 = Monday, 6 = Sunday
        
        # Determine time of day
        if 5 <= hour < 12:
            time_period = "morning"
        elif 12 <= hour < 17:
            time_period = "afternoon"
        elif 17 <= hour < 21:
            time_period = "evening"
        else:
            time_period = "night"
        
        # Determine if weekday or weekend
        is_weekend = day_of_week >= 5
        
        return {
            "current_time": now.isoformat(),
            "hour": hour,
            "day_of_week": day_of_week,
            "time_period": time_period,
            "is_weekend": is_weekend,
            "is_work_hours": 9 <= hour < 17 and not is_weekend
        }
    
    def check_pending_nudges(self) -> List[Dict]:
        """
        Check for nudges that should be sent now.
        
        Returns:
            List of nudges that are due
        """
        now = datetime.now()
        all_nudges = self.storage.get_nudges(self.user_id, status="pending")
        due_nudges = []
        
        for nudge in all_nudges:
            scheduled_time = datetime.fromisoformat(nudge.get('scheduled_time', ''))
            if scheduled_time <= now:
                due_nudges.append(nudge)
        
        return due_nudges
    
    def create_nudge(
        self,
        message: str,
        scheduled_time: datetime,
        nudge_type: str = "reminder",
        zone: Optional[str] = None,
        link_url: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Create a proactive nudge.
        
        Args:
            message: Nudge message
            scheduled_time: When to send the nudge
            nudge_type: Type of nudge (reminder, check_in, encouragement, etc.)
            zone: Associated zone
            link_url: Optional link to include
        
        Returns:
            Created nudge dictionary
        """
        nudge_id = f"nudge_{uuid.uuid4()}"
        
        self.storage.add_nudge(
            user_id=self.user_id,
            nudge_id=nudge_id,
            message=message,
            scheduled_time=scheduled_time.isoformat(),
            nudge_type=nudge_type,
            zone=zone,
            link_url=link_url
        )
        
        nudge = {
            "id": nudge_id,
            "message": message,
            "scheduled_time": scheduled_time.isoformat(),
            "nudge_type": nudge_type,
            "zone": zone,
            "link_url": link_url,
            "status": "pending",
            "created_at": datetime.now().isoformat()
        }
        
        return nudge
    
    def create_smart_nudge(
        self,
        zone: str,
        context: Dict = None
    ) -> Dict[str, Any]:
        """
        Create a smart nudge based on zone and context.
        
        Args:
            zone: Zone to create nudge for
            context: Optional context information
        
        Returns:
            Created nudge dictionary
        """
        if zone not in Config.ZONES:
            return None
        
        zone_data = Config.ZONES[zone]
        time_context = self.get_time_context()
        
        # Determine best time for nudge based on zone and time context
        now = datetime.now()
        
        if zone == "focus" and time_context["is_work_hours"]:
            # Focus zone: suggest during work hours
            scheduled_time = now + timedelta(hours=2)
            message = f"Ready to enhance your focus? The {zone_data['name']} can help you achieve deep work and flow state."
        elif zone == "resilience" and time_context["time_period"] == "evening":
            # Resilience zone: suggest in evening for stress reflection
            scheduled_time = now + timedelta(hours=1)
            message = f"Take a moment for yourself. The {zone_data['name']} offers tools to manage stress and build resilience."
        elif zone == "creativity" and time_context["time_period"] == "morning":
            # Creativity zone: suggest in morning for fresh ideas
            scheduled_time = now + timedelta(hours=1)
            message = f"Start your day with creativity! The {zone_data['name']} can help spark breakthrough ideas."
        elif zone == "synergy":
            # Synergy zone: suggest during work hours
            scheduled_time = now + timedelta(hours=3)
            message = f"Strengthen your team collaboration. The {zone_data['name']} offers tools for better communication and trust."
        else:
            scheduled_time = now + timedelta(hours=2)
            message = f"Explore the {zone_data['name']} to enhance your capabilities in {zone_data['scenario']}."
        
        link_url = f"{Config.MIND_GYM_BASE_URL}/zone/{zone}"
        
        return self.create_nudge(
            message=message,
            scheduled_time=scheduled_time,
            nudge_type="zone_suggestion",
            zone=zone,
            link_url=link_url
        )
    
    def mark_nudge_sent(self, nudge_id: str):
        """
        Mark a nudge as sent.
        
        Args:
            nudge_id: ID of the nudge to mark as sent
        """
        self.storage.update_nudge_status(self.user_id, nudge_id, "sent")
    
    def get_pending_nudges(self) -> List[Dict]:
        """Get all pending nudges."""
        return self.storage.get_nudges(self.user_id, status="pending")
    
    def get_time_based_suggestion(self, zone_preferences: Dict[str, int] = None) -> Optional[Dict[str, str]]:
        """
        Get time-based zone suggestion.
        
        Args:
            zone_preferences: User's zone usage preferences
        
        Returns:
            Suggestion dictionary or None
        """
        time_context = self.get_time_context()
        
        # Suggest zones based on time of day
        if time_context["time_period"] == "morning":
            suggested_zone = "creativity"  # Morning is good for creative work
            message = "Good morning! This is a great time for creative thinking and fresh ideas."
        elif time_context["time_period"] == "afternoon" and time_context["is_work_hours"]:
            suggested_zone = "focus"  # Afternoon work hours for deep focus
            message = "Afternoon is perfect for deep work and maintaining focus."
        elif time_context["time_period"] == "evening":
            suggested_zone = "resilience"  # Evening for stress reflection
            message = "Evening is a good time to reflect and build resilience."
        else:
            return None
        
        if suggested_zone in Config.ZONES:
            return {
                "zone": suggested_zone,
                "zone_name": Config.ZONES[suggested_zone]['name'],
                "message": message,
                "link_url": f"{Config.MIND_GYM_BASE_URL}/zone/{suggested_zone}"
            }
        
        return None
