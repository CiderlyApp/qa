# Схема базы данных CaseFlow (TCAC)

## Диаграмма связей сущностей (Entity-Relationship)

```mermaid
erDiagram
    Organization ||--o{ UserMembership : has
    Organization ||--o{ Project : owns
    Organization ||--o{ Agent : registers
    Organization ||--o{ AuditLog : records

    User ||--o{ UserMembership : belongs
    User ||--o{ ManualCase : owns
    User ||--o{ TestRun : triggers

    Project ||--o{ Repository : contains
    Project ||--o{ ManualCase : defines
    Project ||--o{ AutomatedTest : discovers
    Project ||--o{ TestPlan : organizes
    Project ||--o{ TestRun : executes
    Project ||--o{ Environment : configures
    Project ||--o{ Secret : secures

    Repository ||--o{ SourceFile : contains
    Repository ||--o{ SyncJob : tracks

    SourceFile ||--o{ ManualCase : locates
    SourceFile ||--o{ AutomatedTest : locates

    ManualCase ||--o{ CaseVersion : versions
    ManualCase ||--o{ TestPlanItem : includes
    ManualCase ||--o{ RunItem : executes

    AutomatedTest ||--o{ TestPlanItem : includes
    AutomatedTest ||--o{ RunItem : executes

    TestPlan ||--o{ TestPlanVersion : versions
    TestPlan ||--o{ TestPlanItem : contains
    TestPlan ||--o{ TestRun : instantiated_by

    TestRun ||--o{ RunItem : contains
    RunItem ||--o{ RunAttempt : retries
    RunAttempt ||--o{ Artifact : produces