# Mindn 2.0 System Architecture

## Overview Architecture Diagram

```mermaid
graph TB
    subgraph "User Roles"
        IU[Individual User]
        MU[Manager User]
        EA[Enterprise Admin]
    end

    subgraph "Frontend Layer - Web & Mobile"
        subgraph "Web Frontend - React"
            WC[Chat Interface]
            WD[Dashboard]
            WF[Favorites]
            WCAL[Calendar]
            WA[Audio Chat]
            WASS[Assessments]
            WMD[Manager Dashboard]
            WAD[Admin Dashboard]
        end
        subgraph "Mobile App"
            MC[Chat]
            MD[Dashboard]
            MA[Audio Features]
            MASS[Assessments]
        end
    end

    subgraph "Backend API Layer - Node.js/Express"
        subgraph "Authentication & Authorization"
            AUTH[Auth Routes]
            MIDDLEWARE[Role Middleware]
        end
        
        subgraph "Core Services"
            CHAT[Chat Routes]
            MEMORY[Memory Service]
            AI[AI Service]
            TOOL[Tool Service]
        end
        
        subgraph "Content Services"
            REC[Recommendation Service]
            CONTENT[Content Routes]
            FAV[Favorites Routes]
            CAL[Calendar/Scheduler Service]
        end
        
        subgraph "Audio Services"
            AUDIO[Audio Service]
            AUDIOCHAT[Audio Chat Routes]
            STT[Speech-to-Text]
            TTS[Text-to-Speech]
        end
        
        subgraph "Assessment Services"
            ASSESS[Assessment Service]
            ASSESSROUTES[Assessment Routes]
        end
        
        subgraph "Manager Services"
            MANAGER[Manager Routes]
            TEAM[Team Management]
            ASSIGN[Module Assignment]
        end
        
        subgraph "Admin Services"
            ADMIN[Admin Routes]
            AUDIT[Audit Service]
            REPORT[Reporting Service]
            LICENSE[License Management]
        end
        
        subgraph "Compliance Services"
            COMPLIANCE[Compliance Service]
            GDPR[GDPR Management]
        end
        
        subgraph "Notification Services"
            NOTIF[Notification Service]
            PROACTIVE[Proactive Service]
        end
    end

    subgraph "Database Layer - PostgreSQL"
        subgraph "User & Auth"
            USERS[users]
            CONTEXT[user_context_memory]
            JOURNAL[journal_entries]
            AIMEM[ai_generated_memories]
        end
        
        subgraph "Content & Recommendations"
            PROGRAMS[programs]
            MASTERCLASSES[masterclasses]
            CONTENT_TAGS[content_tags]
            RECS[content_recommendations]
            FAVS[favorites]
        end
        
        subgraph "Chat & Audio"
            CHAT_MSG[chat_messages]
            TOOL_SUG[tool_suggestions]
        end
        
        subgraph "Calendar & Scheduling"
            SCHED[scheduled_items]
            CAL_EVENTS[calendar_events]
        end
        
        subgraph "Assessments"
            ASSESS_TBL[assessments]
            ASSESS_RESP[assessment_responses]
            ASSESS_ASSIGN[assessment_assignments]
        end
        
        subgraph "Enterprise & Teams"
            ORGS[organizations]
            TEAMS[teams]
            TEAM_MEMBERS[team_members]
            MOD_ASSIGN[module_assignments]
            LICENSES[licenses]
        end
        
        subgraph "Audit & Compliance"
            AUDIT_LOGS[audit_logs]
            CONSENT[consent_tracking]
            DEL_REQ[data_deletion_requests]
        end
        
        subgraph "Progress & Analytics"
            PROGRESS[user_progress]
            MICRO[micro_habits]
        end
    end

    subgraph "External Services"
        OPENAI[OpenAI API<br/>GPT-3.5/4, Whisper, TTS]
        TOOL_API[Tool Backend API<br/>400+ Tools]
        EMAIL[Email Service<br/>Notifications]
        CAL_API[Calendar APIs<br/>Google/Outlook]
        RAG[RAG System<br/>Knowledge Mapping]
    end

    subgraph "Caching Layer"
        REDIS[Redis Cache]
    end

    %% User to Frontend
    IU --> WC
    IU --> WD
    IU --> WF
    IU --> WCAL
    IU --> WA
    IU --> WASS
    MU --> WMD
    MU --> WC
    EA --> WAD
    EA --> WMD

    %% Frontend to Backend
    WC --> CHAT
    WD --> CHAT
    WF --> FAV
    WCAL --> CAL
    WA --> AUDIOCHAT
    WASS --> ASSESSROUTES
    WMD --> MANAGER
    WAD --> ADMIN

    %% Backend Routes to Services
    CHAT --> AI
    CHAT --> MEMORY
    CHAT --> TOOL
    CHAT --> REC
    FAV --> CONTENT
    CAL --> CAL
    AUDIOCHAT --> AUDIO
    ASSESSROUTES --> ASSESS
    MANAGER --> TEAM
    MANAGER --> ASSIGN
    ADMIN --> AUDIT
    ADMIN --> REPORT
    ADMIN --> LICENSE

    %% Services to Database
    AI --> CHAT_MSG
    AI --> CONTEXT
    MEMORY --> CONTEXT
    MEMORY --> JOURNAL
    MEMORY --> AIMEM
    TOOL --> TOOL_SUG
    REC --> RECS
    REC --> PROGRAMS
    REC --> MASTERCLASSES
    REC --> CONTENT_TAGS
    FAV --> FAVS
    CAL --> SCHED
    CAL --> CAL_EVENTS
    AUDIO --> CHAT_MSG
    ASSESS --> ASSESS_TBL
    ASSESS --> ASSESS_RESP
    ASSESS --> ASSESS_ASSIGN
    TEAM --> TEAMS
    TEAM --> TEAM_MEMBERS
    ASSIGN --> MOD_ASSIGN
    AUDIT --> AUDIT_LOGS
    REPORT --> PROGRESS
    REPORT --> CHAT_MSG
    LICENSE --> LICENSES
    COMPLIANCE --> CONSENT
    COMPLIANCE --> DEL_REQ
    PROACTIVE --> CHAT_MSG

    %% Services to External APIs
    AI --> OPENAI
    AUDIO --> OPENAI
    AUDIO --> STT
    AUDIO --> TTS
    TOOL --> TOOL_API
    REC --> RAG
    NOTIF --> EMAIL
    CAL --> CAL_API

    %% Caching
    REC --> REDIS
    REPORT --> REDIS
    CONTENT --> REDIS

    %% Authentication Flow
    AUTH --> USERS
    AUTH --> MIDDLEWARE
    MIDDLEWARE --> USERS

    %% Styling
    classDef userRole fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    classDef frontend fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    classDef backend fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    classDef database fill:#fff3e0,stroke:#e65100,stroke-width:2px
    classDef external fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    classDef cache fill:#e0f2f1,stroke:#004d40,stroke-width:2px

    class IU,MU,EA userRole
    class WC,WD,WF,WCAL,WA,WASS,WMD,WAD,MC,MD,MA,MASS frontend
    class AUTH,MIDDLEWARE,CHAT,MEMORY,AI,TOOL,REC,CONTENT,FAV,CAL,AUDIO,AUDIOCHAT,STT,TTS,ASSESS,ASSESSROUTES,MANAGER,TEAM,ASSIGN,ADMIN,AUDIT,REPORT,LICENSE,COMPLIANCE,GDPR,NOTIF,PROACTIVE backend
    class USERS,CONTEXT,JOURNAL,AIMEM,PROGRAMS,MASTERCLASSES,CONTENT_TAGS,RECS,FAVS,CHAT_MSG,TOOL_SUG,SCHED,CAL_EVENTS,ASSESS_TBL,ASSESS_RESP,ASSESS_ASSIGN,ORGS,TEAMS,TEAM_MEMBERS,MOD_ASSIGN,LICENSES,AUDIT_LOGS,CONSENT,DEL_REQ,PROGRESS,MICRO database
    class OPENAI,TOOL_API,EMAIL,CAL_API,RAG external
    class REDIS cache
```

## Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant API as Backend API
    participant AI as AI Service
    participant DB as Database
    participant EXT as External APIs

    Note over U,EXT: Chat Interaction Flow
    U->>F: Send Message (Text/Audio)
    F->>API: POST /chat/message
    API->>DB: Get User Context
    API->>AI: Analyze Mood & Generate Response
    AI->>EXT: OpenAI API Call
    EXT-->>AI: AI Response
    AI->>DB: Store Message & Mood
    API->>DB: Get Tool Suggestions
    API->>EXT: Tool Backend API
    EXT-->>API: Tool Recommendations
    API->>DB: Store Suggestions
    API-->>F: Response + Suggestions
    F-->>U: Display Response

    Note over U,EXT: Assessment Flow
    U->>F: Start Assessment
    F->>API: POST /assessments/start
    API->>DB: Get Assessment Template
    API-->>F: First Question
    F-->>U: Display Question
    U->>F: Answer (Text/Audio)
    F->>API: POST /assessments/answer
    API->>DB: Store Response
    API->>AI: Process Answer
    API-->>F: Next Question/Results
    F-->>U: Display Results

    Note over U,EXT: Manager Flow
    U->>F: View Team Dashboard
    F->>API: GET /manager/team-insights
    API->>DB: Aggregate Team Data
    API->>DB: Get Team Members
    API-->>F: Aggregated Insights
    F-->>U: Display Team Progress

    Note over U,EXT: Admin Flow
    U->>F: View Admin Dashboard
    F->>API: GET /admin/metrics
    API->>DB: Query All Users
    API->>DB: Aggregate Metrics
    API->>DB: Get Audit Logs
    API-->>F: Dashboard Data
    F-->>U: Display Metrics
