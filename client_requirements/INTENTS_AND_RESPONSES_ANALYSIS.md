# Intents and Response Packs Analysis

## Overview

This document provides a comprehensive analysis of the `Intents-and-Response-Packs-Formatted.xlsx` file and explains how it's integrated into the Mindn chatbot system to provide psychologist-guided, intent-aware mental health support.

## Excel File Structure

The Excel file contains **two main sheets** that work together to provide structured intent detection and response generation:

### 1. INTENTS Sheet

**Purpose**: Defines user intent categories and example queries that match each intent.

**Structure**:
- **Intent Type**: The name/category of the intent (e.g., `stress_decompress`, `anxiety_general`, `sleep_initiation`)
- **Role**: The user role this intent applies to (e.g., `SALES`, `DEV`, `HC`, `GZ`)
- **User Query**: Example user messages that match this intent

**Example Intent Categories**:
- **Stress Management**: `stress_decompress`, `stress_unwind`, `stress_release_tension`, `stress_body_scan`, `stress_midday_reset`
- **Negative Emotions**: `neg_let_go`, `neg_self_acceptance`, `neg_accept_situation`, `neg_anger`, `neg_fear`, `neg_rejection`
- **Anxiety**: `anxiety_general`, `anxiety_overthinking`, `anxiety_change`, `anxiety_public_speaking`, `anxiety_intense_emotion`
- **Sleep**: `sleep_initiation`, `sleep_maintenance`, `sleep_quality_reboot`
- **Energy**: `energy_midday_crash`, `energy_start_day`
- **Emotion Regulation**: `emotion_identify`, `emotion_control_peak`
- **Mental Fatigue**: `mental_fatigue_clear`, `mental_fatigue_break`
- **Attention**: `attention_boost_now`, `attention_stamina`, `attention_distraction_control`
- **Creative Thinking**: `creative_spark`, `creative_block_reset`
- **Critical Thinking**: `critical_reasoning_clarity`, `abstract_expand_view`, `analytical_break_down`
- **Problem Solving**: `problem_solve_now`
- **Workload Management**: `workload_overwhelm`, `deadline_control`, `procrastination_start_now`, `procrastination_decide`
- **Perfectionism**: `perfectionism_release`, `perfectionism_feedback_resilience`
- **Impulsivity**: `impulse_control_pause`, `impulse_urgency_reframe`
- **Anger Management**: `anger_diffuse_now`, `anger_values_alignment`
- **ADHD Support**: `adhd_start_task`, `adhd_distract_recovery`
- **Mood**: `mood_low_activation`, `mood_emotional_balance`
- **Burnout**: `burnout_detect_support`, `burnout_restore_energy`
- **Social Anxiety**: `social_confidence`, `social_judgment_fear`

### 2. RESPONSES Sheet

**Purpose**: Contains structured response components that serve as building blocks for crafting appropriate responses to each intent.

**Response Component Structure**:
Each intent has a complete response pack containing:

1. **Empathy Sentence**: Validating and empathetic opening statement
   - Example: "Your mind is still working — we'll guide it into rest mode."

2. **Micro-Action**: Quick, actionable behavioral step
   - Example: "4–7 breathing + soften eyes"

3. **Tool**: Specific Mind-N tool or technique mapping
   - Example: "Sleep → Fall Asleep Faster"

4. **Format**: Delivery method (audio/visual/worksheet/game)
   - Example: "Calming audio"

5. **Duration**: Expected time commitment
   - Example: "7–10 min"

6. **Follow-up Question**: Engagement question to check progress
   - Example: "Did thoughts slow down even a little?"

7. **Safety Trigger**: Warning signs that may require escalation
   - Example: "Insomnia >2 weeks"

## Current Integration

### Conversion Process

The Excel file is automatically converted to JavaScript/JSON formats using the conversion script:

```bash
cd backend
npm run convert-intents
```

This generates:
- `backend/src/data/intentsAndResponses.json` - JSON format
- `backend/src/data/intentsAndResponses.js` - JavaScript module
- `backend/src/data/langChainIntents.json` - LangChain-compatible format

### Intent Detection System

**Location**: `backend/src/services/intentService.js`

**How It Works**:
1. **Keyword Matching**: Uses exact phrase matching and word overlap scoring
2. **Role-Based Matching**: Considers user roles (SALES, DEV, HC, GZ)
3. **Scoring Algorithm**:
   - Exact phrase match: +10 points
   - Word overlap: +2 points per common word (length > 3)
   - Role mention: +3 points
