# Database Statements and Information

## Database: LanceDB

**Current Implementation:** The chatbot system uses **LanceDB** for persistent storage with separate context for each user.

## Database Location

- **Default Path:** `lancedb_data/` directory in project root
- **Configurable via:** `LANCEDB_PATH` environment variable in `.env` file

## Database Schema

### Table: `conversations`
Stores all conversation messages with user isolation.

**Columns:**
- `user_id` (string) - Primary filter for user isolation
- `message_id` (string) - Unique message identifier
- `role` (string) - 'user' or 'assistant'
- `content` (string) - Message content
- `timestamp` (string) - ISO format timestamp
- `metadata` (string) - JSON string containing intent_id, zone, mood, keywords
- `created_at` (timestamp) - Database creation timestamp

**Equivalent SQL:**
```sql
CREATE TABLE conversations (
    user_id VARCHAR,
    message_id VARCHAR,
    role VARCHAR,
    content VARCHAR,
    timestamp VARCHAR,
    metadata VARCHAR,
    created_at TIMESTAMP
);
```

**Operations:**
```python
# INSERT
storage.add_message(user_id, message_id, role, content, metadata, timestamp)

# SELECT WHERE user_id = 'user123' ORDER BY timestamp DESC LIMIT 20
messages = storage.get_messages(user_id, limit=20, order_by="desc")

# DELETE WHERE user_id = 'user123'
storage.clear_messages(user_id)
```

---

### Table: `user_profiles`
Stores user profile information as key-value pairs.

**Columns:**
- `user_id` (string) - Primary filter for user isolation
- `profile_key` (string) - Profile key name
- `profile_value` (string) - JSON string with profile value
- `updated_at` (timestamp) - Last update timestamp

**Equivalent SQL:**
```sql
CREATE TABLE user_profiles (
    user_id VARCHAR,
    profile_key VARCHAR,
    profile_value VARCHAR,
    updated_at TIMESTAMP
);
```

**Operations:**
```python
# INSERT/UPDATE (upsert)
storage.update_profile(user_id, "zone_preferences", {"resilience": 5, "creativity": 3})

# SELECT WHERE user_id = 'user123'
profile = storage.get_profile(user_id)
```

---

### Table: `nudges`
Stores proactive nudges for users.

**Columns:**
- `user_id` (string) - Primary filter for user isolation
- `nudge_id` (string) - Unique nudge identifier
- `message` (string) - Nudge message text
- `scheduled_time` (string) - ISO format scheduled time
- `nudge_type` (string) - Type of nudge (reminder, check_in, zone_suggestion)
- `zone` (string) - Associated zone (resilience, creativity, focus, synergy)
- `link_url` (string) - Link URL to suggest
- `status` (string) - 'pending' or 'sent'
- `created_at` (string) - ISO format creation time
- `sent_at` (string) - ISO format sent time

**Equivalent SQL:**
```sql
CREATE TABLE nudges (
    user_id VARCHAR,
    nudge_id VARCHAR,
    message VARCHAR,
    scheduled_time VARCHAR,
    nudge_type VARCHAR,
    zone VARCHAR,
    link_url VARCHAR,
    status VARCHAR,
    created_at VARCHAR,
    sent_at VARCHAR
);
```

**Operations:**
```python
# INSERT
storage.add_nudge(user_id, nudge_id, message, scheduled_time, nudge_type, zone, link_url)

# SELECT WHERE user_id = 'user123' AND status = 'pending'
nudges = storage.get_nudges(user_id, status="pending")

# UPDATE SET status = 'sent', sent_at = NOW() WHERE user_id = 'user123' AND nudge_id = 'nudge_001'
storage.update_nudge_status(user_id, nudge_id, "sent")
```

---

### Table: `user_schedules`
Stores user schedule information as key-value pairs.

**Columns:**
- `user_id` (string) - Primary filter for user isolation
- `schedule_key` (string) - Schedule key name
- `schedule_value` (string) - JSON string with schedule value
- `updated_at` (timestamp) - Last update timestamp

**Equivalent SQL:**
```sql
CREATE TABLE user_schedules (
    user_id VARCHAR,
    schedule_key VARCHAR,
    schedule_value VARCHAR,
    updated_at TIMESTAMP
);
```

**Operations:**
```python
# INSERT/UPDATE (upsert)
storage.update_schedule(user_id, "work_hours", {"start": "09:00", "end": "17:00"})

# SELECT WHERE user_id = 'user123'
schedule = storage.get_schedule(user_id)
```

---

## User Isolation

**Critical:** All queries filter by `user_id` to ensure complete data isolation:

```python
# Example: Get messages for specific user
df = table.to_pandas()
df = df[df["user_id"] == user_id]  # Filter by user_id
```

Each user has:
- ✅ Separate conversation history
- ✅ Separate user profile
- ✅ Separate nudges
- ✅ Separate schedule
- ✅ No cross-user data access

---

## Installation

1. Install LanceDB:
```bash
pip install lancedb pyarrow
```

2. Database is automatically initialized on first run
3. Tables are created in the `lancedb_data/` directory

---

## Migration Notes

**Previous Storage:** JSON files (`memory_{user_id}.json`, `nudges_{user_id}.json`)
**Current Storage:** LanceDB tables

No manual migration needed - system creates new LanceDB tables automatically. Old JSON files can be removed if desired.

---

## Example Usage

```python
from lancedb_storage import LanceDBStorage
from config import Config

# Initialize storage
storage = LanceDBStorage(Config.LANCEDB_PATH)

# Add a message for user "alice"
storage.add_message(
    user_id="alice",
    message_id="msg_001",
    role="user",
    content="I'm feeling stressed",
    metadata={"intent_id": "INT001", "zone": "resilience", "mood": "stressed"}
)

# Get messages for user "alice"
alice_messages = storage.get_messages(user_id="alice", limit=10)

# Update profile for user "alice"
storage.update_profile(user_id="alice", key="zone_preferences", 
                      value={"resilience": 5, "creativity": 2})

# Get profile for user "alice"
alice_profile = storage.get_profile(user_id="alice")

# Create nudge for user "alice"
storage.add_nudge(
    user_id="alice",
    nudge_id="nudge_001",
    message="Time for your focus session!",
    scheduled_time="2024-01-15T14:00:00",
    nudge_type="reminder",
    zone="focus"
)
```

