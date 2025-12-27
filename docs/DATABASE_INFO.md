# Database Information

## Current Database: LanceDB

The chatbot system now uses **LanceDB** for storage instead of JSON files. Each user has separate, isolated context.

## Database Schema

### Tables

1. **conversations**
   - Stores all conversation messages
   - Columns:
     - `user_id` (string): Unique user identifier
     - `message_id` (string): Unique message identifier
     - `role` (string): 'user' or 'assistant'
     - `content` (string): Message content
     - `timestamp` (string): ISO format timestamp
     - `metadata` (string): JSON string with intent_id, zone, mood, etc.
     - `created_at` (timestamp): Creation timestamp

2. **user_profiles**
   - Stores user profile information
   - Columns:
     - `user_id` (string): Unique user identifier
     - `profile_key` (string): Profile key
     - `profile_value` (string): JSON string with profile value
     - `updated_at` (timestamp): Last update timestamp

3. **nudges**
   - Stores proactive nudges for users
   - Columns:
     - `user_id` (string): Unique user identifier
     - `nudge_id` (string): Unique nudge identifier
     - `message` (string): Nudge message
     - `scheduled_time` (string): ISO format scheduled time
     - `nudge_type` (string): Type of nudge
     - `zone` (string): Associated zone
     - `link_url` (string): Link URL
     - `status` (string): 'pending' or 'sent'
     - `created_at` (string): Creation timestamp
     - `sent_at` (string): Sent timestamp

4. **user_schedules**
   - Stores user schedule information
   - Columns:
     - `user_id` (string): Unique user identifier
     - `schedule_key` (string): Schedule key
     - `schedule_value` (string): JSON string with schedule value
     - `updated_at` (timestamp): Last update timestamp

## User Isolation

Each user's data is completely isolated using the `user_id` field:
- All queries filter by `user_id`
- No cross-user data access
- Each user has their own conversation history, profile, nudges, and schedule

## Database Location

Default location: `lancedb_data/` directory in the project root
Can be configured via `LANCEDB_PATH` environment variable

## SQL-like Operations

While LanceDB doesn't use SQL, here are the equivalent operations:

### Insert Conversation Message
```python
storage.add_message(
    user_id="user123",
    message_id="msg_001",
    role="user",
    content="Hello",
    metadata={"intent_id": "INT001"},
    timestamp="2024-01-01T12:00:00"
)
```

### Select Messages for User
```python
messages = storage.get_messages(user_id="user123", limit=10, order_by="desc")
```

### Update User Profile
```python
storage.update_profile(user_id="user123", key="zone_preferences", value={"resilience": 5})
```

### Delete All Messages for User
```python
storage.clear_messages(user_id="user123")
```

### Insert Nudge
```python
storage.add_nudge(
    user_id="user123",
    nudge_id="nudge_001",
    message="Time for focus!",
    scheduled_time="2024-01-01T14:00:00",
    nudge_type="reminder",
    zone="focus"
)
```

### Select Pending Nudges
```python
nudges = storage.get_nudges(user_id="user123", status="pending")
```

### Update Nudge Status
```python
storage.update_nudge_status(user_id="user123", nudge_id="nudge_001", status="sent")
```

## Migration from JSON Files

The system has been migrated from JSON files to LanceDB:
- Old: `memory_{user_id}.json` → New: `conversations` table
- Old: `nudges_{user_id}.json` → New: `nudges` table

No manual migration needed - the system will create new LanceDB tables on first run.

