"""Response selection system with 6 variations based on context."""
from typing import Dict, List, Optional, Any
from src.storage.excel_reader import ExcelReader
from src.config.config import Config
import random

class ResponseSelector:
    """Selects the best response variation based on context and chat history."""
    
    def __init__(self, excel_reader: ExcelReader):
        """
        Initialize response selector.
        
        Args:
            excel_reader: ExcelReader instance
        """
        self.excel_reader = excel_reader
        self.intents_data = None
        self._load_intents()
    
    def _load_intents(self):
        """Load intents and responses from Excel file."""
        self.intents_data = self.excel_reader.get_intents_and_responses()
    
    def select_response(
        self, 
        intent_id: str, 
        zone: Optional[str],
        user_input: str,
        chat_history: List[Dict] = None,
        mood: str = "neutral"
    ) -> Dict[str, Any]:
        """
        Select the best response variation (1-6) based on context.
        
        Args:
            intent_id: Detected intent ID
            zone: Detected zone
            user_input: User's message
            chat_history: Previous conversation messages
            mood: Detected mood
        
        Returns:
            Dictionary with selected response, link suggestion, and zone activation
        """
        if chat_history is None:
            chat_history = []
        
        # Count user messages (only user role, not assistant)
        user_message_count = len([msg for msg in chat_history if msg.get('role') == 'user'])
        
        # Find intent data
        intent_data = None
        for intent in self.intents_data:
            if intent.get('intent_id') == intent_id:
                intent_data = intent
                break
        
        if not intent_data:
            # Default response if intent not found
            return self._get_default_response(zone, user_message_count)
        
        # Select response variation (1-6) based on context
        variation_num = self._choose_variation(user_input, chat_history, mood, intent_data)
        
        # Get the selected variation
        response_key = f"response_variation_{variation_num}"
        response_text = intent_data.get(response_key, intent_data.get('response_variation_1', 
            "I'm here to help you. Let's work through this together."))
        
        # Check if we should ask for permission to share link
        min_conversations = Config.MIN_CONVERSATIONS_BEFORE_LINK
        
        # Check if user already gave permission
        user_gave_permission = self._check_user_permission(chat_history)
        
        # Get link suggestion
        link_type = intent_data.get('suggested_link_type', 'mind_gym')
        link_url = self._get_link_url(zone, link_type)
        
        # Build response based on conversation stage
        if user_message_count < min_conversations:
            # Initial diagnostic phase - no link, ask questions, give motivation
            full_response = self._build_diagnostic_response(response_text, zone, user_input, mood, user_message_count)
            link_url = None  # Don't provide link yet
            link_type = None
        elif user_message_count == min_conversations and not user_gave_permission:
            # Time to ask for permission
            full_response = self._build_permission_request_response(response_text, zone, link_url, link_type)
            link_url = None  # Don't provide link until permission given
            link_type = None
        elif user_gave_permission:
            # User gave permission - provide link
            full_response = self._build_encouraging_response(response_text, link_url, link_type, zone)
        else:
            # Waiting for permission but user hasn't responded yet
            full_response = response_text  # Just the base response, no link
        
        return {
            "response": full_response,
            "variation_number": variation_num,
            "link_type": link_type,
            "link_url": link_url,
            "zone_activation": self._get_zone_activation_suggestion(zone),
            "intent_id": intent_id,
            "conversation_stage": "diagnostic" if user_message_count < min_conversations else "permission_requested" if not user_gave_permission else "link_provided"
        }
    
    def _choose_variation(
        self, 
        user_input: str, 
        chat_history: List[Dict],
        mood: str,
        intent_data: Dict
    ) -> int:
        """
        Choose response variation (1-6) based on context.
        
        Selection criteria:
        1. Mood-based selection
        2. Conversation history patterns
        3. User input sentiment
        4. Previous responses used
        
        Returns:
            Variation number (1-6)
        """
        # Analyze conversation patterns
        is_first_interaction = len(chat_history) == 0
        has_previous_zone_mentions = self._has_zone_mentions(chat_history)
        user_sentiment = self._analyze_sentiment(user_input)
        
        # Variation selection logic
        if is_first_interaction:
            # First interaction: use variation 1 or 2 (welcoming)
            return random.choice([1, 2])
        
        elif mood in ["stressed", "anxious", "overwhelmed"]:
            # High stress: use variation 3 or 4 (supportive)
            return random.choice([3, 4])
        
        elif mood in ["frustrated", "negative"]:
            # Frustration: use variation 5 (encouraging)
            return 5
        
        elif mood in ["motivated", "excited", "positive"]:
            # Positive mood: use variation 6 (energizing)
            return 6
        
        elif has_previous_zone_mentions:
            # Continuing conversation: use variation 2 or 3 (building on previous)
            return random.choice([2, 3])
        
        elif user_sentiment == "positive":
            # Positive sentiment: use variation 1 or 6
            return random.choice([1, 6])
        
        else:
            # Default: use variation 1, 2, or 4
            return random.choice([1, 2, 4])
    
    def _has_zone_mentions(self, chat_history: List[Dict]) -> bool:
        """Check if previous messages mentioned zones."""
        if not chat_history:
            return False
        
        zone_keywords = []
        for zone_data in Config.ZONES.values():
            zone_keywords.extend(zone_data['keywords'])
        
        for msg in chat_history:
            content = msg.get('content', '').lower()
            for keyword in zone_keywords:
                if keyword.replace('_', ' ') in content:
                    return True
        
        return False
    
    def _analyze_sentiment(self, user_input: str) -> str:
        """Simple sentiment analysis."""
        positive_words = ["good", "great", "excellent", "happy", "excited", "love", "amazing", "wonderful"]
        negative_words = ["bad", "terrible", "hate", "awful", "worst", "difficult", "hard", "struggling"]
        
        user_lower = user_input.lower()
        positive_count = sum(1 for word in positive_words if word in user_lower)
        negative_count = sum(1 for word in negative_words if word in user_lower)
        
        if positive_count > negative_count:
            return "positive"
        elif negative_count > positive_count:
            return "negative"
        else:
            return "neutral"
    
    def _build_diagnostic_response(
        self, 
        base_response: str,
        zone: Optional[str],
        user_input: str,
        mood: str,
        message_count: int
    ) -> str:
        """
        Build diagnostic response for initial conversations.
        Focuses on understanding user perspective, asking questions, and providing motivation.
        
        Args:
            base_response: Base response text
            zone: Detected zone
            user_input: User's message
            mood: Detected mood
            message_count: Current message count
        
        Returns:
            Diagnostic response with questions and motivation
        """
        response = base_response
        
        # Add motivational messages
        motivational_messages = [
            "Remember, you're taking a positive step by reaching out. That shows strength.",
            "It's completely normal to face challenges. What matters is how we navigate through them.",
            "Every challenge is an opportunity to grow and learn more about yourself.",
            "You have the capacity to overcome this. Let's explore how together."
        ]
        
        if message_count == 0:
            # First response - very motivational and welcoming
            response += f"\n\n{motivational_messages[0]} I'd love to understand more about what you're experiencing."
        elif message_count == 1:
            # Second response - continue understanding
            response += f"\n\n{motivational_messages[1]} Can you tell me more about how this is affecting you?"
        elif message_count == 2:
            # Third response - dig deeper
            response += f"\n\n{motivational_messages[2]} What thoughts or feelings come up when you think about this?"
        
        # Add diagnostic questions based on zone and mood
        if zone:
            diagnostic_questions = {
                "resilience": [
                    "How do you typically handle pressure or stress?",
                    "What helps you feel more resilient during tough times?",
                    "Have you noticed any patterns in how stress affects you?"
                ],
                "creativity": [
                    "What kind of creative challenges are you facing?",
                    "When do you feel most creative or inspired?",
                    "What blocks your creative thinking?"
                ],
                "focus": [
                    "What types of distractions affect you most?",
                    "When do you find it easiest to concentrate?",
                    "How does lack of focus impact your work or life?"
                ],
                "synergy": [
                    "What communication challenges are you experiencing?",
                    "How do you feel about your team dynamics?",
                    "What would ideal collaboration look like for you?"
                ]
            }
            
            questions = diagnostic_questions.get(zone, [])
            if questions and message_count < len(questions):
                response += f"\n\n{questions[message_count]}"
        
        return response
    
    def _build_permission_request_response(
        self,
        base_response: str,
        zone: Optional[str],
        link_url: str,
        link_type: str
    ) -> str:
        """
        Build response that asks user permission before sharing link.
        
        Args:
            base_response: Base response text
            zone: Detected zone
            link_url: URL to suggest
            link_type: Type of link
        
        Returns:
            Response asking for permission
        """
        response = base_response
        
        # Add zone context
        if zone and zone in Config.ZONES:
            zone_name = Config.ZONES[zone]['name']
            response += f"\n\nBased on our conversation, I think the **{zone_name}** could be really helpful for you."
        
        # Ask for permission
        link_name = "Mind Gym" if link_type == "mind_gym" else "Mind-N App"
        response += f"\n\nI have a {link_name} link that might offer some valuable resources for you. Would you like me to share it?"
        response += "\n\nJust let me know if you'd like the link, or if you'd prefer to continue our conversation first."
        
        return response
    
    def _check_user_permission(self, chat_history: List[Dict]) -> bool:
        """
        Check if user has given permission to share the link.
        
        Args:
            chat_history: Previous conversation messages
        
        Returns:
            True if user gave permission, False otherwise
        """
        if not chat_history:
            return False
        
        # Check recent messages for permission keywords
        permission_keywords = ["yes", "okay", "ok", "sure", "please", "share", "send", "give", "i'd like", "i want", "go ahead"]
        rejection_keywords = ["no", "not", "don't", "later", "wait", "not now"]
        
        # Check last few user messages
        recent_user_messages = [msg.get('content', '').lower() for msg in chat_history[-5:] if msg.get('role') == 'user']
        
        for msg in recent_user_messages:
            # Check for rejection first
            if any(keyword in msg for keyword in rejection_keywords):
                return False
            # Check for permission
            if any(keyword in msg for keyword in permission_keywords):
                return True
        
        return False
    
    def _build_encouraging_response(
        self, 
        base_response: str, 
        link_url: str, 
        link_type: str,
        zone: Optional[str]
    ) -> str:
        """
        Build full encouraging response with link suggestion.
        
        Args:
            base_response: Base response text
            link_url: URL to suggest
            link_type: Type of link (mind_gym or mind_n_app)
            zone: Detected zone
        
        Returns:
            Complete response string
        """
        response = base_response
        
        # Add zone activation suggestion if zone is detected
        if zone and zone in Config.ZONES:
            zone_name = Config.ZONES[zone]['name']
            response += f"\n\nGreat! The **{zone_name}** might be perfect for you right now."
            response += " It's designed to help with exactly the kind of challenges you're facing."
        
        # Add link suggestion
        link_name = "Mind Gym" if link_type == "mind_gym" else "Mind-N App"
        response += f"\n\nHere's the {link_name} link: {link_url}"
        response += "\n\nI hope this helps you on your journey. Feel free to come back if you want to continue our conversation!"
        
        return response
    
    def _get_link_url(self, zone: Optional[str], link_type: str) -> str:
        """
        Generate appropriate link URL.
        
        Args:
            zone: Detected zone
            link_type: Type of link (mind_gym or mind_n_app)
        
        Returns:
            URL string
        """
        base_url = Config.MIND_GYM_BASE_URL if link_type == "mind_gym" else Config.MIND_N_APP_BASE_URL
        
        if zone:
            return f"{base_url}/zone/{zone}"
        else:
            return base_url
    
    def _get_zone_activation_suggestion(self, zone: Optional[str]) -> Dict[str, str]:
        """
        Get zone activation suggestion.
        
        Args:
            zone: Detected zone
        
        Returns:
            Dictionary with zone activation details
        """
        if not zone or zone not in Config.ZONES:
            return {
                "suggested": False,
                "zone": None
            }
        
        zone_data = Config.ZONES[zone]
        return {
            "suggested": True,
            "zone": zone,
            "zone_name": zone_data['name'],
            "scenario": zone_data['scenario'],
            "activation_url": f"{Config.MIND_GYM_BASE_URL}/activate/{zone}"
        }
    
    def _get_default_response(self, zone: Optional[str], user_message_count: int = 0) -> Dict[str, Any]:
        """Get default response when intent is not found."""
        default_response = "I'm here to help you. Let's work through this together."
        
        # Don't provide link if still in diagnostic phase
        if user_message_count < Config.MIN_CONVERSATIONS_BEFORE_LINK:
            full_response = self._build_diagnostic_response(default_response, zone, "", "neutral", user_message_count)
            return {
                "response": full_response,
                "variation_number": 1,
                "link_type": None,
                "link_url": None,
                "zone_activation": self._get_zone_activation_suggestion(zone),
                "intent_id": "DEFAULT",
                "conversation_stage": "diagnostic"
            }
        
        link_url = self._get_link_url(zone, "mind_gym")
        full_response = f"{default_response}\n\nWould you like to explore this further? Check out the Mind Gym: {link_url}"
        
        return {
            "response": full_response,
            "variation_number": 1,
            "link_type": "mind_gym",
            "link_url": link_url,
            "zone_activation": self._get_zone_activation_suggestion(zone),
            "intent_id": "DEFAULT",
            "conversation_stage": "link_provided"
        }

