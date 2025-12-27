# How to Test the Chatbot

## Method 1: Using the Interactive Docs (Easiest)

1. **Start the server:**
   ```bash
   python main.py
   ```

2. **Open in browser:**
   ```
   http://localhost:8000/docs
   ```

3. **Click on `/chat` endpoint** → Click **"Try it out"**

4. **Enter test data:**
   ```json
   {
     "message": "I'm feeling stressed about deadlines",
     "user_id": "user1"
   }
   ```

5. **Click "Execute"** - See the response!

---

## Method 2: Using the Test Script (Recommended)

1. **Start the server** (in one terminal):
   ```bash
   python main.py
   ```

2. **Run the test script** (in another terminal):
   ```bash
   python test_chatbot_simple.py
   ```

This will:
- Test with sample messages automatically
- Then let you enter your own messages interactively

---

## Method 3: Using curl (Command Line)

```bash
curl -X POST http://localhost:8000/chat ^
  -H "Content-Type: application/json" ^
  -d "{\"message\": \"I'm feeling stressed\", \"user_id\": \"user1\"}"
```

---

## Method 4: Using Python directly

```python
import requests

response = requests.post(
    "http://localhost:8000/chat",
    json={
        "message": "I'm feeling stressed about deadlines",
        "user_id": "user1"
    }
)

print(response.json()["response"])
```

---

## Example Test Messages

Try these:
- "I'm feeling really stressed about my upcoming deadline"
- "I'm stuck on a creative problem and can't think of new ideas"
- "I keep getting distracted at work and can't focus"
- "My team isn't communicating well"

