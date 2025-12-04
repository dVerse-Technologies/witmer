# Execution Assistant (EA) - Comprehensive Development Requirements

## Executive Summary

The Execution Assistant (EA) is the intelligent, contextual core of the mind-n Gym. It is a **Phygital Outcomes Coach** that diagnoses execution bottlenecks, prescribes targeted tools from the eight mind-n Zones, and ensures the loop from problem identification to verified business result is closed. Its primary metric is not engagement, but **problem resolution and performance improvement**.

**IMPORTANT SCOPE CLARIFICATION:** The EA focuses exclusively on productivity and execution bottlenecks, NOT clinical mental health conditions (anxiety, depression). It addresses work-related stress and performance issues within the business context, helping employees solve productivity derailers and mental health derailers that impact performing business tasks (e.g., building a strategy presentation).

The EA is a differentiated, empathetic AI coach that goes beyond generic LLM responses by leveraging deep personalisation, phygital tool integration, and enterprise-grade analytics. It acts as a proactive partner in execution, drawing from user profiles, historical data, and mind-n resources to deliver tailored, actionable paths to productivity by helping users solve execution derailers.

---

## Core Functionalities Overview

The EA will have six core functionalities:

1. **Understand the User Deeply: The Dynamic Profile Engine**
2. **Understand the User's Problem/Issue Deeply**
3. **Prescribe & Co-Create the Solution: The Tool Stack Architect**
4. **Facilitate Action & Habit Formation: The Execution Concierge**
5. **Close the Loop: The Outcome-Weighted Feedback & Learning System**
6. **Provide Enterprise Intelligence: The Organisational Insight Engine**

---

## Phase 1: Dynamic Profile Engine - Understanding the User Deeply

### Objective
Go beyond initial assessments to build a living, evolving user model that personalises every interaction. To build trust and relevance, the EA creates a dynamic user profile that evolves with interactions, while adhering to ethical data practices (e.g., opt-in consent, anonymisation).

### Key Requirements

#### 1.1 Profile from Role/Function, Experience, and Traits
- **Data Sources:**
  - Uses data captured during onboarding (role, experience, etc.)
  - **Demographic Data Capture:** Explicitly capture demography (age, location, cultural background), gender, and role (sales, HR, engineering, etc.) during onboarding
  - **Rationale:** Psychometric assessments are calibrated based on these demographic factors, making accurate data capture critical for assessment validity
  - Combines with quick, gamified quizzes (e.g., 2-minute assessments linked to the Know Yourself Zone)
  - Nudges users to take scientifically validated assessments
  - Uses assessment results to update the user profile
  - Store demographic data in user profile database with appropriate privacy controls

#### 1.2 Customise Responses
- **Personalization Features:**
  - Tailor the language, examples, and tool suggestions
  - For high-stress roles, provide more Recharge Zone prompts
  - Adapt communication style based on user profile
- **Role-Based Weighting System:**
  - Implement role-based stress/priority weights to determine activity prioritization
  - Example: Sales roles weighted higher for stress than HR roles
  - Weighting factors influence:
    - Tool suggestion priority
    - Nudge frequency and intensity
    - Activity difficulty level recommendations
    - Follow-up intensity and timing
  - Use weights to customize recommendations based on role-specific stress patterns and productivity challenges

#### 1.3 Nudge for Deeper Insights
- **Proactive Engagement:**
  - Proactively suggest incomplete profile tasks (e.g., "Unlock team synergy tips by sharing your working style—takes 1 min!")
  - Gamify with badges or streaks for completion
  - Encourage profile completion through incentives

#### 1.4 Link Insights in Interactions
- **Contextual Integration:**
  - Weave in profile data during conversations (e.g., "As a creative thinker like you, this Focus Zone tool has helped 70% of similar users enter flow faster")
  - Reference user's profile characteristics when making recommendations
  - Show relevance through similarity matching

#### 1.5 Routine Confirmation
- **Profile Validation:**
  - Periodically validate profile accuracy (e.g., quarterly check-ins: "Does this growth mindset insight still resonate?")
  - **Role Transition Handling:** Quarterly feedback must adapt when users switch roles
    - Ask: "Do you like what I am showing?" especially during role transitions
    - Validate if recommendations still fit new role context
    - Recalibrate profile weights based on new role
    - Update activity templates based on role change
    - Ensure system interaction feedback captures role transition impact
  - Iterate based on feedback to maintain accuracy
  - Update profile based on user feedback and changing circumstances

