"""Response selection system with 6 variations based on context."""
from typing import Dict, List, Optional, Any
from src.storage.excel_reader import ExcelReader
from src.config.config import Config
from openai import OpenAI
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
        self.openai_client = OpenAI(api_key=Config.OPENAI_API_KEY) if Config.OPENAI_API_KEY else None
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
        Simple response selection: Get Excel data + Generate with OpenAI.
        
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
        
        # Count user messages (conversations) - need at least 5 before offering interventions
        user_message_count = len([msg for msg in chat_history if msg.get('role') == 'user'])
        
        # Find intent data from Excel
        intent_data = None
        for intent in self.intents_data:
            if intent.get('intent_id') == intent_id:
                intent_data = intent
                break
        
        # If not found by intent_id, try by zone
        if not intent_data and zone and self.intents_data:
            for intent in self.intents_data:
                if intent.get('zone') == zone:
                    intent_data = intent
                    break
        
        # If still not found, use first available intent
        if not intent_data and self.intents_data:
                    intent_data = self.intents_data[0] if len(self.intents_data) > 0 else {}
        
        # Ensure intent_data is a dictionary
        if not isinstance(intent_data, dict):
                intent_data = {}
        
        # Get current conversation stage from history
        conversation_stage = "default"
        if chat_history:
            for msg in reversed(chat_history):
                meta = msg.get('metadata', {})
                if isinstance(meta, str):
                    try:
                        import json
                        meta = json.loads(meta)
                    except:
                        meta = {}
                if isinstance(meta, dict) and meta.get('conversation_stage'):
                    conversation_stage = meta.get('conversation_stage')
                    break
        
        # Use LLM to determine the appropriate response type based on user's actual intent
        # This makes the system flexible and intent-driven, not rule-based
        response_type = self._determine_response_type_by_intent(user_input, chat_history, zone, mood, conversation_stage)
        
        # Select variation based on determined response type
        if response_type == "intervention":
            # Intervention phase: Use response 5-6
            variation_num = random.choice([5, 6])
        elif response_type == "diagnostic":
            # DIAGNOSTIC PHASE: Use pool 3-4
            variation_num = self._choose_adaptive_diagnostic(user_input, chat_history, mood, intent_data)
        else:
            # EMPATHETIC PHASE: Use pool 1-4 (default)
            variation_num = self._choose_adaptive_empathy(user_input, chat_history, mood, intent_data)
        
        # Get the selected variation - try multiple key formats
        response_text = None
        response_key = f"response_variation_{variation_num}"
        
        # Debug: Print intent_data keys to see what's available
        if intent_data:
            print(f"DEBUG: Looking for intent_id={intent_id}, zone={zone}, variation_num={variation_num}")
            print(f"DEBUG: intent_data keys: {list(intent_data.keys())}")
            print(f"DEBUG: Looking for key: {response_key}")
        
        # Try different key formats - safely check if key exists and is not empty
        try:
            if intent_data and response_key in intent_data:
                candidate = intent_data[response_key]
                if candidate and str(candidate).strip():
                    response_text = str(candidate).strip()
                    print(f"DEBUG: Found response using key {response_key}: {response_text[:50]}...")
            if not response_text and intent_data and 'response_variation_1' in intent_data:
                candidate = intent_data['response_variation_1']
                if candidate and str(candidate).strip():
                    response_text = str(candidate).strip()
                    print(f"DEBUG: Found response using fallback key response_variation_1: {response_text[:50]}...")
            if not response_text and intent_data and f'response_{variation_num}' in intent_data:
                candidate = intent_data[f'response_{variation_num}']
                if candidate and str(candidate).strip():
                    response_text = str(candidate).strip()
                    print(f"DEBUG: Found response using key response_{variation_num}: {response_text[:50]}...")
            if not response_text and intent_data and 'response_1' in intent_data:
                candidate = intent_data['response_1']
                if candidate and str(candidate).strip():
                    response_text = str(candidate).strip()
                    print(f"DEBUG: Found response using fallback key response_1: {response_text[:50]}...")
            if not response_text:
                print(f"DEBUG: No response found. intent_id={intent_id}, zone={zone}, variation_num={variation_num}")
                print(f"DEBUG: intent_data keys: {list(intent_data.keys()) if intent_data else 'None'}")
                if intent_data:
                    for key in ['response_variation_1', 'response_variation_2', 'response_variation_3']:
                        if key in intent_data:
                            val = intent_data[key]
                            print(f"DEBUG: {key} = {str(val)[:50] if val else 'EMPTY'}...")
        except (KeyError, TypeError, AttributeError) as e:
            print(f"Error accessing intent_data: {e}")
            print(f"DEBUG: intent_data type: {type(intent_data)}, value: {intent_data}")
            response_text = None
        
        # Fallback to default if still None
        if not response_text or not response_text.strip():
            # If we're in diagnostic phase, try to get diagnostic response
            if dig_deeper_confirmed and (conversation_stage == "diagnostic" or conversation_stage == "dig_deeper_confirmation" or conversation_stage == "diagnostic_continue_choice"):
                diagnostic_variation = self._choose_adaptive_diagnostic(user_input, chat_history, mood, intent_data if intent_data else {})
                diagnostic_key = f"response_variation_{diagnostic_variation}"
                if intent_data and diagnostic_key in intent_data and intent_data[diagnostic_key]:
                    response_text = str(intent_data[diagnostic_key]).strip()
                elif intent_data and 'response_variation_3' in intent_data and intent_data['response_variation_3']:
                    response_text = str(intent_data['response_variation_3']).strip()
                elif intent_data and 'response_3' in intent_data and intent_data['response_3']:
                    response_text = str(intent_data['response_3']).strip()
                else:
                    # Try to get from any available intent matching zone first
                    if self.intents_data and zone:
                        for intent in self.intents_data:
                            if intent.get('zone') == zone:
                                if 'response_variation_3' in intent and intent['response_variation_3']:
                                    response_text = str(intent['response_variation_3']).strip()
                                    break
                                elif 'response_3' in intent and intent['response_3']:
                                    response_text = str(intent['response_3']).strip()
                                    break
                    # If still not found, try any intent
                    if not response_text and self.intents_data:
                        for intent in self.intents_data:
                            if 'response_variation_3' in intent and intent['response_variation_3']:
                                response_text = str(intent['response_variation_3']).strip()
                                break
                            elif 'response_3' in intent and intent['response_3']:
                                response_text = str(intent['response_3']).strip()
                                break
            else:
                # For empathetic responses, try to get from any intent matching zone
                if self.intents_data:
                    # First try to find by zone
                    if zone:
                        for intent in self.intents_data:
                            if intent.get('zone') == zone:
                                # Try to get empathetic variation (1-4)
                                for var_num in [variation_num, 1, 2, 3, 4]:
                                    var_key = f'response_variation_{var_num}'
                                    if var_key in intent and intent[var_key]:
                                        response_text = str(intent[var_key]).strip()
                                        break
                                if response_text:
                                    break
                    # If still not found, try any intent
                    if not response_text:
                        for intent in self.intents_data:
                            for var_num in [variation_num, 1, 2, 3, 4]:
                                var_key = f'response_variation_{var_num}'
                                if var_key in intent and intent[var_key]:
                                    response_text = str(intent[var_key]).strip()
                                    break
                            if response_text:
                                break
            
            # ALWAYS use OpenAI to generate response - make it query-specific
            # Even if Excel response exists, we'll use OpenAI to make it specific to the user's query
            excel_ref = response_text if response_text else ""
            
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""You are a compassionate mental wellness assistant. Generate a personalized response to the user's specific message.

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
User's mood: {mood}
Zone/Area of concern: {zone if zone else "general"}
Reference guidance (use as inspiration only, create your own unique response): {excel_ref if excel_ref else "Be empathetic and supportive"}

Generate a brief, personalized response (2-3 sentences) that:
- Directly addresses what the user said in their message
- Shows understanding and validation
- Is specific to their situation and query
- Uses natural, conversational language
- Does NOT repeat generic phrases like "I'm here to help you" or "Let's work through this together"

