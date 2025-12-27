"""Main chatbot orchestrator that coordinates all components."""
from typing import Dict, List, Optional, Any
from src.core.intent_detector import IntentDetector
from src.core.response_selector import ResponseSelector
from src.core.context_memory import ContextMemory
from src.core.safety_monitor import SafetyMonitor
from src.storage.excel_reader import ExcelReader
from src.config.config import Config

class Chatbot:
    """Main chatbot class that orchestrates intent detection, response selection, and context management."""
    
    def __init__(self, user_id: str = "default"):
        """
        Initialize chatbot.
        
        Args:
            user_id: Unique identifier for the user
        """
        self.user_id = user_id
        
        # Initialize components
        self.excel_reader = ExcelReader(Config.EXCEL_FILE_PATH)
        self.intent_detector = IntentDetector(self.excel_reader)
        self.response_selector = ResponseSelector(self.excel_reader)
        self.context_memory = ContextMemory(user_id)
        self.safety_monitor = SafetyMonitor()
    
    def process_message(self, user_input: str) -> Dict[str, Any]:
        """
        Process user message and generate response.
        
        Args:
            user_input: User's message
        
        Returns:
            Dictionary with response and metadata
        """
        # Get conversation history
        chat_history = self.context_memory.get_recent_history()
        
        # Safety check first
        safety_result = self.safety_monitor.check_safety(user_input)
        
        if safety_result["is_safety_concern"]:
            # Handle safety concern
            self.context_memory.add_message(
                role="user",
                content=user_input,
                metadata={"safety_concern": True, "severity": safety_result["severity"]}
            )
            
            return {
                "response": safety_result["response_message"],
                "intent_id": "SAFETY",
                "zone": None,
                "mood": "concerned",
                "safety_concern": True,
                "safety_resources": safety_result["resources"],
                "link_type": None,
                "link_url": None,
                "zone_activation": None
            }
        
        # Detect intent and zone
        intent_result = self.intent_detector.detect_intent(user_input, chat_history)
        
        # Get user message count for conversation stage tracking
        user_message_count = len([msg for msg in chat_history if msg.get('role') == 'user'])
        
        # Select response
        response_result = self.response_selector.select_response(
            intent_id=intent_result["intent_id"],
            zone=intent_result["zone"],
            user_input=user_input,
            chat_history=chat_history,
            mood=intent_result.get("mood", "neutral")
        )
        
        # Save user message to memory
        self.context_memory.add_message(
            role="user",
            content=user_input,
            metadata={
                "intent_id": intent_result["intent_id"],
                "zone": intent_result["zone"],
                "mood": intent_result.get("mood", "neutral"),
                "keywords": intent_result.get("keywords", [])
            }
        )
        
        # Save assistant response to memory
        self.context_memory.add_message(
            role="assistant",
            content=response_result["response"],
            metadata={
                "intent_id": intent_result["intent_id"],
                "zone": intent_result["zone"],
                "variation_number": response_result["variation_number"]
            }
        )
        
        # Update user profile with zone preferences
        if intent_result["zone"]:
            zone_prefs = self.context_memory.get_zone_preferences()
            self.context_memory.update_user_profile("zone_preferences", zone_prefs)
        
        # Build complete response
        return {
            "response": response_result["response"],
            "intent_id": intent_result["intent_id"],
            "zone": intent_result["zone"],
            "mood": intent_result.get("mood", "neutral"),
            "safety_concern": False,
            "safety_resources": None,
            "link_type": response_result["link_type"],
            "link_url": response_result["link_url"],
            "zone_activation": response_result["zone_activation"],
            "variation_number": response_result["variation_number"],
            "keywords": intent_result.get("keywords", [])
        }
    
    def get_conversation_history(self, limit: Optional[int] = None) -> List[Dict]:
        """
        Get conversation history.
        
        Args:
            limit: Optional limit on number of messages
        
        Returns:
            List of conversation messages
        """
        if limit:
            return self.context_memory.get_recent_history(limit)
        return self.context_memory.get_full_history()
    
    def clear_history(self):
        """Clear conversation history."""
        self.context_memory.clear_history()
    
    def get_user_profile(self) -> Dict:
        """Get user profile information."""
        return self.context_memory.get_user_profile()
    
    def get_zone_preferences(self) -> Dict[str, int]:
        """Get user's zone usage preferences."""
        return self.context_memory.get_zone_preferences()