#### 1.6 Leverage Similar Profiles
- **Privacy-Preserving Similarity Matching:**
  - Anonymously aggregate from database (e.g., "80% of mid-level managers with your resilience score saw 25% productivity gains using this")
  - For developers: Implement federated learning for privacy-preserving similarity matching
  - Use anonymized data for recommendations without revealing identities

#### 1.7 Save and Reuse Successful Activity Templates
- **Template System:**
  - When a user successfully resolves a problem (role + problem type + outcome verified), save the activity combination as a reusable template
  - Template includes: role, problem type, zone mapping, tool sequence, outcome metrics, success rate
  - When new users have similar problems (matching role + problem type), suggest saved templates from successful resolutions
  - Example: If a sales person constantly struggles to meet sales deadlines, save the suggested activities as a template and suggest to new sales users with similar deadline challenges
  - Templates ranked by success rate and outcome achievement
  - Allow templates to be refined based on new user feedback and outcomes
  - Template matching considers: role similarity, problem type similarity, demographic factors

### Technical Implementation Requirements
- Dynamic user profile database schema (including demographic fields: demography, gender, role)
- Assessment integration system
- Gamification engine (badges, streaks)
- Privacy-preserving similarity matching algorithm
- Profile validation and update mechanisms
- Consent management system for data collection
- Role-based weighting engine (calculates and applies role-specific weights)
- Template engine (saves, retrieves, and matches activity templates)

---

## Phase 2: Problem Understanding - Empathetic Problem Diagnosis

### Objective
The EA employs empathetic, iterative probing to transform vague challenges into structured opportunities, reducing cognitive load and building user buy-in. This sets it apart by validating emotions before analysis, unlike query-response LLMs.

### Key Requirements

#### 2.1 Express Empathy First
- **Emotional Validation:**
  - Open with validation (e.g., "That stretch target sounds exhausting—it's common in high-stakes roles like yours. Let's unpack it together.")
  - Build emotional safety before problem-solving
  - Acknowledge user's emotional state

#### 2.2 Relate to User Profile
- **Contextual Connection:**
  - Connect issue to traits/role (e.g., "Your detail-oriented style may amplify deadline stress—here's how it links to Focus Zone gaps")
  - Map problems to user profile characteristics
  - Show understanding of user's context

#### 2.3 Break Down the Problem
- **Structured Decomposition:**
  - Decompose into 3-5 sub-parts using frameworks like SCAMPER or 5 Whys
  - **Interactive Chatbot Implementation:** SCAMPER and 5 Whys frameworks must be implemented as interactive chatbot flows
    - Not just decomposition, but guided questioning sequences within the chatbot
    - User can answer questions, EA probes deeper based on responses
    - Display progress through framework steps (e.g., "5 Whys - Question 3 of 5")
    - Example: "Sub-part 1: Idea block → Objective: Generate 3 options"
  - Display as an interactive mind-map for clarity
  - Use structured problem-solving frameworks with real-time user interaction

#### 2.4 Seek Confirmation and Iterate
- **Iterative Refinement:**
  - Prompt: "Does this breakdown match? Edit or add?"
  - Loop until 90%+ alignment
  - Support voice/text options for accessibility
  - Allow user to refine problem breakdown

#### 2.5 Draw Reassuring Insights
- **Pattern Recognition:**
  - Query database for patterns (e.g., "Similar profiles resolved this in 2 weeks—here's what worked")
  - Include success stats without revealing identities
  - Provide hope and context through anonymized success stories

#### 2.6 Pre-Proceed Check
- **Readiness Validation:**
  - End with: "Ready to tackle this with mind-n tools, or refine further?"
  - For decision makers: Log these sessions for aggregated stress trend reports
  - Ensure user is ready to proceed before moving to solution phase

### Technical Implementation Requirements
- Empathetic response generation system
- Problem decomposition algorithms (SCAMPER, 5 Whys) with interactive chatbot flow implementation
- Interactive mind-map visualization component
- Voice/text input support
- Pattern matching and similarity search
- Session logging for analytics
- Chatbot conversation flow engine for guided questioning sequences

