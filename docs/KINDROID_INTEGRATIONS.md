# Kindroid-Inspired Features in Mindn 2.0

This document outlines how Mindn 2.0 incorporates features inspired by Kindroid's architecture and functionality.

## 1. Cascaded Memory System

### Overview
Mindn 2.0 implements a multi-layered memory system similar to Kindroid's Cascaded Memory architecture.

### Memory Layers

#### Layer 1: AI Backstory (2,500 characters)
- **Purpose**: Defines the AI mentor's core personality and role
- **Storage**: `user_context_memory.ai_backstory`
- **Usage**: Always active in conversation context
- **Customization**: **FIXED** - Users cannot modify the AI's personality/role (unlike Kindroid). The backstory is set to a professional mentoring role and cannot be changed.

#### Layer 2: Key Memories (1,000 characters)
- **Purpose**: Critical user information that should always be remembered
- **Storage**: `user_context_memory.key_memories`
- **Usage**: Consistently referenced in all interactions
- **Management**: User can add/edit key memories manually

#### Layer 3: User Preferences
- **Purpose**: User preferences and settings
- **Storage**: `user_context_memory.preferences` (JSONB)
- **Usage**: Personalizes tool suggestions and responses

#### Layer 4: Chat Summary
- **Purpose**: Summary of recent conversations
- **Storage**: `user_context_memory.chat_summary`
- **Update Frequency**: Every 10 messages
- **Usage**: Provides context for recent interactions

#### Layer 5: Journal Entries
- **Purpose**: Flexible, keyword-triggered memories
- **Storage**: `journal_entries` table
- **Features**:
  - Keyword-based recall
  - Categorization (work, personal, goals, etc.)
  - Can be added, edited, or removed dynamically
- **Usage**: Contextual recall based on conversation topics

#### Layer 6: AI-Generated Memories
- **Purpose**: Automatically created from conversations
- **Storage**: `ai_generated_memories` table
- **Features**:
  - Importance scoring (0-1)
  - Keyword indexing for selective recall
  - Access tracking (last_accessed, access_count)
- **Generation**: Automatically created every 10 messages
- **Usage**: Intelligently retrieved based on conversation context

### Selective Recall
The system uses keyword extraction and importance scoring to retrieve only relevant memories for each conversation, reducing token usage while maintaining context.

## 2. Proactive Mode

### Overview
Inspired by Kindroid's Proactive Mode, Mindn 2.0 can initiate conversations and send nudges.

### Features

#### Automatic Nudges
- **Tool Completion Reminders**: Nudges users about incomplete tool suggestions
- **Check-ins**: Reaches out when user's mood is low
- **Reconnection Messages**: Reconnects with inactive users
- **Time-Based Activities**: Suggests activities based on preferred times

#### Configuration
- **Toggle**: Users can enable/disable proactive mode
- **Frequency Control**: Minimum 6 hours between proactive messages
- **Smart Timing**: Respects user's preferred activity times

#### Implementation
- Service: `backend/src/services/proactiveService.js`
- Endpoint: `PUT /api/memory/proactive`
- Scheduled Task: Can be run via cron job or scheduled task

## 3. Memory Management

### Features
- **Edit/Update**: Users can modify backstory, key memories, and journal entries
- **Delete**: Remove AI-generated memories that are no longer relevant
- **View All Layers**: Access all memory layers via `/api/memory/layers`
- **Keyword Management**: Add keywords to journal entries for better recall

## 4. Context Awareness

### Features
- **Multi-Topic Discussions**: Seamlessly switch between topics
- **Conversation History**: Full history accessible across sessions
- **Mood Tracking**: Analyzes sentiment and mood from each message
- **Behavior Patterns**: Tracks user engagement and activity patterns

## 5. Personalization

### Features
- **Personality Customization**: Customize AI companion's backstory
- **Response Style**: Adapts to user's communication preferences
- **Tool Suggestions**: Personalized based on mood, preferences, and history
- **Time Awareness**: Suggests activities based on time of day and user patterns

## Implementation Details

### Database Schema
Enhanced schema includes:
- `user_context_memory` table with cascaded memory fields
- `journal_entries` table for keyword-triggered memories
- `ai_generated_memories` table for auto-generated memories
- Indexes on keywords for efficient recall

### API Endpoints

#### Memory Management
- `GET /api/memory/layers` - Get all memory layers
- `GET /api/memory/backstory` - Get AI backstory (read-only - users cannot modify)
- `PUT /api/memory/key-memories` - Update key memories
- `POST /api/memory/journal` - Add journal entry
- `GET /api/memory/journal` - Get journal entries
- `DELETE /api/memory/ai-memory/:id` - Delete AI memory
- `PUT /api/memory/proactive` - Toggle proactive mode

**Note**: Backstory update endpoint removed - Mindn 2.0 maintains a fixed mentoring personality that users cannot customize.

### Services

#### memoryService.js
- `getRelevantMemories()` - Selective recall based on context
- `generateAIMemory()` - Auto-generate memories from conversations
- `updateKeyMemory()` - Update key memories
- `addJournalEntry()` - Add journal entries
- ~~`updateBackstory()`~~ - **Removed** - Backstory is fixed as mentoring role

#### proactiveService.js
- `shouldSendProactiveMessage()` - Check if proactive message needed
- `generateProactiveMessage()` - Generate proactive message
- `getPendingProactiveMessages()` - Get all pending proactive messages

## Differences from Kindroid

While inspired by Kindroid, Mindn 2.0 has some key differences:

1. **Fixed Mentor Role**: Unlike Kindroid where users customize character personalities, Mindn 2.0 has a **fixed mentoring personality**. Users cannot modify the AI's backstory, personality, or role - it's always a professional mental health and productivity mentor.

2. **Focus**: Mental health and productivity vs. general companionship

3. **Tool Integration**: Direct integration with 400+ mental health tools

4. **Progress Tracking**: Built-in dashboard for tracking progress

5. **Mood Analysis**: Automatic mood detection and tracking

6. **Time Awareness**: Time-based activity suggestions specific to mental health

7. **Professional Relationship**: The AI maintains a professional mentor-client relationship rather than a character-based companion relationship

## Future Enhancements

Potential features to add (inspired by Kindroid):
- Voice communication
- Visual avatars
- Group chat capabilities
- Enhanced memory capacity for premium users
- Memory export/import

## References

- Kindroid Documentation: See `docs/Kindroid_Documentation.md`
- Kindroid Memory System: Lines 130-162
- Kindroid Proactive Mode: Lines 117-118

