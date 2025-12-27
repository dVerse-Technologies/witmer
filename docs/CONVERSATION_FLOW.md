# Conversation Flow - Diagnostic to Link Sharing

## Overview

The chatbot now follows a structured conversation flow:

1. **Diagnostic Phase (First 3 messages)**: Understanding user, asking questions, providing motivation - NO links
2. **Permission Request (After 3 messages)**: Ask user permission to share link
3. **Link Sharing (After permission)**: Share link if user agrees

## Flow Details

### Phase 1: Diagnostic Conversations (Messages 1-3)

**Goal**: Understand user perspective, thoughts, and feelings

**Behavior**:
- Asks diagnostic questions based on detected zone
- Provides motivational messages
- No links are shared
- Focus on empathy and understanding

**Example Questions by Zone**:
- **Resilience**: "How do you typically handle pressure or stress?"
- **Creativity**: "What kind of creative challenges are you facing?"
- **Focus**: "What types of distractions affect you most?"
- **Synergy**: "What communication challenges are you experiencing?"

**Motivational Messages**:
- "Remember, you're taking a positive step by reaching out. That shows strength."
- "It's completely normal to face challenges. What matters is how we navigate through them."
- "Every challenge is an opportunity to grow and learn more about yourself."

### Phase 2: Permission Request (After 3 messages)

**Goal**: Ask user if they want the link

**Behavior**:
- After 3 user messages, bot asks: "I have a Mind Gym link that might offer some valuable resources for you. Would you like me to share it?"
- Waits for user response (yes/no)

**User Permission Keywords**:
- Yes: "yes", "okay", "ok", "sure", "please", "share", "send", "give", "i'd like", "i want", "go ahead"
- No: "no", "not", "don't", "later", "wait", "not now"

### Phase 3: Link Sharing (After Permission)

**Goal**: Share the link when user agrees

**Behavior**:
- Provides the Mind Gym or Mind-N App link
- Includes zone context
- Encourages user to explore

## Configuration

In `config.py`:
```python
MIN_CONVERSATIONS_BEFORE_LINK = 3  # Change this to adjust when link is requested
```

## Response Fields

The response includes:
- `conversation_stage`: "diagnostic", "permission_requested", or "link_provided"
- `link_url`: Only provided after user gives permission
- `response`: Diagnostic questions in early stages, permission request after 3 messages, link after permission