```

## Component Interaction Diagram

```mermaid
graph LR
    subgraph "Frontend Components"
        A[Chat Component]
        B[Dashboard Component]
        C[Calendar Component]
        D[Favorites Component]
        E[Audio Chat Component]
        F[Assessment Component]
        G[Manager Dashboard]
        H[Admin Dashboard]
    end

    subgraph "Backend Services"
        I[Chat Service]
        J[Memory Service]
        K[AI Service]
        L[Recommendation Service]
        M[Scheduler Service]
        N[Audio Service]
        O[Assessment Service]
        P[Manager Service]
        Q[Admin Service]
    end

    subgraph "Data Layer"
        R[(PostgreSQL)]
        S[(Redis Cache)]
    end

    A --> I
    A --> N
    B --> I
    C --> M
    D --> L
    E --> N
    F --> O
    G --> P
    H --> Q

    I --> J
    I --> K
    I --> L
    L --> R
    L --> S
    M --> R
    N --> K
    O --> K
    P --> R
    Q --> R

    J --> R
    K --> R
    K --> S
```

## Database Schema Relationships

```mermaid
erDiagram
    users ||--o{ user_context_memory : has
    users ||--o{ chat_messages : sends
    users ||--o{ tool_suggestions : receives
    users ||--o{ consent_tracking : gives
    users ||--o{ data_deletion_requests : requests
    users ||--o{ teams : manages
    users ||--o{ team_members : belongs_to
    users ||--o{ organizations : belongs_to
    
    organizations ||--o{ teams : contains
    organizations ||--o{ licenses : has
    
    teams ||--o{ team_members : contains
    
    assessments ||--o{ assessment_responses : generates
    assessments ||--o{ assessment_assignments : assigned_as
    
    programs ||--o{ module_assignments : assigned_as
    masterclasses ||--o{ module_assignments : assigned_as
    
    users {
        int id PK
        string email
        string password_hash
        string role
        jsonb onboarding_data
    }
    
    user_context_memory {
        int id PK
        int user_id FK
        text ai_backstory
        text key_memories
        jsonb preferences
    }
    
    chat_messages {
        int id PK
        int user_id FK
        text message
        text response
        string interaction_mode
        text transcript
    }
    
    organizations {
        int id PK
        string name
        string domain
    }
    
    teams {
        int id PK
        int manager_id FK
        int organization_id FK
        string team_name
    }
    
    assessments {
        int id PK
        string name
        string type
        jsonb questions
    }
    
    consent_tracking {
        int id PK
        int user_id FK
        string consent_type
        boolean consent_given
        timestamp consented_at
    }
```