4. **Top 3 Matches**: Returns the top 3 matching intents for each user message

### AI Service Integration

**Location**: `backend/src/services/aiService.js`

**Integration Flow**:
1. User sends a message
2. `intentService.findMatchingIntents()` detects relevant intents
3. System prompt is enhanced with detected intent information
4. AI generates response using intent context + response components
5. Response is personalized based on user's role, memories, and context

## How It's Useful for the Program

### 1. **Intent Detection & Understanding**

**Benefits**:
- Provides structured way to understand user needs
- Maps user messages to psychologist-defined intent categories
- Enables role-based personalization (SALES, DEV, HC, GZ)
- Improves AI's understanding of mental health contexts

**Example**:
- User: "I'm still wired after calls — help me unwind."
- Detected Intent: `stress_unwind`
- AI Response: Tailored to stress unwinding with appropriate empathy, micro-actions, and tools

### 2. **Structured Response Generation**

**Benefits**:
- Ensures consistent response quality
- Provides psychologist-approved response templates
- Includes all necessary components (empathy, actions, tools, safety)
- Maintains therapeutic best practices

**Response Components Include**:
- Empathy sentences for validation
- Micro-actions for immediate relief
- Tool recommendations for deeper support
- Format specifications (audio/visual/worksheet/game)
- Duration expectations
- Follow-up questions for engagement
- Safety triggers for risk assessment

### 3. **Role-Based Personalization**

**Benefits**:
- Adapts responses to different professional contexts
- Considers role-specific stressors and challenges
- Provides relevant examples and scenarios

**Supported Roles**:
- **SALES**: Sales professionals dealing with targets, client interactions, rejection
- **DEV**: Developers facing coding challenges, deadlines, technical stress
- **HC**: Healthcare workers managing patient care, emotional fatigue, shift work
- **GZ**: General users with diverse mental health needs

### 4. **Safety & Compliance**

**Benefits**:
- Built-in safety triggers for risk assessment
- Identifies when escalation may be needed
- Examples: "Insomnia >2 weeks", "Panic attacks", "Self-harm statements"
- Helps maintain ethical boundaries and appropriate care levels

### 5. **Therapeutic Best Practices**

**Benefits**:
- Incorporates evidence-based techniques (CBT, ACT, mindfulness)
- Provides structured therapeutic interventions
- Includes appropriate empathy and validation
- Follows psychologist-defined protocols

## Current Usage Flow

```
User Message
    ↓
Intent Detection (keyword matching + semantic similarity)
    ↓
Top 3 Matching Intents Identified
    ↓
System Prompt Enhanced with Intent Context
    ↓
Response Components Retrieved
    ↓
AI Generates Personalized Response
    ↓
Response Includes:
- Empathy sentence
- Micro-action
- Tool recommendation
- Format & duration
- Follow-up question
- Safety considerations
```

## Potential Improvements

### 1. **Better Intent-to-Response Mapping**

**Current State**: Response components are stored generically in the RESPONSES sheet but not directly linked to specific intents.

**Improvement**: Create explicit mappings between intents and their corresponding response packs, allowing the system to retrieve the exact response components for each detected intent.

**Implementation**:
- Parse RESPONSES sheet to identify intent-specific response packs
- Create mapping structure: `intent_name → response_pack`
- Update `getResponseComponents()` to return intent-specific components

### 2. **Enhanced Intent Detection**

**Current State**: Uses keyword matching and basic semantic similarity.

**Improvements**:
- **Embedding-Based Similarity**: Use OpenAI embeddings or similar to find semantic matches
- **Context-Aware Detection**: Consider conversation history and user context
- **Confidence Scoring**: Provide confidence scores for intent matches
- **Multi-Intent Detection**: Better handling of messages that match multiple intents

### 3. **Response Component Integration**

**Current State**: Response components are available but not systematically integrated into AI responses.

**Improvements**:
- **Structured Response Generation**: Use response components as templates
- **Component Selection**: Intelligently select relevant components based on user context
- **Format Adaptation**: Adapt response format (audio/visual/worksheet) based on user preferences
- **Tool Linking**: Directly link to Mind-N tools mentioned in response components

### 4. **Role-Based Filtering**

**Current State**: Roles are tracked but not actively used to filter intents.

**Improvements**:
- **User Role Storage**: Store user roles in user profile
- **Role-Based Intent Filtering**: Prioritize intents relevant to user's role
- **Role-Specific Examples**: Show role-specific examples in responses