Respond naturally as a caring friend or coach would."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[
                            {"role": "system", "content": "You are a compassionate mental wellness assistant who provides personalized, empathetic responses."},
                            {"role": "user", "content": prompt}
                        ],
                        temperature=0.8,
                        max_tokens=200
                    )
                    response_text = response.choices[0].message.content.strip()
                    print(f"DEBUG: Generated OpenAI response: {response_text[:100]}...")
                except Exception as e:
                    print(f"ERROR generating OpenAI response: {e}")
                    import traceback
                    traceback.print_exc()
                    # Only use Excel if OpenAI completely fails
            if not response_text or not response_text.strip():
                        response_text = excel_ref if excel_ref else "I understand. Can you tell me more about what's on your mind?"
            elif not response_text or not response_text.strip():
                # No OpenAI available - use Excel or ask for more info
                response_text = excel_ref if excel_ref else "I understand. Can you tell me more about what's on your mind?"
        
        # Check if we should ask for permission to share link
        min_conversations = Config.MIN_CONVERSATIONS_BEFORE_LINK
        
        # Check if user already gave permission
        user_gave_permission = self._check_user_permission(chat_history)
        
        # Get link suggestion
        link_type = intent_data.get('suggested_link_type', 'mind_gym')
        link_url = self._get_link_url(zone, link_type)
        
        # Check intervention stages
        micro_habit_accepted = self._check_micro_habit_accepted(chat_history)
        micro_habit_rejected = self._check_micro_habit_rejected(chat_history)
        weekly_session_accepted = self._check_weekly_session_accepted(chat_history)
        weekly_session_rejected = self._check_weekly_session_rejected(chat_history)
        gym_activity_accepted = self._check_gym_activity_accepted(chat_history)
        gym_activity_rejected = self._check_gym_activity_rejected(chat_history)
        intervention_accepted = self._check_intervention_accepted(chat_history)
        intervention_rejected = self._check_intervention_rejected(chat_history)
        activity_redirect_requested = self._check_activity_redirect_requested(chat_history)
        
        # Get intervention text and activity URL from intent data
        intervention_text = intent_data.get('intervention_text', '')
        activity_url = intent_data.get('activity_url', '')
        
        # INTENT-DRIVEN FLOW: Build response based on user's actual intent, not fixed rules
        action_buttons = None
        dig_deeper_chosen = self._check_dig_deeper_chosen(chat_history)
        skip_chosen = self._check_skip_chosen(chat_history)
        
        # Use the response_type already determined above (no need to determine again)
        
        # Handle button actions first (user-initiated flows)
        if dig_deeper_chosen and not self._check_dig_deeper_confirmed(chat_history):
            # DIG DEEPER CONFIRMATION: Generate dynamic response using OpenAI
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""The user wants to explore their situation deeper. Generate a natural, conversational message asking if they're okay to proceed with a few more questions (about 4 conversation steps) to better understand their situation. Also mention they can skip if they prefer.

User's message: "{user_input}"
Recent context: {context if context else "None"}
User's mood: {mood}
Zone: {zone if zone else "general"}

