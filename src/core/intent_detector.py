"""Intent detection and zone mapping system."""
import re
from typing import Dict, List, Optional, Tuple, Any
from openai import OpenAI
from src.config.config import Config
from src.storage.excel_reader import ExcelReader

class IntentDetector:
    """Detects user intent and maps to appropriate zone."""
    
    def __init__(self, excel_reader: ExcelReader):
        """
        Initialize intent detector.
        
        Args:
            excel_reader: ExcelReader instance for accessing intent data
        """
        self.excel_reader = excel_reader
        self.openai_client = OpenAI(api_key=Config.OPENAI_API_KEY)
        self.intents_data = None
        self._load_intents()
    
    def _load_intents(self):
        """Load intents and responses from Excel file."""
        self.intents_data = self.excel_reader.get_intents_and_responses()
    
    def detect_intent(self, user_input: str, chat_history: List[Dict] = None) -> Dict[str, Any]:
        """
        Detect user intent and determine zone mapping.
        
        Args:
            user_input: User's message
            chat_history: Previous conversation messages
        
        Returns:
            Dictionary with intent_id, zone, confidence, and detected keywords
        """
        if chat_history is None:
            chat_history = []
        
        # Safety check first
        safety_result = self._check_safety(user_input)
        if safety_result["is_safety_concern"]:
            return {
                "intent_id": "SAFETY",
                "zone": None,
                "confidence": 1.0,
                "keywords": safety_result["keywords"],
                "safety_concern": True
            }
        
        # Analyze mood
        mood = self._analyze_mood(user_input, chat_history)
        
        # Use LLM to predict intent ID
        intent_id = self._predict_intent_id(user_input, chat_history)
        
        # Map intent to zone
        zone = self._map_intent_to_zone(intent_id, user_input)
        
        # Extract relevant keywords
        keywords = self._extract_keywords(user_input, zone)
        
        return {
            "intent_id": intent_id,
            "zone": zone,
            "confidence": 0.85,  # Can be enhanced with confidence scoring
            "keywords": keywords,
            "mood": mood,
            "safety_concern": False
        }
    
    def _check_safety(self, user_input: str) -> Dict[str, Any]:
        """
        Check for safety concerns in user input.
        
        Args:
            user_input: User's message
        
        Returns:
            Dictionary with safety check results
        """
        user_lower = user_input.lower()
        detected_keywords = []
        
        for keyword in Config.SAFETY_KEYWORDS:
            if keyword.lower() in user_lower:
                detected_keywords.append(keyword)
        
        return {
            "is_safety_concern": len(detected_keywords) > 0,
            "keywords": detected_keywords
        }
    
    def _analyze_mood(self, user_input: str, chat_history: List[Dict] = None) -> str:
        """
        Analyze user's emotional state/mood.
        
        Args:
            user_input: User's message
            chat_history: Previous conversation messages
        
        Returns:
            Mood classification (e.g., "stressed", "frustrated", "motivated", "neutral")
        """
        if not Config.OPENAI_API_KEY:
            # Simple keyword-based mood detection if no API key
            user_lower = user_input.lower()
            if any(word in user_lower for word in ["stressed", "overwhelmed", "pressure", "anxious"]):
                return "stressed"
            elif any(word in user_lower for word in ["frustrated", "stuck", "blocked", "difficult"]):
                return "frustrated"
            elif any(word in user_lower for word in ["excited", "motivated", "ready", "energized"]):
                return "motivated"
            else:
                return "neutral"
        
        # Use LLM for more sophisticated mood analysis
        try:
            context = ""
            if chat_history:
                recent_history = chat_history[-5:]  # Last 5 messages
                context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                    for msg in recent_history])
            
            prompt = f"""Analyze the emotional state/mood of the user based on their message and recent conversation history.

User's current message: "{user_input}"
Recent conversation: {context if context else "None"}

Classify the mood as one of: stressed, frustrated, anxious, motivated, excited, neutral, positive, negative, overwhelmed, calm

Respond with only the mood classification word, nothing else."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=10
            )
            
            mood = response.choices[0].message.content.strip().lower()
            return mood
        except Exception as e:
            print(f"Error in mood analysis: {e}")
            return "neutral"
    
    def _predict_intent_id(self, user_input: str, chat_history: List[Dict] = None) -> str:
        """
        Use LLM to predict the intent ID from the available intents.
        
        Args:
            user_input: User's message
            chat_history: Previous conversation messages
        
        Returns:
            Intent ID string
        """
        if not self.intents_data:
            return "INT001"  # Default intent
        
        if not Config.OPENAI_API_KEY:
            # Fallback to keyword matching
            return self._keyword_based_intent_detection(user_input)
        
        try:
            # Build intent list for LLM
            intent_list = "\n".join([
                f"- {intent.get('intent_id', '')}: {intent.get('intent_name', '')} (Zone: {intent.get('zone', '')})"
                for intent in self.intents_data[:20]  # Limit to first 20 for prompt size
            ])
            
            context = ""
            if chat_history:
                recent_history = chat_history[-3:]
                context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                    for msg in recent_history])
            
            prompt = f"""Based on the user's message and conversation context, predict the most appropriate intent ID.

