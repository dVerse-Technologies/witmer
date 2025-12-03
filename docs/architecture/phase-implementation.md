# Phase-by-Phase Implementation Architecture

## Phase 1: Initial Setup - Database & GDPR Compliance

```mermaid
graph TB
    subgraph "Database Updates"
        A[users table<br/>+ role<br/>+ onboarding_data]
        B[consent_tracking table]
        C[data_deletion_requests table]
        D[organizations table]
        E[teams table]
        F[team_members table]
    end

    subgraph "Services"
        G[complianceService.js<br/>GDPR Management]
        H[Auth Routes<br/>+ Consent Capture]
    end

    A --> G
    B --> G
    C --> G
    D --> E
    E --> F
    H --> G
```

## Phase 2 & 3: Content Management & Recommendations

```mermaid
graph LR
    subgraph "Content System"
        A[content table]
        B[content_tags table]
        C[content_recommendations table]
        D[favorites table]
    end

    subgraph "Services"
        E[recommendationService.js]
        F[AI Recommendation Engine]
    end

    subgraph "Calendar System"
        G[scheduled_items table]
        H[calendar_events table]
        I[schedulerService.js]
    end

    A --> E
    B --> E
    C --> E
    E --> F
    G --> I
    H --> I
```

## Phase 4: Audio Chat Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant API as Audio Chat API
    participant STT as Speech-to-Text
    participant AI as AI Service
    participant TTS as Text-to-Speech
    participant DB as Database

    U->>F: Record Audio
    F->>API: POST /audio-chat/message
    API->>STT: Transcribe Audio
    STT-->>API: Text Transcript
    API->>AI: Generate Response
    AI-->>API: Text Response
    API->>TTS: Convert to Speech
    TTS-->>API: Audio File
    API->>DB: Store Message + Transcript
    API-->>F: Response + Audio URL
    F-->>U: Play Audio Response
```

## Phase 5 & 6: Assessment Flow

```mermaid
graph TB
    subgraph "Assessment System"
        A[assessments table]
        B[assessment_responses table]
        C[assessment_assignments table]
    end

    subgraph "Services"
        D[assessmentService.js]
        E[Audio Processing]
    end

    subgraph "Flow"
        F[Start Assessment]
        G[Submit Answers]
        H[Calculate Score]
        I[Store Results]
    end

    A --> D
    B --> D
    C --> D
    D --> F
    F --> G
    G --> E
    G --> H
    H --> I
```

## Phase 7: Manager Flow

```mermaid
graph TB
    subgraph "Manager Actions"
        A[Create Teams]
        B[Upload Team Members]
        C[Assign Modules]
        D[View Team Insights]
    end

    subgraph "Data Aggregation"
        E[Team Member Data]
        F[Anonymized Aggregation]
        G[Progress Metrics]
    end

    subgraph "Database"
        H[teams table]
        I[team_members table]
        J[module_assignments table]
    end

    A --> H
    B --> I
    C --> J
    D --> E
    E --> F
    F --> G
```

## Phase 8 & 9: Admin Dashboard & Reporting

```mermaid
graph TB
    subgraph "Admin Dashboard"
        A[Platform Metrics]
        B[Usage Analytics]
        C[Assessment Reports]
        D[License Management]
    end

    subgraph "Reporting Service"
        E[reportingService.js]
        F[Data Aggregation]
        G[Custom Queries]
    end

    subgraph "Audit System"
        H[audit_logs table]
        I[auditService.js]
        J[Audit Reports]
    end

    A --> E
    B --> E
    C --> E
    D --> E
    E --> F
    E --> G
    H --> I
    I --> J
```

## Complete System Data Flow

```mermaid
graph TB
    subgraph "User Layer"
        U1[Individual User]
        U2[Manager]
        U3[Admin]
    end

    subgraph "API Layer"
        API1[Chat API]
        API2[Audio API]
        API3[Assessment API]
        API4[Manager API]
        API5[Admin API]
    end

    subgraph "Service Layer"
        S1[AI Service]
        S2[Audio Service]
        S3[Assessment Service]
        S4[Recommendation Service]
        S5[Reporting Service]
        S6[Audit Service]
    end

    subgraph "Database"
        DB[(PostgreSQL)]
    end

    U1 --> API1
    U1 --> API2
    U1 --> API3
    U2 --> API4
    U3 --> API5

    API1 --> S1
    API2 --> S2
    API3 --> S3
    API1 --> S4
    API5 --> S5
    API5 --> S6

    S1 --> DB
    S2 --> DB
    S3 --> DB
    S4 --> DB
    S5 --> DB
    S6 --> DB
```