Generate a brief, warm message (2-3 sentences) that feels personal and natural."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=150
                    )
                    full_response = response.choices[0].message.content.strip()
                except Exception as e:
                    print(f"Error generating dig deeper response: {e}")
                    full_response = "I'd like to ask you a few more questions to better understand your situation. This will take about 4 conversation steps. Are you okay to proceed, or would you like to skip?"
            else:
                full_response = "I'd like to ask you a few more questions to better understand your situation. This will take about 4 conversation steps. Are you okay to proceed, or would you like to skip?"
            
            link_url = None
            link_type = None
            action_buttons = [
                {"label": "Yes, I'm okay to proceed", "action": "confirm_dig_deeper", "value": "yes"},
                {"label": "Skip", "action": "skip_to_next", "value": "skip"}
            ]
            conversation_stage = "dig_deeper_confirmation"
        
        # Check if user explicitly wants activity/intervention (keywords or intent)
        explicit_activity_intent = self._check_explicit_activity_intent(user_input)
        
        # INTENT-DRIVEN RESPONSE: Build response based on what user actually needs
        if response_type == "intervention":
            # Only show interventions if: (1) at least 5 conversations OR (2) user explicitly wants activity
            if user_message_count >= 5 or explicit_activity_intent:
                # User wants help/action - offer intervention options
                if not (micro_habit_accepted or weekly_session_accepted or gym_activity_accepted):
                    # INTERVENTION PHASE: Always ask about all three options (micro-habits, calendar, activities)
                    base_intervention = self._build_3path_intervention(response_text, zone, intent_data, intervention_text)
                    full_response = self._enhance_intervention_response(base_intervention, user_input, chat_history, zone)
                
                # Ensure we always mention all three options - generate dynamically
                if "micro-habit" not in full_response.lower() and "weekly session" not in full_response.lower() and "activity" not in full_response.lower():
                    # Generate the three options dynamically using OpenAI
                    if self.openai_client and Config.OPENAI_API_KEY:
                        try:
                            micro_habits = {
                                "resilience": "10 min breathwork",
                                "creativity": "5 min creative journaling",
                                "focus": "10 min meditation",
                                "synergy": "5 min team reflection"
                            }
                            habit_name = micro_habits.get(zone, "10 min breathwork")
                            
                            context = ""
                            if chat_history:
                                recent_history = chat_history[-5:]
                                context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                                    for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                            
                            prompt = f"""Generate a natural introduction to three support options, then list them clearly:
1. Micro-Habit (Daily): Add a daily micro-habit like {habit_name} to track progress
2. Weekly Session: Join a weekly live expert session for personalized guidance  
3. Activity Now: Try a personalized activity right now

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, natural introduction (1-2 sentences) that leads into presenting these three options, then ask which they'd like to start with. Make it feel conversational and personal."""

                            response = self.openai_client.chat.completions.create(
                                model=Config.OPENAI_MODEL,
                                messages=[{"role": "user", "content": prompt}],
                                temperature=0.8,
                                max_tokens=200
                            )
                            options_text = response.choices[0].message.content.strip()
                            full_response += f"\n\n{options_text}"
                        except Exception as e:
                            print(f"Error generating options text: {e}")
                            # Fallback to structured format
                            micro_habits = {
                                "resilience": "10 min breathwork",
                                "creativity": "5 min creative journaling",
                                "focus": "10 min meditation",
                                "synergy": "5 min team reflection"
                            }
                            habit_name = micro_habits.get(zone, "10 min breathwork")
                            full_response += f"\n\nI'd like to offer you three ways to get started:\n\n"
                            full_response += f"**1. Micro-Habit (Daily)**: Add a daily micro-habit like {habit_name} to track your progress\n"
                            full_response += f"**2. Weekly Session**: Join a weekly live expert session for personalized guidance\n"
                            full_response += f"**3. Activity Now**: Try a personalized activity right now\n\n"
                            full_response += f"Which would you like to start with?"
                    else:
                        # Fallback if OpenAI not available
                        micro_habits = {
                            "resilience": "10 min breathwork",
                            "creativity": "5 min creative journaling",
                            "focus": "10 min meditation",
                            "synergy": "5 min team reflection"
                        }
                        habit_name = micro_habits.get(zone, "10 min breathwork")
                        full_response += f"\n\nI'd like to offer you three ways to get started:\n\n"
                        full_response += f"**1. Micro-Habit (Daily)**: Add a daily micro-habit like {habit_name} to track your progress\n"
                        full_response += f"**2. Weekly Session**: Join a weekly live expert session for personalized guidance\n"
                        full_response += f"**3. Activity Now**: Try a personalized activity right now\n\n"
                        full_response += f"Which would you like to start with?"
                
                link_url = None
                link_type = None
                action_buttons = [
                    {"label": "Micro-Habit (Daily)", "action": "accept_micro_habit", "value": "habitual"},
                    {"label": "Weekly Session", "action": "accept_weekly_session", "value": "scheduled"},
                    {"label": "Activity Now", "action": "accept_gym_activity", "value": "immediate"}
                ]
                conversation_stage = "intervention_offered"
            else:
                # Not enough conversations (< 5) and no explicit activity intent - use empathetic/diagnostic response instead
                # Generate empathetic response
                if not full_response:
                    excel_ref = response_text if response_text else ""
                    if self.openai_client and Config.OPENAI_API_KEY:
                        try:
                            context = ""
                            if chat_history:
                                recent_history = chat_history[-5:]
                                context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                                    for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                            
                            prompt = f"""You are a compassionate mental wellness assistant. Generate a personalized empathetic response.

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
User's mood: {mood}
Zone/Area of concern: {zone if zone else "general"}
Reference guidance (use as inspiration): {excel_ref if excel_ref else "Be empathetic and supportive"}

Generate a brief, empathetic response (2-3 sentences) that shows understanding and continues the conversation naturally."""
                            
                            response = self.openai_client.chat.completions.create(
                                model=Config.OPENAI_MODEL,
                                messages=[{"role": "user", "content": prompt}],
                                temperature=0.8,
                                max_tokens=200
                            )
                            full_response = response.choices[0].message.content.strip()
                        except Exception as e:
                            print(f"Error generating empathetic response: {e}")
                            full_response = excel_ref if excel_ref else "I understand. Can you tell me more about what's on your mind?"
                    else:
                        full_response = excel_ref if excel_ref else "I understand. Can you tell me more about what's on your mind?"
                
                action_buttons = None
                conversation_stage = "empathetic"
        
        elif response_type == "diagnostic":
            # DIAGNOSTIC: Show Excel text first, then enhance with OpenAI
            excel_ref = response_text if response_text else None
            if not excel_ref:
                # Try to get reference from Excel
                diagnostic_variation = self._choose_adaptive_diagnostic(user_input, chat_history, mood, intent_data if intent_data else {})
                diagnostic_key = f"response_variation_{diagnostic_variation}"
                if intent_data and diagnostic_key in intent_data and intent_data[diagnostic_key]:
                    excel_ref = str(intent_data[diagnostic_key]).strip()
                elif intent_data and 'response_variation_3' in intent_data and intent_data['response_variation_3']:
                    excel_ref = str(intent_data['response_variation_3']).strip()
                elif intent_data and 'response_3' in intent_data and intent_data['response_3']:
                    excel_ref = str(intent_data['response_3']).strip()
                else:
                    # Try to get from any available intent in Excel
                    if self.intents_data:
                        for intent in self.intents_data:
                            if 'response_variation_3' in intent and intent['response_variation_3']:
                                excel_ref = str(intent['response_variation_3']).strip()
                                break
                            elif 'response_variation_4' in intent and intent['response_variation_4']:
                                excel_ref = str(intent['response_variation_4']).strip()
                                break
            
            # Show Excel text first, then enhance with OpenAI
            if excel_ref:
                # Start with Excel text
                full_response = excel_ref
                # Then enhance with OpenAI
                if self.openai_client and Config.OPENAI_API_KEY:
                    enhanced = self._enhance_diagnostic_response(excel_ref, user_input, chat_history, zone, mood)
                    # Combine: Excel first, then OpenAI continuation
                    full_response = f"{excel_ref}\n\n{enhanced}"
                else:
                    full_response = excel_ref
            else:
                # No Excel data, generate with OpenAI
                full_response = self._enhance_diagnostic_response("", user_input, chat_history, zone, mood)
            conversation_stage = "diagnostic"
            link_url = None
            link_type = None
            conversation_stage = "diagnostic"
            link_url = None
            link_type = None
            
        elif self._check_diagnostic_continue_chosen(chat_history):
            # After diagnostic response, user chose to continue - generate dynamic response
            excel_ref = response_text if response_text else None
            if not excel_ref:
                diagnostic_variation = self._choose_adaptive_diagnostic(user_input, chat_history, mood, intent_data)
                diagnostic_key = f"response_variation_{diagnostic_variation}"
                if diagnostic_key in intent_data and intent_data[diagnostic_key]:
                    excel_ref = str(intent_data[diagnostic_key]).strip()
                elif 'response_variation_3' in intent_data and intent_data['response_variation_3']:
                    excel_ref = str(intent_data['response_variation_3']).strip()
                elif 'response_3' in intent_data and intent_data['response_3']:
                    excel_ref = str(intent_data['response_3']).strip()
            
            # Generate diagnostic response using OpenAI
            diagnostic_response = self._enhance_diagnostic_response(excel_ref or "", user_input, chat_history, zone, mood)
            
            # Generate follow-up question using OpenAI
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""Generate a natural follow-up question asking if the user would like to explore this further or move to next steps.

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, natural question (1 sentence) that feels conversational."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=50
                    )
                    follow_up = response.choices[0].message.content.strip()
                    full_response = f"{diagnostic_response}\n\n{follow_up}"
                except Exception as e:
                    print(f"Error generating follow-up: {e}")
                    full_response = f"{diagnostic_response}\n\nWould you like to explore this further, or move to next steps?"
            else:
                full_response = f"{diagnostic_response}\n\nWould you like to explore this further, or move to next steps?"
            
            link_url = None
            link_type = None
            action_buttons = [
                {"label": "Dig Deeper Further", "action": "dig_deeper", "value": "yes"},
                {"label": "Skip to Next Steps", "action": "skip_to_next", "value": "skip"}
            ]
            conversation_stage = "diagnostic_continue_choice"
            
        elif skip_chosen or (user_message_count >= 2 and current_stage in ["intervention_ready", "diagnostic_continue_choice"]):
            # INTERVENTION PHASE: Always ask about all three options (micro-habits, calendar, activities)
            base_intervention = self._build_3path_intervention(response_text, zone, intent_data, intervention_text)
            full_response = self._enhance_intervention_response(base_intervention, user_input, chat_history, zone)
            
            # Ensure we always mention all three options - generate dynamically
            if "micro-habit" not in full_response.lower() and "weekly session" not in full_response.lower() and "activity" not in full_response.lower():
                # Generate the three options dynamically using OpenAI
                if self.openai_client and Config.OPENAI_API_KEY:
                    try:
                        micro_habits = {
                            "resilience": "10 min breathwork",
                            "creativity": "5 min creative journaling",
                            "focus": "10 min meditation",
                            "synergy": "5 min team reflection"
                        }
                        habit_name = micro_habits.get(zone, "10 min breathwork")
                        
                        context = ""
                        if chat_history:
                            recent_history = chat_history[-5:]
                            context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                                for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                        
                        prompt = f"""Generate a natural introduction to three support options, then list them clearly:
1. Micro-Habit (Daily): Add a daily micro-habit like {habit_name} to track progress
2. Weekly Session: Join a weekly live expert session for personalized guidance  
3. Activity Now: Try a personalized activity right now

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, natural introduction (1-2 sentences) that leads into presenting these three options, then ask which they'd like to start with. Make it feel conversational and personal."""

                        response = self.openai_client.chat.completions.create(
                            model=Config.OPENAI_MODEL,
                            messages=[{"role": "user", "content": prompt}],
                            temperature=0.8,
                            max_tokens=200
                        )
                        options_text = response.choices[0].message.content.strip()
                        full_response += f"\n\n{options_text}"
                    except Exception as e:
                        print(f"Error generating options text: {e}")
                        # Fallback to structured format
                        micro_habits = {
                            "resilience": "10 min breathwork",
                            "creativity": "5 min creative journaling",
                            "focus": "10 min meditation",
                            "synergy": "5 min team reflection"
                        }
                        habit_name = micro_habits.get(zone, "10 min breathwork")
                        full_response += f"\n\nI'd like to offer you three ways to get started:\n\n"
                        full_response += f"**1. Micro-Habit (Daily)**: Add a daily micro-habit like {habit_name} to track your progress\n"
                        full_response += f"**2. Weekly Session**: Join a weekly live expert session for personalized guidance\n"
                        full_response += f"**3. Activity Now**: Try a personalized activity right now\n\n"
                        full_response += f"Which would you like to start with?"
                else:
                    # Fallback if OpenAI not available
                    micro_habits = {
                        "resilience": "10 min breathwork",
                        "creativity": "5 min creative journaling",
                        "focus": "10 min meditation",
                        "synergy": "5 min team reflection"
                    }
                    habit_name = micro_habits.get(zone, "10 min breathwork")
                    full_response += f"\n\nI'd like to offer you three ways to get started:\n\n"
                    full_response += f"**1. Micro-Habit (Daily)**: Add a daily micro-habit like {habit_name} to track your progress\n"
                    full_response += f"**2. Weekly Session**: Join a weekly live expert session for personalized guidance\n"
                    full_response += f"**3. Activity Now**: Try a personalized activity right now\n\n"
                    full_response += f"Which would you like to start with?"
            
            link_url = None
            link_type = None
            action_buttons = [
                {"label": "Micro-Habit (Daily)", "action": "accept_micro_habit", "value": "habitual"},
                {"label": "Weekly Session", "action": "accept_weekly_session", "value": "scheduled"},
                {"label": "Activity Now", "action": "accept_gym_activity", "value": "immediate"}
            ]
            conversation_stage = "intervention_offered"
            
        elif micro_habit_accepted and not weekly_session_accepted and not gym_activity_accepted:
            # PATH 1 (Habitual): Micro-habit accepted - generate dynamic response
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""The user just accepted a micro-habit. Generate a natural, encouraging response confirming this and asking if they'd also like to add a weekly session or try an activity. Mention they can track progress in "Your Zone".

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, encouraging message (2-3 sentences) that feels personal and natural."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=150
                    )
                    full_response = response.choices[0].message.content.strip()
                except Exception as e:
                    print(f"Error generating micro-habit accepted response: {e}")
                    full_response = "Great! I've added the micro-habit to your tracking. You can track your progress in Your Zone. Would you also like to add a weekly session or try an activity?"
            else:
                full_response = "Great! I've added the micro-habit to your tracking. You can track your progress in Your Zone. Would you also like to add a weekly session or try an activity?"
            
            link_url = None
            link_type = None
            action_buttons = [
                {"label": "Add Weekly Session", "action": "accept_weekly_session", "value": "yes"},
                {"label": "Try Activity", "action": "accept_gym_activity", "value": "yes"},
                {"label": "That's enough for now", "action": "skip_to_next", "value": "skip"}
            ]
            conversation_stage = "micro_habit_accepted"
            
        elif weekly_session_accepted and not gym_activity_accepted:
            # PATH 2 (Scheduled): Weekly session accepted - generate dynamic response
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""The user just accepted a weekly session. Generate a natural, positive response confirming this and asking if they'd also like to try an activity now.

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, positive message (2-3 sentences) that feels personal and natural."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=150
                    )
                    full_response = response.choices[0].message.content.strip()
                except Exception as e:
                    print(f"Error generating weekly session accepted response: {e}")
                    full_response = "Perfect! I've added the weekly session to your calendar. Would you also like to try an activity now?"
            else:
                full_response = "Perfect! I've added the weekly session to your calendar. Would you also like to try an activity now?"
            
            link_url = None
            link_type = None
            action_buttons = [
                {"label": "Yes, show me", "action": "accept_gym_activity", "value": "yes"},
                {"label": "Maybe later", "action": "reject_gym_activity", "value": "later"}
            ]
            conversation_stage = "weekly_session_accepted"
            
        elif gym_activity_accepted:
            # PATH 3 (Immediate): Activity accepted - generate dynamic response
            activity_url = self._get_random_activity_url(zone, intent_data)
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""The user just accepted an activity. Generate a natural, enthusiastic response confirming this and letting them know you'll redirect them to the activity.

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, enthusiastic message (2-3 sentences) that feels personal and natural."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=150
                    )
                    full_response = response.choices[0].message.content.strip()
                except Exception as e:
                    print(f"Error generating activity accepted response: {e}")
                    full_response = "Wonderful! Here's your personalized activity. I'll redirect you now."
            else:
                full_response = "Wonderful! Here's your personalized activity. I'll redirect you now."
            
            link_url = activity_url
            link_type = "activity"
            conversation_stage = "gym_activity_shared"
            
        elif weekly_session_rejected:
            # User rejected calendar - generate dynamic response asking why
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""The user rejected the weekly session option. Generate a natural, understanding response asking why it doesn't work for them, so you can suggest better alternatives.

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, empathetic message (2-3 sentences) that feels personal and natural."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=150
                    )
                    full_response = response.choices[0].message.content.strip()
                except Exception as e:
                    print(f"Error generating rejection response: {e}")
                    full_response = "I understand. Can you help me understand why the weekly session doesn't work for you right now? This will help me suggest better alternatives."
            else:
                full_response = "I understand. Can you help me understand why the weekly session doesn't work for you right now? This will help me suggest better alternatives."
            
            link_url = None
            link_type = None
            conversation_stage = "calendar_rejection_reason"
        elif micro_habit_rejected or gym_activity_rejected:
            # User rejected micro-habit or activity - generate dynamic response
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""The user rejected a micro-habit or activity. Generate a natural, understanding response asking what additional support would be most helpful for them.