---

## Phase 3: Tool Stack Architect - Prescription & Co-Creation

### Objective
The core USP: mapping validated problems to specific phygital tools and creating sequenced programs. Shift to solution mode with transparent, preference-driven recommendations, emphasising phygital options (e.g., app + in-gym QR codes). Structure outputs for scannability, with built-in iteration.

### Key Requirements

#### 3.1 Display Recommendations Clearly
- **Recommendation Table Format:**
  - Use a responsive table with columns:
    - Problem/Sub-Part
    - User Objective
    - Zone
    - Tool
    - How It Helps (with similar user stats)
    - Link/Access
  - Provide options to "Copy", "Share" and/or "Download"
  - Make recommendations scannable and actionable
- **Prafulla Activity Mapping Integration:**
  - Integrate with Prafulla's activity mapping system to determine which activity in which zone to recommend
  - Use activity mapping to provide zone-to-activity mappings based on problem type
  - Activity mapping guides the recommendation engine in selecting appropriate zone and tool combinations
  - Reference: External activity mapping system "From Prafulla"

#### 3.2 Handle Multiple Tools
- **Preference-Based Selection:**
  - If options exist, poll preferences (e.g., "Prefer quick digital (5 min) or immersive physical?")
  - Prioritise based on:
    - Profile fit
    - Usage data (e.g., top-rated for similar users)
    - A/B testing results
  - Allow user to choose preferred tool format

#### 3.3 Incorporate Masterclasses
- **Masterclass Integration:**
  - Suggest 1-2 relevant masterclasses (e.g., "Pair with 'Unlocking Flow' masterclass—next session Dec 10")
  - Filter by user schedule/availability
  - **Critical Rule:** If relevant masterclasses are not scheduled in the Witmer admin, do not show anything. Ask if the user wants to be notified of masterclasses.

#### 3.4 Check Satisfaction and Iterate
- **Feedback Loop:**
  - Post-recommendation: "On a 1-10 scale, how well do these fit? Tweak for time/energy?"
  - Act on feedback (e.g., regenerate table)
  - Allow users to refine recommendations

#### 3.5 Team Activity Handling
- **Group Problem Solutions:**
  - For group issues, offer: "Invite team via email? I'll pull anonymised insights (e.g., 30% creativity gap in group)."
  - Flag risks (e.g., "Diverse traits may need hybrid tools")
  - Decision maker view: Enables org-wide rollouts
  - Support team-based tool recommendations

#### 3.6 Create Follow-Along Plans
- **Sequenced Programs:**
  - For multi-tool paths, generate a 1-4 week calendar (e.g., "Day 1: Recharge micro-break; Day 3: Synergy huddle")
  - Integrate with Google/Outlook APIs
  - Create structured, time-bound action plans

#### 3.7 Summarise Impact
- **Outcome Preview:**
  - Close with: "This plan targets your execution derails, aiming for 20% faster delivery—track progress in-app and revisit me anytime."
  - Encourage habit streaks
  - Set expectations for outcomes

#### 3.8 Integrate Prafulla Response Packs
- **Response Pack Integration:**
  - Get response packs from Prafulla based on Business insights
  - Response packs contain pre-structured EA responses for common business scenarios
  - Integrate response packs into EA's response generation system
  - Use business insights to select appropriate response pack
  - Customize response packs with user-specific data (role, problem type, profile characteristics)
  - Response packs enhance EA's ability to provide contextually appropriate guidance

### Technical Implementation Requirements
- Recommendation engine with phygital tool mapping
- Responsive recommendation table component
- Copy/Share/Download functionality
- Preference polling system
- Masterclass integration (with admin schedule check)
- Calendar integration (Google/Outlook APIs)
- Team invitation and collaboration features
- Program generation system (1-4 week plans)
- Prafulla Activity Mapping API integration
- Prafulla Response Pack API integration

---

## Phase 4: Execution Concierge - Facilitation & Habit Formation

### Objective
Bridge intent to execution with seamless, hands-off support, reducing friction. Proactive facilitation, like a virtual gym buddy, is integrated with device ecosystems.

### Key Requirements

