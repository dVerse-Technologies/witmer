# Client Data Management Guide

## Overview
This folder contains data files that are managed by the psychologist team (Ms. Prafulla). These files control how the Execution Assistant system recommends activities, tools, and responses.

## How to Update Data

### Step 1: Download Templates
1. Open the `templates/` folder
2. Download the template files you need to update:
   - `role_weights_template.xlsx` - Role-based stress and priority weights
   - `activity_mapping_template.xlsx` - Problem-to-activity mappings
   - `response_packs_template.xlsx` - Business insight response packs
   - `phygital_tools_template.xlsx` - Phygital tools and zones

### Step 2: Fill in the Data
1. Open the template file in Excel
2. Fill in all required columns (see column descriptions below)
3. Save the file with the same name (keep template structure)

### Step 3: Email Back
1. Email the completed files to: [your-email]
2. Subject: "Client Data Update - [Date]"
3. Include any notes about changes in the email body

### Step 4: System Update
- The development team will:
  1. Place your files in the `active/` folder
  2. Run the import script
  3. Test the changes
  4. Deploy to production

## File Descriptions

### 1. Role Weights (`role_weights_template.xlsx`)
Defines stress levels and activity priorities for different roles.

**Columns:**
- `Role`: Job role (e.g., SALES, HR, ENGINEERING)
- `Stress_Weight`: Stress level (1-10 scale)
- `Priority_Weight`: Priority level (1-10 scale)
- `Activity_Frequency_Multiplier`: How often to suggest activities (0.5-2.0)
- `Notes`: Any additional notes

### 2. Activity Mapping (`activity_mapping_template.xlsx`)
Maps problem types to recommended activities and zones.

**Columns:**
- `Problem_Type`: Type of problem (e.g., "Deadline Stress")
- `Zone`: Mind-n Zone (Focus, Creativity, Synergy, etc.)
- `Activity_Name`: Name of the activity
- `Activity_ID`: Unique identifier
- `Duration_Min`: Duration in minutes
- `Difficulty`: Low, Medium, High
- `Phygital_Type`: Digital, Physical, or Phygital
- `QR_Code`: QR code identifier (if physical)
- `App_Link`: App link (if digital)

### 3. Response Packs (`response_packs_template.xlsx`)
Defines EA responses for different business insights.

**Columns:**
- `Business_Insight`: The business scenario
- `Intent_Category`: Intent category
- `Empathy`: Empathetic opening statement
- `Micro_Action`: Quick action suggestion
- `Tool`: Recommended tool
- `Format`: Response format
- `Duration`: Expected duration
- `Follow_Up`: Follow-up question
- `Safety`: Safety considerations (if any)

### 4. Phygital Tools (`phygital_tools_template.xlsx`)
Complete list of phygital tools available in the system.

**Columns:**
- `Tool_ID`: Unique identifier
- `Tool_Name`: Name of the tool
- `Zone`: Mind-n Zone
- `Type`: Digital, Physical, or Phygital
- `Description`: Tool description
- `Physical_Location`: Gym location (if physical)
- `QR_Code`: QR code identifier
- `App_Link`: App link
- `Gym_Map_Location`: Map reference

## Important Notes

1. **Do NOT delete rows** - Keep the header row
2. **Use consistent naming** - Use exact same role names, zone names, etc.
3. **Required fields** - All columns must have values (use "-" if not applicable)
4. **Save as Excel** - Keep .xlsx format
5. **One file at a time** - Update and send one file type at a time for easier tracking

## Questions?
Contact: [your-contact-info]