User's message: "{user_input}"
Recent context: {context if context else "None"}
Zone: {zone if zone else "general"}

Generate a brief, empathetic message (2-3 sentences) that feels personal and natural."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.8,
                        max_tokens=150
                    )
                    full_response = response.choices[0].message.content.strip()
                except Exception as e:
                    print(f"Error generating rejection response: {e}")
                    full_response = "I understand. What additional support would be most helpful for you right now?"
            else:
                full_response = "I understand. What additional support would be most helpful for you right now?"
            
            link_url = None
            link_type = None
            conversation_stage = "additional_support_needed"
            
        else:
            # Default fallback - generate response based on response type using OpenAI
            full_response = None
            if response_type == "empathetic":
                # Generate empathetic response using OpenAI
                excel_ref = response_text if response_text else None
                if not excel_ref and zone and self.intents_data:
                    # Try to get reference from Excel by zone
                    for intent in self.intents_data:
                        if intent.get('zone') == zone:
                            for var_num in [1, 2]:
                                var_key = f'response_variation_{var_num}'
                                if var_key in intent and intent[var_key]:
                                    excel_ref = str(intent[var_key]).strip()
                                    break
                            if excel_ref:
                                break
                full_response = self._enhance_empathetic_response(excel_ref or "", user_input, chat_history, zone, mood)
            elif response_type == "diagnostic":
                # Generate diagnostic response using OpenAI
                excel_ref = response_text if response_text else None
                if not excel_ref and zone and self.intents_data:
                    # Try to get reference from Excel by zone
                    for intent in self.intents_data:
                        if intent.get('zone') == zone:
                            for var_num in [3, 4]:
                                var_key = f'response_variation_{var_num}'
                                if var_key in intent and intent[var_key]:
                                    excel_ref = str(intent[var_key]).strip()
                                    break
                            if excel_ref:
                                break
                full_response = self._enhance_diagnostic_response(excel_ref or "", user_input, chat_history, zone, mood)
            else:
                # Generate general response using OpenAI
                if self.openai_client and Config.OPENAI_API_KEY:
                    try:
                        context = ""
                        if chat_history:
                            recent_history = chat_history[-3:]
                            context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                                for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                        
                        prompt = f"""You are a compassionate mental wellness assistant. Respond to the user's message naturally and helpfully.

User's message: "{user_input}"
Recent context: {context if context else "None"}
User's mood: {mood}
Zone: {zone if zone else "general"}

Provide a helpful, empathetic response that directly addresses what they said. Keep it brief (2-3 sentences max)."""

                        response = self.openai_client.chat.completions.create(
                            model=Config.OPENAI_MODEL,
                            messages=[{"role": "user", "content": prompt}],
                            temperature=0.7,
                            max_tokens=150
                        )
                        full_response = response.choices[0].message.content.strip()
                    except Exception as e:
                        print(f"Error generating fallback response: {e}")
                        full_response = response_text if response_text else "I understand. Can you tell me more about what's on your mind?"
                else:
                    full_response = response_text if response_text else "I understand. Can you tell me more about what's on your mind?"
            link_url = None
            link_type = None
            conversation_stage = "continuing"
        
        # FINAL CHECK: If full_response is still None or is the default, generate with OpenAI
        if not full_response or full_response == "I understand. Can you tell me more about what's on your mind?":
            if self.openai_client and Config.OPENAI_API_KEY:
                try:
                    context = ""
                    if chat_history:
                        recent_history = chat_history[-5:]
                        context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                            for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                    
                    prompt = f"""You are a compassionate mental wellness assistant. Generate a personalized response to the user's specific message.

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
User's mood: {mood}
Zone/Area of concern: {zone if zone else "general"}

Generate a brief, personalized response (2-3 sentences) that:
- Directly addresses what the user said in their message
- Shows understanding and validation
- Is specific to their situation and query
- Uses natural, conversational language
- Does NOT use generic phrases like "I'm here to help you" or "Let's work through this together"

Respond naturally as a caring friend or coach would."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[
                            {"role": "system", "content": "You are a compassionate mental wellness assistant who provides personalized, empathetic responses."},
                            {"role": "user", "content": prompt}
                        ],
                        temperature=0.8,
                        max_tokens=200
                    )
                    full_response = response.choices[0].message.content.strip()
                    print(f"DEBUG: Final OpenAI generation: {full_response[:100]}...")
                except Exception as e:
                    print(f"ERROR in final OpenAI generation: {e}")
                    import traceback
                    traceback.print_exc()
                    # Use Excel reference if OpenAI fails
                    if excel_ref:
                        full_response = excel_ref
                    else:
                        full_response = "I understand. Can you tell me more about what's on your mind?"
        
        # Ensure all required fields are present
        result = {
            "response": full_response or "I understand. Can you tell me more about what's on your mind?",
            "variation_number": variation_num,
            "link_type": link_type,
            "link_url": link_url,
            "zone_activation": self._get_zone_activation_suggestion(zone),
            "intent_id": intent_id or "default",
            "conversation_stage": conversation_stage or "default",
            "action_buttons": action_buttons,
            "intervention_text": intervention_text if intervention_text else None,
            "activity_url": activity_url if activity_url else None
        }
        
        # Ensure zone_activation is a dict, not None
        if result["zone_activation"] is None:
            result["zone_activation"] = {"suggested": False, "zone": None}
        
        return result
    
    def _choose_variation(
        self, 
        user_input: str, 
        chat_history: List[Dict],
        mood: str,
        intent_data: Dict
    ) -> int:
        """
        Choose response variation (1-4) based on context - prioritizing empathetic responses.
        
        Selection criteria:
        1. Mood-based selection
        2. Conversation history patterns
        3. User input sentiment
        4. Previous responses used
        
        Returns:
            Variation number (1-4) - prioritizing empathetic responses
        """
        # Analyze conversation patterns
        is_first_interaction = len(chat_history) == 0
        has_previous_zone_mentions = self._has_zone_mentions(chat_history)
        user_sentiment = self._analyze_sentiment(user_input)
        
        # Variation selection logic - prioritizing empathetic responses 1-4
        if is_first_interaction:
            # First interaction: use variation 1 or 2 (welcoming, empathetic)
            return random.choice([1, 2])
        
        elif mood in ["stressed", "anxious", "overwhelmed"]:
            # High stress: use variation 3 or 4 (supportive, empathetic)
            return random.choice([3, 4])
        
        elif mood in ["frustrated", "negative"]:
            # Frustration: use variation 2 or 3 (understanding, empathetic)
            return random.choice([2, 3])
        
        elif mood in ["motivated", "excited", "positive"]:
            # Positive mood: use variation 1 or 4 (encouraging, empathetic)
            return random.choice([1, 4])
        
        elif has_previous_zone_mentions:
            # Continuing conversation: use variation 2 or 3 (building on previous, empathetic)
            return random.choice([2, 3])
        
        elif user_sentiment == "positive":
            # Positive sentiment: use variation 1 or 4 (empathetic)
            return random.choice([1, 4])
        
        else:
            # Default: use variation 1, 2, 3, or 4 (all empathetic)
            return random.choice([1, 2, 3, 4])
    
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
        diagnostic_step: int,
        chat_history: List[Dict] = None
    ) -> str:
        """
        Build diagnostic response - EXACT Excel response first, then AI continuation.
        
        Args:
            base_response: Base response text from Excel (response_3 or response_4)
            zone: Detected zone
            user_input: User's message
            mood: Detected mood
            diagnostic_step: Current diagnostic step (0-3, max 4 steps)
            chat_history: Conversation history for context
        
        Returns:
            Excel response + AI continuation
        """
        if chat_history is None:
            chat_history = []
        # Use exact Excel response first, then enhance with AI continuation
        return self._enhance_diagnostic_response(base_response, user_input, chat_history, zone, mood)
    
    def _build_micro_habit_intervention(
        self,
        base_response: str,
        zone: Optional[str],
        intent_data: Dict
    ) -> str:
        """
        Build intervention response for third message (response_5 or response_6).
        Suggests a micro-habit and asks Yes/No.
        
        Args:
            base_response: Base response text (response_5 or response_6)
            zone: Detected zone
            intent_data: Intent data dictionary
        
        Returns:
            Intervention response suggesting micro-habit
        """
        response = base_response
        
        # Suggest micro-habit based on zone
        micro_habits = {
            "resilience": "10 min breathwork",
            "creativity": "5 min creative journaling",
            "focus": "10 min meditation",
            "synergy": "5 min team reflection"
        }
        
        habit_name = micro_habits.get(zone, "10 min breathwork")
        
        # Generate dynamic micro-habit suggestion using OpenAI
        if self.openai_client and Config.OPENAI_API_KEY:
            try:
                prompt = f"""Generate a natural, encouraging message suggesting a micro-habit ({habit_name}) to the user. Make it feel personal and supportive, asking if they'd like to commit to it.