#### 4.1 Navigate to Tools
- **Seamless Access:**
  - One-tap redirects to app pages
  - Gym maps integration
  - AR previews (e.g., "Scan this for in-gym setup")
  - Direct links to phygital tools

#### 4.2 Provide Tool Summaries
- **Quick Overviews:**
  - Auto-generate overviews (e.g., "5-min activity: Roll dice, note ideas. No prep needed; solo or team.")
  - Include accessibility adaptations (e.g., audio for the visually impaired)
  - Provide clear, concise tool instructions

#### 4.3 Schedule and Integrate
- **Calendar Integration:**
  - Suggest slots via calendar API (e.g., "Block 15 min tomorrow?")
  - **Calendar Invite Confirmation:** Before sending calendar invites, explicitly ask: "Do you want to send calendar invite?"
    - If user says yes, then send calendar invite
    - If user says no, save schedule but don't send invite
    - This applies to both individual and team calendar invites
    - For longer-term interventions requiring psychologist consultation, ask: "If this problem requires longer-term intervention, would you like to schedule activities? Do you want to send calendar invite?"
  - Reminders tied to user habits (e.g., post-meeting nudges)
  - Automatic scheduling suggestions

#### 4.4 Notify Proactively
- **Timed Alerts:**
  - Send timed alerts (e.g., "Flow state session now—breathe in 3...")
  - Opt in to wearables sync (e.g., heart rate for resilience tracking)
  - Context-aware notifications

#### 4.5 Facilitate as Virtual Trainer
- **Live Guidance:**
  - For select tools, guide live (e.g., voice narration: "Pick a card—now discuss with your pair. Great insight!")
  - Use speech-to-text for hands-free interaction
  - Developer note: Leverage TTS/STT libraries with fallback to text
  - Provide real-time coaching support

#### 4.6 Detect Activity Pauses and Suggest Alternatives
- **Pause Detection:**
  - Monitor user activity engagement (time spent, completion status, abandonment patterns)
  - Detect when users pause or abandon activities
  - **Proactive Alternative Suggestions:** When pause detected, proactively ask: "If they pause doing this activity - ask if you want to do anything else"
  - Suggest alternative activities based on:
    - User's original problem
    - Time available
    - Energy level (if available from profile or wearables)
    - Previous activity preferences
  - Provide quick-switch options to different zones or tools
  - Maintain context of original problem while offering alternatives

### Technical Implementation Requirements
- Deep linking system for app navigation
- AR integration for gym setup
- Tool summary generation system
- Calendar API integration (Google/Outlook)
- Notification system with timing logic
- Wearables integration (optional, opt-in)
- TTS/STT integration with text fallback
- Virtual trainer guidance system
- Pause detection system (monitors activity engagement and detects abandonment)
- Alternative activity suggestion engine

---

## Phase 5: Outcome-Weighted Feedback & Learning System

### Objective
Close the loop with non-intrusive, multi-modal feedback to refine the EA and Gym ecosystem. This fosters user ownership and data-driven evolution. A structured, multi-stage feedback mechanism that prioritises business outcomes over tool satisfaction.

### Key Requirements

#### 5.1 Two-Tiered Feedback Post-Tool
- **Immediate Feedback Collection:**
  1. **Tool Relevance:** Rate immediate usability/practicality (1-10)
  2. **Short-Term Outcome Indicator:** Request an observable result or behavioural shift (e.g., "delegated a task," "team conflict reduced")
  - Collect both satisfaction and outcome data

#### 5.2 Periodic Milestone Check-Ins
- **Structured Follow-ups:**
  - Schedule automatic check-ins at logical project or goal milestones (e.g., 30 days for a project recovery)
  - **Detailed Multi-Stage Feedback Flow:**
    - **Stage 1 - Remember Past Problems:**
      - System remembers what problem user had earlier
      - System remembers what tools were suggested (e.g., tools related to improving critical thinking)
    - **Stage 2 - After X Weeks/Months Check-in:**
      - Ask: "How are you feeling about the task you had difficulty back then?"
      - Ask: "What similar task did you recently do like that?"
      - Ask: "How did you feel doing that?" (provide scale options: 1-10 or similar rating scales)
    - **Stage 3 - Measure Improvement:**
      - Compare current state vs. past state
      - Calculate improvement metrics
      - Show progress visualization
      - Update user profile with improvement data
  - Assess:
    - **Ultimate Outcome Status:** Was the original business problem solved? To what degree?
    - **Tangible Evidence:** Request specific proof of result (e.g., "project delivered on revised date," "positive 360 feedback received")
  - Track progress over time with detailed improvement tracking

