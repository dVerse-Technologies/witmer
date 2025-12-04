# Client Data Management Guide - For Non-Technical Users

## 📖 Welcome!

This guide is designed for the psychologist team (Ms. Prafulla) who will be updating the Execution Assistant system data. **You don't need any coding knowledge** - just basic Excel skills!

---

## 🎯 What Are These Templates?

The Execution Assistant (EA) system uses data files to know:
- **Which activities to suggest** for different problems
- **How to prioritize** activities based on user roles (Sales, HR, etc.)
- **What responses to give** for common business scenarios
- **What tools are available** in the gym

These templates let you update this information **without touching any code**.

---

## 📋 Step-by-Step: Getting Started

### Step 1: Download the Templates

1. **Open your email** or file sharing system
2. **Find the folder** called `client_data/templates/`
3. **Download these 4 files** to your computer:
   - `role_weights_template.xlsx`
   - `activity_mapping_template.xlsx`
   - `response_packs_template.xlsx`
   - `phygital_tools_template.xlsx`

**💡 Tip:** Save them in a folder you can easily find, like "Desktop > EA Templates"

---

## 📝 Step-by-Step: Filling Out Templates

### Template 1: Role Weights (`role_weights_template.xlsx`)

**What it does:** Tells the system which roles are more stressed and need more frequent activity suggestions.

#### How to Fill It:

1. **Open the file** in Microsoft Excel (or Google Sheets)
2. **You'll see columns:**
   - `Role` - Job title (e.g., SALES, HR, ENGINEERING)
   - `Stress_Weight` - How stressed this role typically is (1-10, where 10 = very stressed)
   - `Priority_Weight` - How important activities are for this role (1-10)
   - `Activity_Frequency_Multiplier` - How often to suggest activities (0.5 = less often, 2.0 = very often)
   - `Notes` - Any comments

3. **Example Row:**
   ```
   Role: SALES
   Stress_Weight: 8.5
   Priority_Weight: 9.0
   Activity_Frequency_Multiplier: 1.2
   Notes: High-pressure role with frequent deadlines
   ```

4. **To Add a New Role:**
   - Click on the row number below the last entry
   - Right-click and select "Insert"
   - Fill in all columns

5. **To Modify Existing Data:**
   - Click on the cell you want to change
   - Type the new value
   - Press Enter

**⚠️ Important:**
- Keep the header row (Row 1) exactly as it is
- Don't delete any columns
- Use numbers between 1-10 for weights
- Use numbers between 0.5-2.0 for multipliers

---

### Template 2: Activity Mapping (`activity_mapping_template.xlsx`)

**What it does:** Maps problems (like "Deadline Stress") to specific activities and zones.

#### How to Fill It:

1. **Open the file** in Excel
2. **You'll see columns:**
   - `Problem_Type` - The problem users face (e.g., "Deadline Stress", "Creative Block")
   - `Zone` - Which mind-n Zone this belongs to (Focus, Creativity, Synergy, Recharge, Resilience, Habits, Mindset, Know Yourself)
   - `Activity_Name` - Name of the activity
   - `Activity_ID` - Unique code (e.g., ACT_001)
   - `Duration_Min` - How long it takes (in minutes)
   - `Difficulty` - Low, Medium, or High
   - `Phygital_Type` - Digital, Physical, or Phygital
   - `QR_Code` - QR code identifier (if physical tool)
   - `App_Link` - Link in the app (if digital tool)

3. **Example Row:**
   ```
   Problem_Type: Deadline Stress
   Zone: Focus
   Activity_Name: Flow Sprint Timer
   Activity_ID: ACT_001
   Duration_Min: 25
   Difficulty: Medium
   Phygital_Type: Phygital
   QR_Code: QR_001
   App_Link: /app/tools/flow-timer
   ```

4. **Adding Multiple Activities for Same Problem:**
   - If "Deadline Stress" needs multiple activities, add multiple rows with the same `Problem_Type`
   - Each row should have a different `Activity_ID`

**⚠️ Important:**
- Zone names must match exactly: Focus, Creativity, Synergy, Recharge, Resilience, Habits, Mindset, Know Yourself
- Activity_ID must be unique (no duplicates)
- If no QR code, use "-"
- If no app link, use "-"

---

### Template 3: Response Packs (`response_packs_template.xlsx`)

**What it does:** Defines how the EA should respond to common business scenarios.

#### How to Fill It:

1. **Open the file** in Excel
2. **You'll see columns:**
   - `Business_Insight` - The business scenario (e.g., "Sales Deadline Pressure")
   - `Intent_Category` - Category name (e.g., "deadline_stress")
   - `Empathy` - Empathetic opening statement
   - `Micro_Action` - Quick action suggestion
   - `Tool` - Recommended tool name
   - `Format` - Digital, Physical, or Phygital
   - `Duration` - How long (e.g., "5 min")
   - `Follow_Up` - Question to ask later
   - `Safety` - Safety considerations (usually "-")

3. **Example Row:**
   ```
   Business_Insight: Sales Deadline Pressure
   Intent_Category: deadline_stress
   Empathy: That deadline sounds intense—it's common in high-stakes roles like yours. Let's unpack it together.
   Micro_Action: Take a 2-min breathing break
   Tool: Flow Sprint Timer
   Format: Digital
   Duration: 5 min
   Follow_Up: How did the break help?
   Safety: -
   ```

**⚠️ Important:**
- Business_Insight should be unique (no duplicates)
- Empathy should be a complete sentence
- Keep responses natural and conversational

---

### Template 4: Phygital Tools (`phygital_tools_template.xlsx`)