Base context: {base_response}
Zone: {zone if zone else "general"}

Generate a brief, natural message (2-3 sentences) that feels conversational."""

                ai_response = self.openai_client.chat.completions.create(
                    model=Config.OPENAI_MODEL,
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.8,
                    max_tokens=150
                )
                suggestion = ai_response.choices[0].message.content.strip()
                response += f"\n\n{suggestion}"
            except Exception as e:
                print(f"Error generating micro-habit suggestion: {e}")
                response += f"\n\nBased on our conversation, I'd like to suggest a micro-habit: **{habit_name}**. This is a small, daily practice that can make a big difference. Would you like to commit to this?"
        else:
            response += f"\n\nBased on our conversation, I'd like to suggest a micro-habit: **{habit_name}**. This is a small, daily practice that can make a big difference. Would you like to commit to this?"
        
        return response
    
    def _build_3path_intervention(
        self,
        base_response: str,
        zone: Optional[str],
        intent_data: Dict,
        intervention_text: str
    ) -> str:
        """
        Build 3-path intervention response offering Habitual, Scheduled, or Immediate options.
        
        Args:
            base_response: Base response text
            zone: Detected zone
            intent_data: Intent data dictionary
            intervention_text: Intervention text from Excel
        
        Returns:
            Intervention response with 3-path options
        """
        response = base_response
        
        # Generate intervention text dynamically using OpenAI
        micro_habits = {
            "resilience": "10 min breathwork",
            "creativity": "5 min creative journaling",
            "focus": "10 min meditation",
            "synergy": "5 min team reflection"
        }
        habit_name = micro_habits.get(zone, "10 min breathwork")
        
        if self.openai_client and Config.OPENAI_API_KEY:
            try:
                prompt = f"""Generate a natural, supportive message introducing three ways to support the user:
1. Micro-Habit (Daily): Add a daily micro-habit like {habit_name} to track progress
2. Weekly Session: Join a weekly live expert session for personalized guidance
3. Activity Now: Try a personalized activity right now

Base context: {base_response}
Intervention reference: {intervention_text if intervention_text else "Offer support options"}
Zone: {zone if zone else "general"}