#### 5.3 Outcome-Weighted Analysis
- **Learning Algorithm:**
  - The EA's algorithm must assign greater weight to outcome data than satisfaction scores in its learning model and adaptation logic
  - Prioritize business results over user satisfaction
  - Use outcome data to improve recommendations

#### 5.4 Adaptive Program Refinement
- **Dynamic Adjustment:**
  - Use outcome data to adjust the user's current program (e.g., add booster sessions, change tools)
  - Improve future recommendations for all users
  - Continuously refine based on results

#### 5.5 Store and Analyse
- **Data Management:**
  - Log anonymised data (e.g., tool efficacy by profile) for personal recaps ("You've nailed 4/5 habits—here's your streak!")
  - Aggregate for Gym updates (e.g., low-rated tools flagged)
  - Maintain privacy while enabling learning

#### 5.6 Incentivise Sharing
- **Engagement Rewards:**
  - Reward with badges or unlocks (e.g., "Share outcome for exclusive masterclass access")
  - User view: Motivates reflection
  - Decision maker: Quantifies ROI (e.g., "Team productivity up 15%")
  - Encourage outcome sharing

### Technical Implementation Requirements
- Two-tier feedback collection system
- Automated milestone check-in scheduler
- Outcome-weighted learning algorithm
- Program refinement engine
- Anonymized data aggregation system
- Gamification for feedback (badges, unlocks)
- ROI tracking and reporting

---

## Phase 6: Enterprise Intelligence - Organisational Insight Engine

### Objective
Elevate from individual tool to strategic asset by surfacing anonymised, actionable analytics. Turns user data into org intelligence, with privacy-by-design (e.g., differential privacy).

### Key Requirements

#### 6.1 Anonymous, Outcome-Centric Dashboards
- **Leader Visibility:**
  - Provide leaders (HR managers, admins) with visibility into:
    - **Top Execution Blockers & Solutions:** By department/role, showing which tools correlate with which resolved outcomes
    - **ROI Indicators:** Trends linking tool/program completion to self-reported metrics like productivity gain, stress reduction, and project recovery
    - **Anonymous Team Performance Data:** Overall department performance, challenges/derailers in the team
  - Privacy-preserving aggregation
- **LLM-Based Team Dynamics Analysis:**
  - Use LLM to analyze anonymous team dynamics
  - Generate insights about team collaboration patterns, conflict styles, communication gaps
  - **Unique ID Storage:** Store analysis results with unique IDs for tracking and retrieval
  - Unique IDs allow:
    - Retrieval of specific team analysis
    - Tracking changes over time
    - Linking to team interventions
    - Maintaining anonymity while enabling analysis tracking
  - Analysis includes:
    - Team conflict styles (aggregated from individual assessments)
    - Communication patterns
    - Collaboration gaps
    - Recommended team-level interventions

#### 6.2 Prescriptive Organisational Recommendations
- **Actionable Advice:**
  - Generate actionable advice such as:
    - "Teams in Department X struggle with Focus-related delays. Mandate the 'Focus Zone' onboarding module."
    - "Tool Y has high impact but low satisfaction; invest in facilitator training to improve efficacy."
  - Provide strategic recommendations based on data

#### 6.3 Systemic Improvement Triggers
- **Continuous Enhancement:**
  - Use outcome patterns to recommend enhancements to the mind-n Gym itself (e.g., "Projects fail without Synergy tools; make them mandatory in rescue stacks")
  - Automate EA interventions (e.g., "Auto-suggest the Rescue Stack when a project management ticket is flagged 'red' for >5 days")
  - Enable system-level improvements

### Technical Implementation Requirements
- Anonymous data aggregation engine
- Differential privacy implementation
- Executive dashboard system (Admin panel for HR managers)
- ROI tracking and correlation analysis
- Prescriptive recommendation engine
- System improvement trigger mechanisms
- Integration with project management systems
- LLM service for team dynamics analysis
- Unique ID generation and storage system for team analysis tracking