### 5. **Safety Trigger Monitoring**

**Current State**: Safety triggers are stored but not actively monitored.

**Improvements**:
- **Automatic Detection**: Scan user messages for safety trigger keywords
- **Escalation Workflow**: Implement escalation process when safety triggers detected
- **Risk Assessment**: Score risk level based on multiple factors
- **Professional Referral**: Provide appropriate referral resources

### 6. **Analytics & Learning**

**Current State**: No tracking of intent detection accuracy or response effectiveness.

**Improvements**:
- **Intent Detection Logging**: Track which intents are detected for which messages
- **User Feedback**: Allow users to indicate if detected intent was correct
- **Response Effectiveness**: Track which response components are most effective
- **Continuous Improvement**: Use data to refine intent detection and response generation

## File Locations

### Source Files
- **Excel File**: `client_requirements/Intents-and-Response-Packs-Formatted.xlsx`
- **Conversion Script**: `backend/scripts/convertIntentsToScript.js`
- **Intent Service**: `backend/src/services/intentService.js`
- **AI Service**: `backend/src/services/aiService.js`

### Generated Files
- **JSON Format**: `backend/src/data/intentsAndResponses.json`
- **JS Module**: `backend/src/data/intentsAndResponses.js`
- **LangChain Format**: `backend/src/data/langChainIntents.json`

### Documentation
- **Intent System Docs**: `docs/INTENT_SYSTEM.md`
- **This Analysis**: `client_requirements/INTENTS_AND_RESPONSES_ANALYSIS.md`

## Usage Examples

### Example 1: Stress Decompression

**User Message**: "Targets drained me — help me decompress so I can restart fresh."

**Detected Intent**: `stress_decompress`

**Response Components**:
- **Empathy**: "Your mind worked hard — let's help your body release it."
- **Micro-Action**: "Belly breathing — long slow exhale"
- **Tool**: "Managing Stressful Days → Relaxation"
- **Format**: "Audio"
- **Duration**: "2–5 min"
- **Follow-up**: "Where do you feel stress easing?"
- **Safety**: "Stress > 8/10 repeatedly"

### Example 2: Sleep Initiation

**User Message**: "My brain is replaying the day — help me sleep."

**Detected Intent**: `sleep_initiation`

**Response Components**:
- **Empathy**: "Your mind is still working — we'll guide it into rest mode."
- **Micro-Action**: "4–7 breathing + soften eyes"
- **Tool**: "Sleep → Fall Asleep Faster"
- **Format**: "Calming audio"
- **Duration**: "7–10 min"
- **Follow-up**: "Did thoughts slow down even a little?"
- **Safety**: "Insomnia >2 weeks"

### Example 3: Anxiety Management

**User Message**: "Pressure from clients is making me anxious — help me calm down."

**Detected Intent**: `anxiety_general`

**Response Components**:
- **Empathy**: "Anxiety is your alarm system — we lower its volume."
- **Micro-Action**: "3–5 breathing"
- **Tool**: "Anxiety Relief"
- **Format**: "Audio"
- **Duration**: "2–5 min"
- **Follow-up**: "What was anxiety warning against?"
- **Safety**: "Impaired daily functioning"

## Conclusion

The `Intents-and-Response-Packs-Formatted.xlsx` file is a **critical component** of the Mindn chatbot system, providing:

1. **Structured Intent Detection**: Psychologist-defined categories for understanding user needs
2. **Evidence-Based Responses**: Therapeutic best practices built into response templates
3. **Role-Based Personalization**: Context-aware support for different professional roles
4. **Safety Mechanisms**: Built-in triggers for risk assessment and escalation
5. **Scalability**: Easy to update and expand as new intents and responses are developed

The system is **already functional** and integrated, providing a solid foundation for psychologist-guided mental health support. With the suggested improvements, it can become even more effective at providing personalized, evidence-based mental health assistance.

## Next Steps

1. **Review Current Implementation**: Test intent detection accuracy with various user messages
2. **Implement Improvements**: Prioritize and implement suggested enhancements
3. **Gather Feedback**: Collect user feedback on response quality and relevance
4. **Iterate**: Continuously refine intent detection and response generation based on data
5. **Expand**: Add new intents and response packs as needed based on user needs

---

**Last Updated**: December 2025  
**Maintained By**: Development Team  
**Contact**: See project documentation for support

