# When Mind Gym / Mind-N App Links Are Provided

## Single Line Statement

**The chatbot automatically includes a Mind Gym or Mind-N App link in every response based on the detected zone and intent from your Excel file.**

## Details

- **When:** In every chat response
- **Where:** In the `link_url` field of the response
- **Which link:** Determined by the `suggested_link_type` column in your Excel file's "Intents & Responses" sheet
- **Format:** `{MIND_GYM_BASE_URL}/zone/{zone_name}` or `{MIND_N_APP_BASE_URL}/zone/{zone_name}`
- **Default:** If not specified in Excel, defaults to Mind Gym link

## Example Response

```json
{
    "success": true,
    "message": "Bot response...",
    "link_url": "https://mindgym.example.com/zone/resilience",
    "zone": "resilience"
}
```

## Configuration

Links are configured in:
1. **Excel file** - `suggested_link_type` column (mind_gym or mind_n_app)
2. **config.py** - `MIND_GYM_BASE_URL` and `MIND_N_APP_BASE_URL` environment variables

