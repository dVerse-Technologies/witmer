"""Safety monitoring system for detecting safety concerns."""
from typing import Dict, List, Any
from src.config.config import Config

class SafetyMonitor:
    """Monitors user input for safety concerns and provides resources."""
    
    def __init__(self):
        """Initialize safety monitor."""
        self.safety_keywords = Config.SAFETY_KEYWORDS
        self.safety_resources = self._load_safety_resources()
    
    def _load_safety_resources(self) -> Dict[str, Any]:
        """Load safety resources and helplines."""
        return {
            "crisis_text_line": {
                "name": "Crisis Text Line",
                "phone": "Text HOME to 741741",
                "url": "https://www.crisistextline.org/",
                "available": "24/7"
            },
            "national_suicide_prevention": {
                "name": "National Suicide Prevention Lifeline",
                "phone": "988",
                "url": "https://988lifeline.org/",
                "available": "24/7"
            },
            "mental_health_america": {
                "name": "Mental Health America",
                "url": "https://www.mhanational.org/",
                "description": "Resources and information about mental health"
            },
            "immediate_help": {
                "name": "Emergency Services",
                "phone": "911",
                "description": "For immediate emergencies"
            }
        }
    
    def check_safety(self, user_input: str) -> Dict[str, Any]:
        """
        Check user input for safety concerns.
        
        Args:
            user_input: User's message
        
        Returns:
            Dictionary with safety check results and resources
        """
        user_lower = user_input.lower()
        detected_keywords = []
        severity = "low"
        
        # Check for safety keywords
        for keyword in self.safety_keywords:
            if keyword.lower() in user_lower:
                detected_keywords.append(keyword)
        
        # Determine severity
        high_severity_keywords = ["suicide", "kill myself", "end my life", "self harm"]
        if any(keyword in user_lower for keyword in high_severity_keywords):
            severity = "high"
        elif detected_keywords:
            severity = "medium"
        
        is_concern = len(detected_keywords) > 0
        
        return {
            "is_safety_concern": is_concern,
            "severity": severity,
            "detected_keywords": detected_keywords,
            "resources": self._get_resources(severity) if is_concern else None,
            "response_message": self._generate_safety_response(severity) if is_concern else None
        }
    
    def _get_resources(self, severity: str) -> List[Dict]:
        """
        Get appropriate safety resources based on severity.
        
        Args:
            severity: Severity level (high, medium, low)
        
        Returns:
            List of resource dictionaries
        """
        if severity == "high":
            return [
                self.safety_resources["national_suicide_prevention"],
                self.safety_resources["immediate_help"],
                self.safety_resources["crisis_text_line"]
            ]
        elif severity == "medium":
            return [
                self.safety_resources["crisis_text_line"],
                self.safety_resources["mental_health_america"]
            ]
        else:
            return [
                self.safety_resources["mental_health_america"]
            ]
    
    def _generate_safety_response(self, severity: str) -> str:
        """
        Generate appropriate safety response message.
        
        Args:
            severity: Severity level
        
        Returns:
            Safety response message
        """
        if severity == "high":
            return """I'm concerned about what you've shared. Your safety is important, and there are people who can help right now.

Please reach out to:
- National Suicide Prevention Lifeline: 988 (available 24/7)
- Crisis Text Line: Text HOME to 741741
- Emergency Services: 911 (for immediate emergencies)

You don't have to go through this alone. Professional help is available and can make a difference."""
        
        elif severity == "medium":
            return """I notice you might be going through a difficult time. It's okay to ask for help, and there are resources available to support you.

Consider reaching out to:
- Crisis Text Line: Text HOME to 741741 (available 24/7)
- Mental Health America: https://www.mhanational.org/

Remember, seeking help is a sign of strength, not weakness."""
        
        else:
            return """I'm here to listen and support you. If you're struggling, know that there are resources available to help.

You can find support and information at Mental Health America: https://www.mhanational.org/

If you need immediate support, the Crisis Text Line is available 24/7: Text HOME to 741741"""