---

## User Journey Specifications

### User Journey 1: Project Leader with a Delayed, Fatigued Team

#### Scenario
User opens mind-n app, navigates to Execution Assistant with prompt: "I'm leading a project that is 30 days behind schedule. My team is fatigued, low on morale and short of creative ideas. How can the gym help me bring the project back on track and deliver it in time without loss of quality?"

#### Phase 1: Empathetic Diagnosis & The Structured Clarification Protocol
- **EA Response:** Express empathy, validate stress
- **Derailer Identification:** List potential cognitive and mental factors:
  - Cognitive overload & stress
  - Difficulty with focus
  - Fixed mindset/Frustration
  - Difficulty in creative problem-solving
  - Potential team friction or misalignment
- **Validation:** Ask user to confirm with YES/NO
- **User Confirms:** YES

#### Phase 2: Prescription & Co-Creation as The Tool Stack Architect
- **EA Response:** Act as Tool Stack Architect
- **Proposed Solution:** "Project Rescue Stack" — phased plan over 30 days
- **Action Plan Table:** Display recommendations with:
  - Component (Fatigue & Low Morale, Creative Drought, Schedule Recovery)
  - Objective
  - Zone (Recharge + Synergy, Creativity, Focus + Habits)
  - Tool (Gratitude Pulse App, Idea Flip Cards, Flow Sprint Timer, etc.)
  - How It Helps (with similar user stats)
  - Access/Link
- **Download/Share/Copy Options:** Available
- **Solution Explanation:** Outline how combination of tools solves the problem
- **Masterclass Recommendations:** Suggest relevant masterclasses (if scheduled)
- **Scheduling Prompt:** "Would you like me to schedule a program for you?"
- **User Confirms:** Yes

#### Phase 3: Facilitation & Action as The Execution Concierge
- **EA Action:** Create 4-week "Project Rescue" program
- **Program Structure:**
  - Week 1: Foundation & Clarity
  - Week 2: Deep Dive & Ideation
  - Week 3: Team Alignment
  - Week 4: Consolidation & Resilience
- **Calendar Integration:** Generate and send calendar invites
- **Team Setup:** Offer anonymised team dynamics report (with consent)
- **User Consents:** To scheduling, team insights, and starts assessment

#### Phase 4: The Outcome-Weighted Feedback & Learning Loop
- **Follow-up (2 days after first tool):**
  - Tool Relevance rating (1-10)
  - Short-Term Outcome Indicator
- **Check-in (14 days - Midpoint Review):**
  - Overall Stack Feedback
  - Project Outcome Status (delay reduction, morale, quality indicators)
- **Analysis & Adaptation:** EA analyzes data and adds booster sessions
- **Check-in (30 days - Final Review):**
  - Ultimate Outcome Status
  - Final Evidence
  - High-Impact Tool identification
- **Closure & Transition:** Log as successful resolution, suggest "Sustain & Prevent" routine

#### Phase 5: Enterprise Intelligence Generation
- **Segment:** Project Leaders in Tech (Crisis Mode)
- **Success Metric:** Project delivered on revised deadline with verified quality
- **Tool-Outcome Correlation:** Identify high-impact tools
- **Critical Finding:** Failure prevention insights
- **Prescriptive Recommendation:** Organizational recommendations
- **System Improvement Trigger:** Tool enhancement suggestions

---

### User Journey 2: New Manager Transition (From Individual Contributor)

#### Scenario
User opens mind-n app, navigates to Execution Assistant with prompt: "I have been promoted to become a manager from being an individual contributor. Prepare me to make a successful transition."

#### Phase 1: Empathetic Diagnosis & The Structured Clarification Protocol
- **EA Response:** Congratulate, acknowledge excitement and anxiety
- **Worry Identification:** Present options (A-F):
  - A. Imposter Syndrome & Self-Doubt
  - B. Difficulty Shifting from "Doer" to "Leader"
  - C. Anxiety about Giving Feedback & Having Difficult Conversations
  - D. Mental Overload from New Responsibilities
  - E. Pressure to Prove Yourself & Fear of Failure
  - F. Managing former peers
