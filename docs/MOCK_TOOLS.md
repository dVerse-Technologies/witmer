# Mock Tools System - Demo Documentation

## Overview

Mindn 2.0 includes a comprehensive mock tools system with **400+ mental health and productivity tools** for demonstration purposes. This allows you to showcase the full functionality of the app without requiring access to the client's tool backend API.

## Tool Categories

The mock tools are organized into the following categories:

1. **Anxiety Management** (50 tools)
2. **Stress Management** (50 tools)
3. **Mood & Depression** (50 tools)
4. **Meditation & Mindfulness** (50 tools)
5. **Productivity** (50 tools)
6. **Sleep & Relaxation** (50 tools)
7. **Crisis Support** (20 tools)
8. **Self-Esteem & Confidence** (30 tools)
9. **Anger Management** (30 tools)
10. **Relationships & Communication** (30 tools)
11. **Work-Life Balance** (30 tools)
12. **Additional Categories** (~100 tools)

**Total: 400+ tools**

## Tool Matching Algorithm

The system intelligently matches tools based on:

### 1. Mood Score
- **Very Low (< 4)**: Crisis support tools, urgent interventions
- **Low (4-6)**: Mood-boosting tools, gratitude exercises
- **Normal (6-8)**: General wellness tools
- **High (8+)**: Maintenance and enhancement tools

### 2. Emotions Detected
- **Anxiety**: Anxiety management tools
- **Stress**: Stress relief tools
- **Sadness/Depression**: Mood-boosting tools
- **Anger**: Anger management tools

### 3. Time of Day
- **Morning (6-10 AM)**: Morning routines, planning tools
- **Afternoon (12-2 PM)**: Quick breaks, energy boosters
- **Evening (8 PM+)**: Sleep preparation, relaxation tools

### 4. User Preferences
- Matches tools to user's preferred activities
- Considers difficulty level preferences
- Respects time constraints

## Sample Tools

### High-Priority Tools (Always Available)

1. **4-7-8 Breathing Technique**
   - Category: Anxiety Management
   - Time: 5 minutes
   - Priority: High
   - Tags: anxiety, breathing, quick

2. **Gratitude Journal**
   - Category: Mood
   - Time: 5 minutes
   - Priority: High
   - Tags: mood-boost, gratitude, quick

3. **Grounding 5-4-3-2-1 Technique**
   - Category: Crisis Support
   - Time: 3 minutes
   - Priority: High
   - Tags: crisis, urgent, quick

4. **Pomodoro Technique**
   - Category: Productivity
   - Time: 25 minutes
   - Priority: High
   - Tags: productivity, focus

5. **Progressive Muscle Relaxation**
   - Category: Stress Management
   - Time: 15 minutes
   - Priority: High
   - Tags: stress, relaxation

## Tool Properties

Each tool includes:

- **ID**: Unique identifier
- **Name**: Tool name
- **Category**: Primary category
- **Description**: What the tool does
- **Estimated Time**: Duration in minutes
- **Priority**: High, Medium, or Low
- **Difficulty**: Beginner, Intermediate, or Advanced
- **Tags**: Keywords for matching
- **Time Preference**: Morning, Afternoon, Evening, or Any

## Integration with Real Backend

When the client's tool backend becomes available:

1. Update `TOOL_BACKEND_URL` in `.env`
2. Uncomment the API call code in `toolService.js`
3. The system will automatically use real tools when available
4. Falls back to mock tools if API is unavailable

## Demo Scenarios

### Scenario 1: Anxious User
**User Message**: "I'm feeling really anxious about my presentation tomorrow"

**Suggested Tools**:
- 4-7-8 Breathing Technique (immediate relief)
- Anxiety Thought Record (CBT technique)
- Progressive Muscle Relaxation (deep relaxation)

### Scenario 2: Low Mood
**User Message**: "I've been feeling down lately"

**Suggested Tools**:
- Gratitude Journal (mood boost)
- Behavioral Activation (activity scheduling)
- Social Connection Exercise (reach out)

### Scenario 3: Stress at Work
**User Message**: "Work is overwhelming me"

**Suggested Tools**:
- Time Management Matrix (prioritization)
- Boundary Setting Exercise (work boundaries)
- Quick Stress Relief Breathing (immediate)

### Scenario 4: Sleep Issues
**User Message**: "I can't sleep well"

**Suggested Tools**:
- Sleep Hygiene Checklist
- Progressive Relaxation for Sleep
- Bedtime Wind-Down Routine

## Customization

To add more mock tools:

1. Edit `getAllMockTools()` function in `backend/src/services/toolService.js`
2. Add tool objects following the same structure
3. Tools will automatically be included in matching algorithm

## Testing

Test different scenarios:

```javascript
// Low mood scenario
const moodData = {
  mood_score: 4,
  sentiment: 'negative',
  emotions: ['sad', 'depressed']
};

// Anxious scenario
const moodData = {
  mood_score: 5,
  sentiment: 'negative',
  emotions: ['anxious', 'worried']
};

// High stress scenario
const moodData = {
  mood_score: 6,
  sentiment: 'neutral',
  emotions: ['stressed', 'overwhelmed']
};
```

## Notes for Demo

1. **Emphasize Variety**: Showcase the 400+ tools available
2. **Show Intelligence**: Demonstrate mood-based matching
3. **Time Awareness**: Show tools suggested at different times
4. **Personalization**: Show how preferences affect suggestions
5. **Priority System**: Explain high-priority vs. regular tools

## Future Enhancements

When integrating with real backend:
- Tool completion tracking
- User ratings and feedback
- Tool effectiveness metrics
- Personalized tool recommendations based on history
- Tool bundles and programs