Available Intents:
{intent_list}

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}

Respond with only the intent ID (e.g., INT001), nothing else."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=20
            )
            
            intent_id = response.choices[0].message.content.strip()
            
            # Validate intent_id exists
            valid_intent_ids = [intent.get('intent_id', '') for intent in self.intents_data]
            if intent_id in valid_intent_ids:
                return intent_id
            else:
                return self._keyword_based_intent_detection(user_input)
        except Exception as e:
            print(f"Error in intent prediction: {e}")
            return self._keyword_based_intent_detection(user_input)
    
    def _keyword_based_intent_detection(self, user_input: str) -> str:
        """Fallback keyword-based intent detection."""
        user_lower = user_input.lower()
        
        # Check each intent's keywords
        for intent in self.intents_data:
            intent_name = intent.get('intent_name', '').lower()
            zone = intent.get('zone', '').lower()
            
            # Check zone keywords
            zone_keywords = Config.ZONES.get(zone, {}).get('keywords', [])
            for keyword in zone_keywords:
                if keyword.replace('_', ' ') in user_lower:
                    return intent.get('intent_id', 'INT001')
            
            # Check intent name in input
            if intent_name.replace(' ', '') in user_lower.replace(' ', ''):
                return intent.get('intent_id', 'INT001')
        
        # Default to first intent
        return self.intents_data[0].get('intent_id', 'INT001') if self.intents_data else 'INT001'
    
    def _map_intent_to_zone(self, intent_id: str, user_input: str) -> Optional[str]:
        """
        Map intent ID to zone.
        
        Args:
            intent_id: Detected intent ID
            user_input: User's message for additional context
        
        Returns:
            Zone name (resilience, creativity, focus, synergy) or None
        """
        # Find intent in data
        for intent in self.intents_data:
            if intent.get('intent_id') == intent_id:
                return intent.get('zone', 'resilience')
        
        # Fallback: analyze user input for zone keywords
        user_lower = user_input.lower()
        for zone_name, zone_data in Config.ZONES.items():
            for keyword in zone_data['keywords']:
                if keyword.replace('_', ' ') in user_lower:
                    return zone_name
        
        return 'resilience'  # Default zone
    
    def _extract_keywords(self, user_input: str, zone: Optional[str]) -> List[str]:
        """
        Extract relevant keywords from user input.
        
        Args:
            user_input: User's message
            zone: Detected zone
        
        Returns:
            List of extracted keywords
        """
        keywords = []
        
        if zone and zone in Config.ZONES:
            zone_keywords = Config.ZONES[zone]['keywords']
            user_lower = user_input.lower()
            for keyword in zone_keywords:
                if keyword.replace('_', ' ') in user_lower:
                    keywords.append(keyword)
        
        return keywords

