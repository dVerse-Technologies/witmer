# Setup and Test Guide



## Step 1: Clone Repository and Checkout Branch

```bash
git clone https://github.com/dVerse-Technologies/witmer.git
cd witmer
git checkout -b Dec28-endpoint-for-testing
```

Or if you're already in the project directory, create a new branch:
```bash
git checkout -b Dec28-endpoint-for-testing
```

## Step 2: Install Dependencies

```bash
pip install -r requirements.txt
```


## Step 3: Environment Setup

Create a `.env` file in the project root with your OpenAI API key:

```
OPENAI_API_KEY=your_openai_api_key_here
```

## Step 4: Run the Server

```bash
python run.py
```

The server will start on `http://localhost:8000`

You should see output similar to:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

**Note:** If port 8000 is already in use, kill the existing process first:
- **Windows PowerShell:**
  ```powershell
  Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
  ```

## Step 5: Import Postman Collection

1. Open Postman application
2. Click **Import** button (top left)
3. Navigate to: `src/Postman Testing File/Mind_Zone_Chatbot.postman_collection.json`
4. Click **Import** to add the collection

## Step 6: Test the API Endpoints

### Available Endpoints in Postman Collection:

1. **Chat - Test Endpoint** (`POST /chat/test`)
   - Simple test endpoint
   - Supports query parameters or form-data

2. **Chat - Full Endpoint (JSON Body)** (`POST /chat`)
   - Full chatbot endpoint with detailed response
   - Requires JSON body with `message` and `user_id`

3. **Get Conversation History** (`GET /history/{user_id}`)
   - Retrieve conversation history for a user

4. **Get User Profile** (`GET /profile/{user_id}`)
   - Get user profile information

5. **Get Zones** (`GET /zones`)
   - Get information about all zones

6. **API Root** (`GET /`)
   - API root endpoint

### Testing Instructions:

1. **Select an endpoint** from the imported collection (e.g., "Chat - Test Endpoint")

2. **Change the message** in the request body:
   - For JSON body endpoints: Edit the `message` field
   - Example messages to test:
     - "I'm feeling stressed about deadlines"
     - "I need help with focus and productivity"
     - "How can I improve my team collaboration?"
     - "I'm struggling with creative thinking"

3. **Click Send** to send the request

4. **Check the response**:
   - Status code should be `200 OK`
   - Response body contains:
     - `response`: The chatbot's response message
     - `intent_id`: Detected intent ID
     - `zone`: Mapped zone (resilience/creativity/focus/synergy)
     - `mood`: Detected mood
     - `conversation_stage`: Current conversation stage
     - Other metadata

5. **Repeat with different messages** to test various scenarios:
   - Try different user contexts
   - Test different intents and zones
   - Test the conversation flow (diagnostic phase, permission request, link sharing)

### Example Test Flow:

1. **First message:** "I'm feeling stressed"
   - Should return diagnostic/motivational response
   - `conversation_stage` will be "diagnostic"

2. **Second message:** "I have trouble managing my workload"
   - Continues diagnostic phase
   - May ask follow-up questions

3. **Third message:** "Yes, I need help with time management"
   - After 3-4 messages, will ask for permission to share link
   - `conversation_stage` will be "permission_requested"

4. **Fourth message:** "Yes, please share the link" or "Okay"
   - Will provide the Mind Gym or Mind-N app link
   - `conversation_stage` will be "link_provided"
   - `link_url` will be present in response

## Step 7: View API Documentation

Open your browser and navigate to:
```
http://localhost:8000/docs
```

This will show the interactive Swagger UI documentation where you can:
- See all available endpoints
- Test endpoints directly from the browser
- View request/response schemas

## Troubleshooting

### Port 8000 already in use
```powershell
# Windows
Get-NetTCPConnection -LocalPort 8000 | Select-Object -ExpandProperty OwningProcess | Stop-Process -Force

# Linux/Mac
lsof -ti:8000 | xargs kill -9
```

### Module not found errors
```bash
# Make sure you're in the project root directory
cd Witmar-Singam-Work

# Reinstall dependencies
pip install -r requirements.txt
```

### Excel file not found
The Excel file should be located at:
- `src/data/mindN-Gym BTS Intents Responses Final.xlsx`
- Or `data/mindN-Gym BTS Intents Responses Final.xlsx`

The system will automatically search for it in these locations.

### OpenAI API errors
- Verify your API key in the `.env` file
- Check that you have sufficient API credits
- Ensure the API key is valid and not expired

## Notes

- Keep the server running (`python run.py`) while testing in Postman
- Each user has separate conversation history (use different `user_id` values)
- The chatbot requires a minimum of 3-4 conversations before offering links
- Conversation history is stored in LanceDB (located in `data/lancedb_data/`)