Generate a brief, natural introduction (2-3 sentences) that presents these three options in a conversational way, then ask which they'd like to start with."""

                ai_response = self.openai_client.chat.completions.create(
                    model=Config.OPENAI_MODEL,
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.8,
                    max_tokens=200
                )
                intervention_intro = ai_response.choices[0].message.content.strip()
                response += f"\n\n{intervention_intro}"
            except Exception as e:
                print(f"Error generating intervention text: {e}")
                # Fallback
                if intervention_text:
                    response += f"\n\n{intervention_text}"
                else:
                    response += "\n\nBased on our conversation, I'd like to suggest some ways to support you:"
                    response += f"\n\n**Path 1 (Habitual)**: Add a daily micro-habit like {habit_name} to track your progress"
                    response += "\n**Path 2 (Scheduled)**: Join a weekly live expert session for personalized guidance"
                    response += "\n**Path 3 (Immediate)**: Try a personalized activity right now"
                    response += "\n\nWhich would you like to start with?"
        else:
            # Fallback if OpenAI not available
            if intervention_text:
                response += f"\n\n{intervention_text}"
            else:
                response += "\n\nBased on our conversation, I'd like to suggest some ways to support you:"
                response += f"\n\n**Path 1 (Habitual)**: Add a daily micro-habit like {habit_name} to track your progress"
                response += "\n**Path 2 (Scheduled)**: Join a weekly live expert session for personalized guidance"
                response += "\n**Path 3 (Immediate)**: Try a personalized activity right now"
                response += "\n\nWhich would you like to start with?"
        
        return response
    
    def _get_random_activity_url(self, zone: Optional[str], intent_data: Dict) -> str:
        """
        Get a random activity URL from Excel data based on zone.
        
        Args:
            zone: Detected zone
            intent_data: Intent data dictionary
        
        Returns:
            Random activity URL
        """
        import random
        
        # First try to get from current intent
        if intent_data.get('activity_url'):
            return intent_data['activity_url']
        
        # Get all intents with activity URLs for this zone
        zone_activities = []
        for intent in self.intents_data:
            if intent.get('zone') == zone and intent.get('activity_url'):
                zone_activities.append(intent['activity_url'])
        
        if zone_activities:
            return random.choice(zone_activities)
        
        # Fallback to default activity URL
        from src.config.config import Config
        return f"{Config.MIND_GYM_BASE_URL}/activity/deck-of-cards-challenge/"
    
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
    
    def _check_micro_habit_accepted(self, chat_history: List[Dict]) -> bool:
        """Check if user has accepted the micro-habit."""
        if not chat_history:
            return False
        acceptance_keywords = ["yes", "accept_micro_habit", "i'll do it", "sure", "okay"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in acceptance_keywords):
                return True
            if meta.get('button_action') == 'accept_micro_habit':
                return True
        return False
    
    def _check_micro_habit_rejected(self, chat_history: List[Dict]) -> bool:
        """Check if user has rejected the micro-habit."""
        if not chat_history:
            return False
        rejection_keywords = ["no", "reject_micro_habit", "not now", "later"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in rejection_keywords):
                return True
            if meta.get('button_action') == 'reject_micro_habit':
                return True
        return False
    
    def _check_weekly_session_accepted(self, chat_history: List[Dict]) -> bool:
        """Check if user has accepted weekly session."""
        if not chat_history:
            return False
        acceptance_keywords = ["yes", "accept_weekly_session", "i'd like that", "sure"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in acceptance_keywords):
                return True
            if meta.get('button_action') == 'accept_weekly_session':
                return True
        return False
    
    def _check_weekly_session_rejected(self, chat_history: List[Dict]) -> bool:
        """Check if user has rejected weekly session."""
        if not chat_history:
            return False
        rejection_keywords = ["no", "reject_weekly_session", "not now"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in rejection_keywords):
                return True
            if meta.get('button_action') == 'reject_weekly_session':
                return True
        return False
    
    def _check_gym_activity_accepted(self, chat_history: List[Dict]) -> bool:
        """Check if user has accepted gym activity."""
        if not chat_history:
            return False
        acceptance_keywords = ["yes", "accept_gym_activity", "show me", "sure"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in acceptance_keywords):
                return True
            if meta.get('button_action') == 'accept_gym_activity':
                return True
        return False
    
    def _check_gym_activity_rejected(self, chat_history: List[Dict]) -> bool:
        """Check if user has rejected gym activity."""
        if not chat_history:
            return False
        rejection_keywords = ["no", "reject_gym_activity", "maybe later", "later"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in rejection_keywords):
                return True
            if meta.get('button_action') == 'reject_gym_activity':
                return True
        return False
    
    def _check_intervention_accepted(self, chat_history: List[Dict]) -> bool:
        """Check if user has accepted the intervention (legacy method for compatibility)."""
        return self._check_micro_habit_accepted(chat_history)
    
    def _check_intervention_rejected(self, chat_history: List[Dict]) -> bool:
        """Check if user has rejected the intervention."""
        if not chat_history:
            return False
        
        rejection_keywords = ["maybe later", "later", "not now", "reject_intervention", "no", "skip"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in rejection_keywords):
                return True
            if meta.get('button_action') == 'reject_intervention':
                return True
        
        return False
    
    def _check_explicit_activity_intent(self, user_input: str) -> bool:
        """
        Check if user explicitly wants activity/intervention.
        
        Args:
            user_input: User's message
        
        Returns:
            True if user explicitly wants activity/intervention
        """
        user_input_lower = user_input.lower()
        activity_keywords = [
            "activity", "exercise", "practice", "try something", "do something",
            "help me", "what can i do", "how can i", "i want to", "i need to",
            "show me", "give me", "recommend", "suggest", "action", "intervention",
            "habit", "session", "schedule", "calendar", "weekly"
        ]
        return any(keyword in user_input_lower for keyword in activity_keywords)
    
    def _check_activity_redirect_requested(self, chat_history: List[Dict]) -> bool:
        """Check if user has requested activity redirect."""
        if not chat_history:
            return False
        
        redirect_keywords = ["take me to activity", "redirect_to_activity", "go to activity", "show me the activity"]
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        
        for msg, meta in zip(recent_messages, recent_metadata):
            if any(keyword in msg for keyword in redirect_keywords):
                return True
            if meta.get('button_action') == 'redirect_to_activity':
                return True
        
        return False
    
    def _build_intervention_response(
        self,
        base_response: str,
        zone: Optional[str],
        intervention_text: str,
        intent_data: Dict
    ) -> str:
        """
        Build intervention response with program description.
        
        Args:
            base_response: Base response text
            zone: Detected zone
            intervention_text: Intervention text from Excel
            intent_data: Intent data dictionary
        
        Returns:
            Intervention response string
        """
        response = base_response
        
        # Use intervention text from Excel if available, otherwise build default
        if intervention_text:
            response += f"\n\n{intervention_text}"
        else:
            # Build default intervention text based on zone
            if zone and zone in Config.ZONES:
                zone_name = Config.ZONES[zone]['name']
                response += f"\n\nBased on our conversation, I'd like to suggest a personalized program for you. "
                response += f"Start with a 5-minute work stress assessment, then enroll in the 14-module {zone_name} program. "
                response += "Weekly live expert sessions + daily micro-practices (10 min breathwork) + monthly team challenges."
            else:
                response += "\n\nBased on our conversation, I'd like to suggest a personalized program for you. "
                response += "Start with a 5-minute work stress assessment, then enroll in the 14-module program. "
                response += "Weekly live expert sessions + daily micro-practices (10 min breathwork) + monthly team challenges."
        
        response += "\n\nAre you ready to start this journey?"
        
        return response
    
    def _build_intervention_confirmation_response(self, zone: Optional[str]) -> str:
        """Build confirmation response after intervention acceptance."""
        response = "Wonderful! I've added the following to your plan:\n\n"
        response += "✅ 10 min breathwork added to micro habits\n"
        response += "✅ Weekly live sessions added to your calendar\n\n"
        response += "Would you like to start with an activity now?"
        
        return response
    
    def _get_current_stage(self, chat_history: List[Dict]) -> str:
        """
        Determine current conversation stage from history.
        
        Returns:
            Stage string: "initial", "empathetic", "diagnostic_choice_pending", 
                        "diagnostic", "intervention_ready", "intervention_active"
        """
        if not chat_history:
            return "initial"
        
        # Check last few messages for stage indicators
        recent_stages = []
        for msg in chat_history[-5:]:
            meta = msg.get('metadata', {})
            if isinstance(meta, str):
                try:
                    import json
                    meta = json.loads(meta)
                except:
                    meta = {}
            stage = meta.get('conversation_stage', '')
            if stage:
                recent_stages.append(stage)
        
        # Check for specific stages - also check button actions
        for msg in chat_history[-3:]:
            meta = msg.get('metadata', {})
            if isinstance(meta, str):
                try:
                    import json
                    meta = json.loads(meta)
                except:
                    meta = {}
            button_action = meta.get('button_action', '')
            stage = meta.get('conversation_stage', '')
            
            # Check button actions first (most reliable)
            if button_action == 'confirm_dig_deeper':
                return "dig_deeper_confirmation"
            if button_action == 'dig_deeper' and stage != 'dig_deeper_confirmation':
                return "diagnostic"
            if button_action == 'skip_to_next':
                return "intervention_ready"
        
        # Check stages
        if any('diagnostic_continue_choice' in s for s in recent_stages):
            return "diagnostic_continue_choice"
        if any('diagnostic_choice' in s for s in recent_stages):
            return "diagnostic_choice_pending"
        if any('dig_deeper_confirmation' in s for s in recent_stages):
            return "dig_deeper_confirmation"
        if any('diagnostic' in s and 'continue' not in s and 'choice' not in s for s in recent_stages):
            return "diagnostic"
        if any('skip_to_next' in s for s in recent_stages):
            return "intervention_ready"
        if any('intervention' in s or 'micro_habit' in s or 'weekly_session' in s or 'gym_activity' in s for s in recent_stages):
            return "intervention_active"
        
        user_msg_count = len([msg for msg in chat_history if msg.get('role') == 'user' and not msg.get('content', '').startswith('Button clicked:')])
        if user_msg_count == 0:
            return "initial"
        if user_msg_count == 1:
            return "empathetic"
        
        return "empathetic"  # Default to empathetic
    
    def _choose_adaptive_empathy(self, user_input: str, chat_history: List[Dict], mood: str, intent_data: Dict) -> int:
        """
        Choose empathetic response (1-4) adaptively based on context.
        
        Returns:
            Variation number (1-4)
        """
        # Use existing _choose_variation logic but limit to 1-4 (empathetic pool)
        variation = self._choose_variation(user_input, chat_history, mood, intent_data)
        # Ensure it's in empathetic range (1-4)
        if variation > 4:
            variation = random.choice([1, 2, 3, 4])
        return variation
    
    def _choose_adaptive_diagnostic(self, user_input: str, chat_history: List[Dict], mood: str, intent_data: Dict) -> int:
        """
        Choose diagnostic response (3-4) adaptively based on context.
        
        Returns:
            Variation number (3-4)
        """
        # Diagnostic pool is 3-4
        return random.choice([3, 4])
    
    def _check_dig_deeper_chosen(self, chat_history: List[Dict]) -> bool:
        """Check if user chose to dig deeper."""
        if not chat_history:
            return False
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-2:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-2:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if isinstance(meta, str):
                try:
                    import json
                    meta = json.loads(meta)
                except:
                    meta = {}
            if any(keyword in msg for keyword in ["dig deeper", "yes", "explore", "tell me more", "i'd like to"]):
                return True
            if meta.get('button_action') == 'dig_deeper':
                return True
        return False
    
    def _check_skip_chosen(self, chat_history: List[Dict]) -> bool:
        """Check if user chose to skip to next steps."""
        if not chat_history:
            return False
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-2:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-2:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if isinstance(meta, str):
                try:
                    import json
                    meta = json.loads(meta)
                except:
                    meta = {}
            if any(keyword in msg for keyword in ["skip", "next steps", "move on", "not now", "later"]):
                return True
            if meta.get('button_action') == 'skip_to_next':
                return True
        return False
    
    def _check_dig_deeper_confirmed(self, chat_history: List[Dict]) -> bool:
        """Check if user confirmed to proceed with dig deeper (4-step diagnostic)."""
        if not chat_history:
            return False
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-5:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-5:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if isinstance(meta, str):
                try:
                    import json
                    meta = json.loads(meta)
                except:
                    meta = {}
            if any(keyword in msg for keyword in ["yes", "okay", "ok", "proceed", "i'm okay", "sure", "i proceed"]):
                return True
            if meta.get('button_action') == 'confirm_dig_deeper':
                return True
        return False
    
    def _check_diagnostic_continue_chosen(self, chat_history: List[Dict]) -> bool:
        """Check if user chose to continue digging deeper after a diagnostic step."""
        if not chat_history:
            return False
        recent_messages = [msg.get('content', '').lower() for msg in chat_history[-3:] if msg.get('role') == 'user']
        recent_metadata = [msg.get('metadata', {}) for msg in chat_history[-3:] if msg.get('role') == 'user']
        for msg, meta in zip(recent_messages, recent_metadata):
            if isinstance(meta, str):
                try:
                    import json
                    meta = json.loads(meta)
                except:
                    meta = {}
            if any(keyword in msg for keyword in ["dig deeper", "dig deeper further", "continue", "yes", "explore further", "tell me more"]):
                return True
            if meta.get('button_action') == 'dig_deeper' and meta.get('conversation_stage') != 'dig_deeper_confirmation':
                # Check if this is a continue action (not initial dig deeper)
                # Look for previous diagnostic stage in history
                for prev_msg in chat_history[-10:]:
                    prev_meta = prev_msg.get('metadata', {})
                    if isinstance(prev_meta, str):
                        try:
                            prev_meta = json.loads(prev_meta)
                        except:
                            prev_meta = {}
                    if prev_meta.get('conversation_stage') == 'diagnostic' or prev_meta.get('conversation_stage') == 'diagnostic_continue_choice':
                        return True
        return False
    
    def _get_diagnostic_step_count(self, chat_history: List[Dict]) -> int:
        """Count how many diagnostic steps have been completed (max 4)."""
        if not chat_history:
            return 0
        count = 0
        for msg in chat_history:
            meta = msg.get('metadata', {})
            if isinstance(meta, str):
                try:
                    import json
                    meta = json.loads(meta)
                except:
                    meta = {}
            if meta.get('conversation_stage') == 'diagnostic':
                count += 1
        return min(count, 4)
    
    def _enhance_empathetic_response(self, excel_response: str, user_input: str, chat_history: List[Dict], zone: Optional[str], mood: str) -> str:
        """
        Generate empathetic response using OpenAI that is specific to the user's query.
        
        Args:
            excel_response: Reference response from Excel (used as context)
            user_input: User's current message
            chat_history: Conversation history
            zone: Detected zone
            mood: Detected mood
        
        Returns:
            AI-generated response specific to the user's query
        """
        if not self.openai_client or not Config.OPENAI_API_KEY:
            return excel_response if excel_response else "I understand. Can you tell me more about what's on your mind?"
        
        try:
            # Build conversation context
            context = ""
            if chat_history:
                recent_history = chat_history[-5:]
                context = "\n".join([
                    f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                    for msg in recent_history 
                    if not msg.get('content', '').startswith('Button clicked:')
                ])
            
            # Use Excel response as guidance/context, but generate a unique response
            prompt = f"""You are a compassionate mental wellness assistant. Generate a personalized, empathetic response to the user's specific message.

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
User's mood: {mood}
Zone/Area of concern: {zone if zone else "general"}
Reference guidance (use as inspiration, but create your own response): {excel_response if excel_response else "Be empathetic and supportive"}

Generate a brief, empathetic response (2-3 sentences) that:
- Directly addresses what the user said
- Shows understanding and validation
- Is specific to their situation
- Uses natural, conversational language
- Does NOT repeat the reference guidance verbatim

Respond naturally and personally, as if you're a caring friend or coach."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": "You are a compassionate mental wellness assistant who provides personalized, empathetic responses."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.8,
                max_tokens=200
            )
            
            generated_response = response.choices[0].message.content.strip()
            return generated_response if generated_response else excel_response
            
        except Exception as e:
            print(f"Error generating empathetic response with OpenAI: {e}")
            return excel_response if excel_response else "I understand. Can you tell me more about what's on your mind?"
    
    def _determine_response_type_by_intent(self, user_input: str, chat_history: List[Dict], zone: Optional[str], mood: str, current_stage: str) -> str:
        """
        Use LLM to determine the appropriate response type based on user's actual intent.
        This makes the system flexible and intent-driven, not rule-based.
        
        Args:
            user_input: User's current message
            chat_history: Conversation history
            zone: Detected zone
            mood: Detected mood
            current_stage: Current conversation stage
        
        Returns:
            "empathetic", "diagnostic", or "intervention"
        """
        # Check for explicit button actions first (user-initiated flows)
        if self._check_micro_habit_accepted(chat_history) or self._check_weekly_session_accepted(chat_history) or self._check_gym_activity_accepted(chat_history):
            return "intervention"
        
        if self._check_skip_chosen(chat_history) or current_stage in ["intervention_ready", "intervention_offered"]:
            return "intervention"
        
        if self._check_dig_deeper_confirmed(chat_history) and current_stage in ["diagnostic", "dig_deeper_confirmation", "diagnostic_continue_choice"]:
            return "diagnostic"
        
        # Use LLM to understand user's actual intent
        if not self.openai_client or not Config.OPENAI_API_KEY:
            # Fallback: Default to empathetic
            return "empathetic"
        
        try:
            # Build context
            context = ""
            if chat_history:
                recent_history = chat_history[-5:]
                context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                    for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
            
            prompt = f"""You are a mental wellness assistant. Analyze the user's message and determine what type of response they need.

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
User's mood: {mood}
Zone: {zone if zone else "general"}
Current conversation stage: {current_stage}

