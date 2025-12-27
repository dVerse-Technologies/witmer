# Postman Testing Guide

## Quick Start

1. **Import the Postman Collection:**
   - Open Postman
   - Click "Import" button
   - Select `Mind_Zone_Chatbot.postman_collection.json` file
   - Collection imported! ✅

2. **Start the Server:**
   ```bash
   python main.py
   ```

3. **Test the Simple Endpoint:**

## Simple Test Endpoint: `/chat/test`

**URL:** `POST http://localhost:8000/chat/test`

### Option 1: JSON Body (Recommended)
1. Select **POST** method
2. URL: `http://localhost:8000/chat/test`
3. Go to **Body** tab
4. Select **raw** and **JSON**
5. Enter:
```json
{
    "message": "I'm feeling stressed about deadlines",
    "user_id": "user1"
}
```
6. Click **Send**

### Option 2: Form-Data
1. Select **POST** method
2. URL: `http://localhost:8000/chat/test`
3. Go to **Body** tab
4. Select **form-data**
5. Add keys:
   - `message`: `I'm feeling stressed about deadlines`
   - `user_id`: `user1`
6. Click **Send**

### Option 3: x-www-form-urlencoded
1. Select **POST** method
2. URL: `http://localhost:8000/chat/test`
3. Go to **Body** tab
4. Select **x-www-form-urlencoded**
5. Add:
   - `message`: `I'm feeling stressed about deadlines`
   - `user_id`: `user1`
6. Click **Send**

## Response Format

```json
{
    "success": true,
    "message": "Bot's response here...",
    "intent_id": "stress_management_performance",
    "zone": "resilience",
    "mood": "stressed",
    "link_url": "https://mindgym.example.com/zone/resilience"
}
```

## Other Endpoints in Collection

- **Chat - Full Endpoint**: `/chat` (detailed response)
- **Get History**: `GET /history/{user_id}`
- **Get Profile**: `GET /profile/{user_id}`
- **Get Zones**: `GET /zones`
- **API Root**: `GET /`

## Example Test Messages

Try these messages:
- "I'm feeling really stressed about my upcoming deadline"
- "I'm stuck on a creative problem and can't think of new ideas"
- "I keep getting distracted at work and can't focus"
- "My team isn't communicating well"

## Troubleshooting

**If you get connection error:**
- Make sure server is running: `python main.py`
- Check URL is: `http://localhost:8000` (NOT `0.0.0.0`)

**If you get 500 error:**
- Check server logs in terminal
- Make sure `.env` file has `OPENAI_API_KEY` set