- **User Input:** Provides answers (e.g., B, C, F)
- **EA Synthesis:** Map transition to four key Gym Zones:
  - Identity & Value Shift → Mindset Zone
  - Building New Skills → Habits Zone
  - Navigating New Relationships → Synergy Zone & Know Yourself Zone
  - Managing New Stressors → Resilience Zone
- **Validation:** Confirm breakdown alignment

#### Phase 2: Prescription & Co-Creation as The Tool Stack Architect
- **EA Response:** Architect "First-Time Leader Foundation" stack
- **90-Day Program:** Phased program to build confidence and capability
- **Tool Explanation:** Outline how combination of tools builds foundation
- **Masterclass Recommendations:** Suggest relevant masterclasses
- **User Engagement:** Encourage enrollment

#### Phase 3: Facilitation & Action as The Execution Concierge
- **EA Action:** Handle setup as Execution Concierge
- **Program Structure:** "First-Time Manager Foundation"
  - Weeks 1-2: Self-Discovery & Mindset (Pre-Role/Onboarding)
  - Weeks 3-4: Skill Building & Simulation (First Month in Role)
  - Weeks 5-6: Integration & Resilience (Establishing Your Rhythm)
- **Team Insight Setup:** Offer confidential, aggregated report from team's Know Yourself data
- **First Action:** Launch Leadership Persona Assessment
- **User Consents:** To scheduling, team insights, and starts assessment

#### Phase 4: The Outcome-Weighted Feedback & Learning Loop
- **Follow-up (7 days):**
  - Tool Relevance rating
  - Short-Term Outcome Indicator
- **Check-in (30 days - First Milestone Review):**
  - Stack Feedback
  - Transition Outcome Status (delegation comfort, evidence, stress level)
- **Analysis & Adaptation:** EA adds booster sessions based on outcome data
- **Check-in (90 days - Final Transition Review):**
  - Ultimate Outcome Status
  - Business Evidence
  - High-Impact Tool identification
- **Closure & Transition:** Log as successful, suggest "Developing Leaders" track

#### Phase 5: Enterprise Intelligence Generation
- **Segment:** New Managers (Internal Promote, Managing Peers)
- **Success Metric:** Successful first performance review cycle
- **Tool-Outcome Correlation:** Identify high-impact tools
- **Critical Finding:** Failure prevention insights (e.g., lower usage of Habits Zone delegation tools)
- **Prescriptive Recommendation:** Automatic enrollment before official start date
- **System Improvement Trigger:** Tool enhancement suggestions (e.g., "lite" version)

---

## Critical Business Rules

### Masterclass Display Rules
- **CRITICAL:** If relevant masterclasses are not scheduled in the Witmer admin, do not show anything
- Ask if the user wants to be notified of masterclasses instead
- Only display masterclasses that are actually scheduled

### Outcome-Weighted Learning
- **CRITICAL:** The EA's algorithm must assign greater weight to outcome data than satisfaction scores
- Business results take precedence over user satisfaction ratings
- Use outcome data to drive program refinement and recommendations

### Privacy & Consent
- All data aggregation must be anonymized
- Implement privacy-by-design (e.g., differential privacy)
- Require explicit consent for team insights and data sharing
- Support GDPR compliance (opt-in consent, anonymisation)

### Phygital Integration
- Emphasize phygital options (app + in-gym QR codes)
- Support both digital and physical tool access
- Provide seamless navigation between digital and physical experiences

### Iterative Refinement
- All phases support iteration and refinement
- User feedback drives continuous improvement
- Problem breakdown loops until 90%+ alignment
- Recommendations can be tweaked based on user feedback

### Scope Limitation - Productivity Focus Only
- **CRITICAL:** The EA addresses ONLY productivity-related derailers and execution bottlenecks
- **Does NOT address:** Clinical mental health conditions (anxiety, depression)
- **Focus Areas:**
  - Work performance issues
  - Stress management in business context
  - Task completion challenges
  - Execution bottlenecks
  - Productivity derailers that impact performing business tasks (e.g., building a strategy presentation)
- **Boundary:** If users present clinical mental health concerns, EA should redirect appropriately and focus on productivity/work-related aspects only

---

## Technical Architecture Requirements