Based on the user's message, determine what they actually need:
- "empathetic": User is expressing emotions, feelings, needs comfort, support, or validation
- "diagnostic": User is providing information, describing situations, answering questions, or seems ready to explore deeper
- "intervention": User is asking for help, solutions, activities, wants to take action, or explicitly requesting resources/tools

Respond with ONLY one word: "empathetic", "diagnostic", or "intervention"."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=15
            )
            
            decision = response.choices[0].message.content.strip().lower()
            if "intervention" in decision:
                return "intervention"
            elif "diagnostic" in decision:
                return "diagnostic"
            else:
                return "empathetic"
                
        except Exception as e:
            print(f"Error in LLM intent determination: {e}")
            # Fallback to empathetic
            return "empathetic"
    
    def _generate_intent_based_response(self, user_input: str, chat_history: List[Dict], zone: Optional[str], mood: str) -> str:
        """
        Generate a response using OpenAI based on user's intent when no Excel response is available.
        
        Args:
            user_input: User's current message
            chat_history: Conversation history
            zone: Detected zone
            mood: Detected mood
        
        Returns:
            Generated response string
        """
        if not self.openai_client or not Config.OPENAI_API_KEY:
            return "I understand. Can you tell me more about what's on your mind?"
        
        try:
            context = ""
            if chat_history:
                recent_history = chat_history[-3:]
                context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                    for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
            
            prompt = f"""You are a compassionate mental wellness assistant. Respond to the user's message naturally and helpfully.

User's message: "{user_input}"
Recent context: {context if context else "None"}
User's mood: {mood}
Zone: {zone if zone else "general"}

Provide a helpful, empathetic response that addresses what the user is asking. Keep it brief (2-3 sentences max)."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
                max_tokens=150
            )
            
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"Error generating intent-based response: {e}")
            return "I understand. Can you tell me more about what's on your mind?"
    
    def _decide_response_type_with_llm(self, user_input: str, chat_history: List[Dict], zone: Optional[str], mood: str) -> str:
        """
        Use LLM to decide whether the next response should be empathetic or diagnostic.
        
        Args:
            user_input: User's current message
            chat_history: Conversation history
            zone: Detected zone
            mood: Detected mood
        
        Returns:
            "empathetic" or "diagnostic"
        """
        if not self.openai_client or not Config.OPENAI_API_KEY:
            # Fallback: Default to diagnostic after confirmation
            return "diagnostic"
        
        try:
            # Build context
            context = ""
            if chat_history:
                recent_history = chat_history[-5:]
                context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                    for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
            
            prompt = f"""You are a mental wellness assistant. The user has just confirmed they want to proceed with deeper exploration.

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
User's mood: {mood}
Zone: {zone if zone else "general"}