**What it does:** Complete catalog of all tools available in the system.

#### How to Fill It:

1. **Open the file** in Excel
2. **You'll see columns:**
   - `Tool_ID` - Unique identifier (e.g., TOOL_001)
   - `Tool_Name` - Name of the tool
   - `Zone` - Which zone it belongs to
   - `Type` - Digital, Physical, or Phygital
   - `Description` - What the tool does
   - `Physical_Location` - Where it is in the gym (if physical)
   - `QR_Code` - QR code identifier
   - `App_Link` - Link in the app
   - `Gym_Map_Location` - Map reference

3. **Example Row:**
   ```
   Tool_ID: TOOL_001
   Tool_Name: Gratitude Pulse App
   Zone: Recharge
   Type: Phygital
   Description: 10-min shared wins boost dopamine; 75% morale lift in fatigued teams
   Physical_Location: Zone A, Station 3
   QR_Code: QR_GRAT_001
   App_Link: /app/recharge/gratitude
   Gym_Map_Location: map/zones/recharge/station3
   ```

**⚠️ Important:**
- Tool_ID must be unique (no duplicates allowed!)
- Zone must match exactly: Focus, Creativity, Synergy, Recharge, Resilience, Habits, Mindset, Know Yourself
- Type must be exactly: Digital, Physical, or Phygital
- If something doesn't apply, use "-"

---

## 💾 Step-by-Step: Saving Your Work

### Important Saving Rules:

1. **Keep the same filename** - Don't rename the files!
2. **Save as Excel format** - Make sure it's `.xlsx` (not `.csv` or `.xls`)
3. **Don't change the header row** - Row 1 must stay exactly as it is
4. **Check for errors:**
   - Make sure all required columns have values
   - Check for duplicate IDs
   - Verify numbers are in the correct ranges

### How to Save:

1. Click **File** → **Save** (or press Ctrl+S)
2. Make sure the file name ends with `.xlsx`
3. Save in a location you can find later

---

## 📧 Step-by-Step: Sending Files Back

### Email Format:

**To:** [Development Team Email]  
**Subject:** Client Data Update - [Today's Date]

**Email Body:**
```
Hi,

I've updated the [Template Name] file(s) with new data.

Changes made:
- [Brief description of changes]

Files attached:
- role_weights_template.xlsx
- [other files if updated]

Please let me know if you need any clarifications.

Thanks,
[Your Name]
```

### What to Attach:

- **Only attach the files you changed**
- **Use the exact filename** from the template
- **Don't rename** the files

---

## 🔄 Step-by-Step: After Sending

### What Happens Next:

1. **Development team receives** your files
2. **They place files** in the system
3. **System imports** the new data (takes a few minutes)
4. **You'll get confirmation** when it's done

### How to Know It Worked:

- You'll receive an email confirmation
- The system will start using your new data
- No errors will be reported

---

## ❓ Troubleshooting

### Problem: "File won't open"

**Solution:**
- Make sure you have Microsoft Excel installed
- Try opening with Google Sheets (sheets.google.com)
- Check if the file is corrupted (try downloading again)

---

### Problem: "Columns are missing"

**Solution:**
- Don't delete any columns
- If you accidentally deleted, download the template again
- Copy your data into the fresh template

---

### Problem: "Numbers don't look right"

**Solution:**
- Make sure numbers are actual numbers (not text)
- Check ranges:
  - Stress_Weight: 1-10
  - Priority_Weight: 1-10
  - Activity_Frequency_Multiplier: 0.5-2.0
  - Duration_Min: Any positive number

---

### Problem: "I see duplicate errors"

**Solution:**
- Check for duplicate Role names (in role weights)
- Check for duplicate Tool_IDs (in phygital tools)
- Check for duplicate Business_Insight (in response packs)
- Each should be unique!

---

### Problem: "Zone names don't match"

**Solution:**
- Zone names must be EXACTLY:
  - Focus
  - Creativity
  - Synergy
  - Recharge
  - Resilience
  - Habits
  - Mindset
  - Know Yourself
- Check spelling and capitalization

---

## 📞 Need Help?

**Contact:** [Development Team Contact]  
**Email:** [Email Address]  
**Response Time:** Usually within 24 hours

**When to Contact:**
- You're stuck and can't figure something out
- You see error messages you don't understand
- You need clarification on what to put in a column
- Files won't open or save properly

---

## ✅ Quick Checklist

Before sending files, make sure:

- [ ] All required columns are filled
- [ ] No duplicate IDs or names
- [ ] Numbers are in correct ranges
- [ ] Zone names match exactly
- [ ] File is saved as .xlsx format
- [ ] Filename hasn't changed
- [ ] Header row (Row 1) is intact

---

## 🎓 Tips for Success

1. **Start Small:** Update one file at a time
2. **Save Often:** Press Ctrl+S frequently
3. **Make Copies:** Keep a backup of your work
4. **Ask Questions:** Don't guess - ask if unsure
5. **Test First:** Try updating one row, then check if it looks right

---

## 📚 Quick Reference

### Valid Zone Names:
- Focus
- Creativity
- Synergy
- Recharge
- Resilience
- Habits
- Mindset
- Know Yourself

### Valid Types:
- Digital
- Physical
- Phygital

### Valid Difficulty Levels:
- Low
- Medium
- High

### Number Ranges:
- Stress_Weight: 1-10
- Priority_Weight: 1-10
- Activity_Frequency_Multiplier: 0.5-2.0
- Duration_Min: Any positive number

---

**Last Updated:** December 2025  
**Version:** 1.0