### Core Systems
1. **Dynamic Profile Engine**
   - User profile database with evolution tracking
   - Assessment integration system
   - Gamification engine
   - Privacy-preserving similarity matching

2. **Problem Understanding System**
   - Empathetic response generation
   - Problem decomposition algorithms
   - Interactive visualization (mind-maps)
   - Pattern matching and similarity search

3. **Recommendation Engine**
   - Phygital tool mapping database
   - Preference-based selection system
   - Masterclass integration (with admin schedule check)
   - Calendar integration (Google/Outlook APIs)

4. **Execution Concierge**
   - Deep linking system
   - AR integration
   - Notification system
   - TTS/STT integration

5. **Feedback & Learning System**
   - Two-tier feedback collection
   - Automated milestone check-ins
   - Outcome-weighted learning algorithm
   - Program refinement engine

6. **Enterprise Intelligence**
   - Anonymous data aggregation
   - Differential privacy implementation
   - Executive dashboard system
   - Prescriptive recommendation engine

### Integration Requirements
- Calendar APIs (Google Calendar, Outlook)
- Speech-to-Text API (OpenAI Whisper, Google Speech-to-Text)
- Text-to-Speech API (OpenAI TTS, Google TTS)
- Wearables integration (optional, opt-in)
- Project management system integration
- Email service for notifications and reminders

### Data Requirements
- User profile data (role, experience, traits, assessments, demography, gender)
- Tool database (phygital tools from 8 Zones)
- Masterclass schedule (from Witmer admin)
- Assessment templates and results
- Outcome tracking data
- Anonymized aggregated data
- Activity templates database (saved successful activity combinations)
- Role-based weight configuration
- Team dynamics analysis storage with unique IDs

---

## Success Metrics

### Primary Metrics
- **Problem Resolution Rate:** Percentage of problems successfully resolved
- **Performance Improvement:** Measurable business outcomes (productivity gains, stress reduction, project recovery)
- **Outcome Achievement:** Verified business results (not just satisfaction)

### Secondary Metrics
- User engagement (tool usage, program completion)
- Profile completion rates
- Feedback collection rates
- Masterclass enrollment rates
- Team collaboration metrics
- Enterprise adoption rates

### Enterprise Metrics
- Organizational ROI indicators
- Department/role-specific insights
- Tool efficacy by profile
- Systemic improvement triggers activated

---

## Implementation Priority

### Phase 1 (Foundation)
- Dynamic Profile Engine
- Basic Problem Understanding
- Core Recommendation System

### Phase 2 (Core Functionality)
- Tool Stack Architect (full implementation)
- Execution Concierge (basic facilitation)
- Basic Feedback System

### Phase 3 (Advanced Features)
- Outcome-Weighted Learning System
- Advanced Execution Concierge (TTS/STT, AR)
- Masterclass Integration

### Phase 4 (Enterprise)
- Enterprise Intelligence Engine
- Advanced Analytics
- System Improvement Triggers

### Phase 5 (Optimization)
- Continuous refinement based on outcome data
- Advanced personalization
- Enhanced enterprise features

---

## Notes for Development Team

1. **Differentiation:** The EA is not a generic LLM—it's a specialized execution coach with deep personalization, phygital integration, and outcome-focused analytics.

2. **Empathy First:** Always validate emotions before problem-solving. This is a core differentiator.

3. **Outcome Over Satisfaction:** Business results matter more than user satisfaction scores in the learning algorithm.

4. **Privacy by Design:** All data aggregation must be anonymized and privacy-preserving.

5. **Iterative by Nature:** Every phase supports refinement and iteration based on user feedback.

6. **Phygital Emphasis:** Always consider both digital and physical tool access options.

7. **Masterclass Rules:** Never show masterclasses that aren't scheduled. Ask about notifications instead.

8. **User Journeys:** The two detailed user journeys serve as reference implementations for the system behavior.

---

## Document Version
- **Version:** 2.0
- **Date:** December 2025
- **Source:** EA_development_client.pdf + Client Meeting Notes
- **Status:** Complete Requirements Document (Updated with Meeting Notes)
- **Updates:** Incorporated 14 meeting note requirements including scope clarification, demographic data, role-based weighting, template system, pause detection, Prafulla integrations, enhanced feedback flows, and LLM team analysis