Based on the user's message and context, decide whether the next response should be:
- "empathetic": If the user is expressing emotions, needs comfort, or sharing feelings
- "diagnostic": If the user is providing information, describing situations, or ready for questions

Respond with ONLY one word: either "empathetic" or "diagnostic"."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=10
            )
            
            decision = response.choices[0].message.content.strip().lower()
            if "empathetic" in decision:
                return "empathetic"
            elif "diagnostic" in decision:
                return "diagnostic"
            else:
                # Default to diagnostic if unclear
                return "diagnostic"
                
        except Exception as e:
            print(f"Error in LLM response type decision: {e}")
            # Fallback to diagnostic
            return "diagnostic"
    
    def _enhance_diagnostic_response(self, excel_response: str, user_input: str, chat_history: List[Dict], zone: Optional[str], mood: str) -> str:
        """
        Generate diagnostic response continuation using OpenAI (Excel text shown first, then this enhancement).
        
        Args:
            excel_response: Reference response from Excel (already shown to user)
            user_input: User's current message
            chat_history: Conversation history
            zone: Detected zone
            mood: Detected mood
        
        Returns:
            AI-generated diagnostic continuation (not the full response, just the enhancement)
        """
        if not self.openai_client or not Config.OPENAI_API_KEY:
            # Fallback: Return empty (Excel already shown)
            return ""
        
        try:
            # Build conversation context
            context = ""
            if chat_history:
                recent_history = chat_history[-5:]
                context = "\n".join([
                    f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                    for msg in recent_history 
                    if not msg.get('content', '').startswith('Button clicked:')
                ])
            
            # Generate a diagnostic continuation that follows the Excel text
            prompt = f"""You are a compassionate mental wellness assistant. The user has just received this diagnostic question: "{excel_response}"

Now generate a brief continuation (1-2 sentences) that:
- Builds on the Excel question naturally
- Asks a thoughtful follow-up question to understand their situation better
- Shows you're listening and want to help
- Is specific to their message: "{user_input}"
- Uses natural, conversational language
- Does NOT repeat the Excel question

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
User's mood: {mood}
Zone/Area of concern: {zone if zone else "general"}

Generate a brief continuation that naturally follows the Excel question."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": "You are a compassionate mental wellness assistant who asks thoughtful diagnostic questions to understand users' situations."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.8,
                max_tokens=150
            )
            
            generated_response = response.choices[0].message.content.strip()
            return generated_response if generated_response else ""
            
        except Exception as e:
            print(f"Error enhancing diagnostic response: {e}")
            return ""
    
    def _enhance_intervention_response(self, excel_response: str, user_input: str, chat_history: List[Dict], zone: Optional[str]) -> str:
        """
        Generate intervention response using OpenAI that is specific to the user's query.
        
        Args:
            excel_response: Reference response from Excel (used as context)
            user_input: User's current message
            chat_history: Conversation history
            zone: Detected zone
        
        Returns:
            AI-generated intervention response specific to the user's query
        """
        if not self.openai_client or not Config.OPENAI_API_KEY:
            return excel_response if excel_response else ""
        
        try:
            # Build conversation context
            context = ""
            if chat_history:
                recent_history = chat_history[-5:]
                context = "\n".join([
                    f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                    for msg in recent_history 
                    if not msg.get('content', '').startswith('Button clicked:')
                ])
            
            # Generate personalized intervention response
            prompt = f"""You are a supportive mental wellness assistant. Generate a personalized intervention response to help the user.

User's current message: "{user_input}"
Recent conversation context: {context if context else "None"}
Zone/Area of concern: {zone if zone else "general"}
Reference guidance (use as inspiration, but create your own response): {excel_response if excel_response else "Offer supportive intervention options"}

Generate a brief, supportive intervention response (2-3 sentences) that:
- Directly addresses what the user needs
- Offers helpful support options
- Is specific to their situation
- Uses natural, conversational language
- Does NOT repeat the reference guidance verbatim

Respond naturally as a caring coach or counselor would."""

            response = self.openai_client.chat.completions.create(
                model=Config.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": "You are a supportive mental wellness assistant who provides personalized intervention responses."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.8,
                max_tokens=200
            )
            
            generated_response = response.choices[0].message.content.strip()
            return generated_response if generated_response else excel_response
            
        except Exception as e:
            print(f"Error generating intervention response with OpenAI: {e}")
            return excel_response if excel_response else ""
    
    def _get_default_response(self, zone: Optional[str], user_message_count: int = 0, chat_history: List[Dict] = None, user_input: str = "") -> Dict[str, Any]:
        """Get default response when intent is not found - use OpenAI to respond to any question."""
        if chat_history is None:
            chat_history = []
        
        # Use OpenAI to generate a response to any user question
        if self.openai_client and Config.OPENAI_API_KEY and user_input:
            try:
                context = ""
                if chat_history:
                    recent_history = chat_history[-5:]
                    context = "\n".join([f"{msg.get('role', 'user')}: {msg.get('content', '')}" 
                                        for msg in recent_history if not msg.get('content', '').startswith('Button clicked:')])
                
                # Determine response type based on conversation stage
                current_stage = self._get_current_stage(chat_history)
                if current_stage in ["diagnostic", "dig_deeper_confirmation", "diagnostic_continue_choice"]:
                    # Diagnostic phase - use Excel response if available, then AI
                    excel_response = "I'd like to understand your situation better. Can you tell me more about what's happening?"
                    full_response = self._enhance_diagnostic_response(excel_response, user_input, chat_history, zone, "neutral")
                elif user_message_count < 2:
                    # Empathetic phase - use Excel response if available, then AI
                    excel_response = "I understand. Can you tell me more about what's on your mind?"
                    full_response = self._enhance_empathetic_response(excel_response, user_input, chat_history, zone, "neutral")
                else:
                    # General response using OpenAI
                    prompt = f"""You are a compassionate mental wellness assistant. The user asked: "{user_input}"

Recent conversation: {context if context else "None"}
Zone: {zone if zone else "general"}

Provide a helpful, empathetic response. Keep it brief (2-3 sentences max)."""

                    response = self.openai_client.chat.completions.create(
                        model=Config.OPENAI_MODEL,
                        messages=[{"role": "user", "content": prompt}],
                        temperature=0.7,
                        max_tokens=150
                    )
                    full_response = response.choices[0].message.content.strip()
            except Exception as e:
                print(f"Error generating default response with OpenAI: {e}")
                full_response = "I understand. Can you tell me more about what's on your mind?"
        else:
            full_response = "I understand. Can you tell me more about what's on your mind?"
        
        zone_activation = self._get_zone_activation_suggestion(zone)
        if zone_activation is None:
            zone_activation = {"suggested": False, "zone": None}
        
        # Don't provide link if still in diagnostic phase
        if user_message_count < Config.MIN_CONVERSATIONS_BEFORE_LINK:
            return {
                "response": full_response,
                "variation_number": 1,
                "link_type": None,
                "link_url": None,
                "zone_activation": zone_activation,
                "intent_id": "DEFAULT",
                "conversation_stage": "empathetic" if user_message_count < 2 else "diagnostic",
                "action_buttons": None,
                "intervention_text": None,
                "activity_url": None
            }
        
        link_url = self._get_link_url(zone, "mind_gym")
        full_response = f"{full_response}\n\nWould you like to explore this further? Check out the Mind Gym: {link_url}"
        
        return {
            "response": full_response,
            "variation_number": 1,
            "link_type": "mind_gym",
            "link_url": link_url,
            "zone_activation": zone_activation,
            "intent_id": "DEFAULT",
            "conversation_stage": "link_provided",
            "action_buttons": None,
            "intervention_text": None,
            "activity_url": None
        }

