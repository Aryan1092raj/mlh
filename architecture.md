# Codebase Risk Engine — Architecture Document

> **Tagline:** Connect a GitHub repo. Get a living risk report that your CTO and your PM both understand.
> **Version:** 1.0.0 | **Status:** Ready to build

---

## 1. Problem Statement

Every engineering team has invisible landmines: files nobody touches because everyone's afraid to break them, dependencies from 2019, code written by someone who left, zero test coverage on auth. Devs know. PMs don't care. Tech debt never gets prioritized — until it causes a production outage that costs $200k and three sleepless nights.

**Root cause:** there is no translation layer between technical risk and business consequence.

This tool is that translation layer.

---

## 2. What It Does — Product Spec

### Core Flow
1. User logs in with GitHub OAuth
2. Connects one or more repos
3. System clones repo + runs analysis pipeline in background
4. AI (Claude) translates raw metrics into business-language risk cards
5. User gets two dashboard views: **Dev View** + **Stakeholder View**
6. On every new commit (via webhook), analysis re-runs and dashboard updates

### Dev View
- File-level risk table sorted by risk score
- Metrics per file: complexity, test coverage, bus factor, staleness, coupling
- Code snippet preview of riskiest sections
- Suggested fix priority order

### Stakeholder View
- No technical jargon
- Risk cards in plain English:
  > *"Your login system (auth/middleware.js) was last updated in 2021, has zero tests, and only one engineer has ever touched it. If it breaks during peak traffic, estimated recovery: 3–5 days. Estimated revenue impact: $45,000–$80,000."*
- Executive summary paragraph (AI-generated)
- Risk severity breakdown: Critical / High / Medium / Low
- One-click export to PDF or Markdown

### Live Updates
- GitHub webhook triggers re-analysis on push
- Dashboard reflects latest commit state within 2 minutes

---

## 3. Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | Next.js 14 (App Router), TypeScript | Full stack, SSR, API routes |
| Styling | Tailwind CSS + shadcn/ui | Speed without ugliness |
| Auth | NextAuth.js v5 (GitHub OAuth) | Native GitHub token, simple setup |
| Database | PostgreSQL | Relational, reliable, handles snapshots |
| ORM | Prisma | Type-safe, migrations, clean DX |
| Job Queue | BullMQ + Redis | Background analysis jobs, retries |
| Analysis Engine | Python 3.11 + FastAPI | Best libraries for code analysis |
| AI | Anthropic Claude claude-sonnet-4-5 API | Risk translation + business language |
| Streaming | Server-Sent Events (SSE) | Live dashboard updates |
| Deployment | Vercel (Next.js) + Railway (Python + Redis + PostgreSQL) | Free tier available for demo |

---

## 4. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                      │
│   Next.js App Router   │   Dev Dashboard │ Stakeholder View  │
└───────────────┬─────────────────────────────────────────────┘
                │ HTTPS
┌───────────────▼─────────────────────────────────────────────┐
│                    NEXT.JS API LAYER                         │
│  /api/auth   /api/repos   /api/analysis   /api/webhooks     │
└────────┬─────────────────────────┬───────────────────────────┘
         │                         │
         │ Prisma ORM              │ BullMQ Job Enqueue
         │                         │
┌────────▼────────┐      ┌─────────▼──────────────────────────┐
│   PostgreSQL    │      │              REDIS                  │
│                 │      │   Job Queue + SSE Pub/Sub Channel   │
│  Users          │      └─────────────┬──────────────────────┘
│  Repos          │                    │ Dequeue
│  Analyses       │      ┌─────────────▼──────────────────────┐
│  FileRisks      │      │       PYTHON FASTAPI SERVICE        │
│  Reports        │◄─────│                                     │
└─────────────────┘      │  1. Clone repo (gitpython)          │
                         │  2. Run analyzers (parallel)        │
                         │  3. Score files                     │
                         │  4. Store results → PostgreSQL      │
                         │  5. Trigger AI translation          │
                         └─────────────┬──────────────────────┘
                                       │
                         ┌─────────────▼──────────────────────┐
                         │       ANTHROPIC CLAUDE API          │
                         │                                     │
                         │  Input: file metrics JSON           │
                         │  Output: business risk card text    │
                         │  Stream: back to client via SSE     │
                         └────────────────────────────────────┘

GitHub Webhook → POST /api/webhooks/github → enqueue new analysis job
```

---

## 5. Database Schema (Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(cuid())
  githubId      String    @unique
  login         String
  email         String?
  avatarUrl     String?
  accessToken   String    // GitHub OAuth token (encrypted)
  createdAt     DateTime  @default(now())
  repositories  Repository[]
}

model Repository {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id])
  githubId      Int       @unique
  fullName      String    // "owner/repo"
  name          String
  language      String?
  defaultBranch String    @default("main")
  webhookId     Int?      // GitHub webhook ID
  lastAnalyzedAt DateTime?
  createdAt     DateTime  @default(now())
  analyses      Analysis[]
}

model Analysis {
  id            String    @id @default(cuid())
  repositoryId  String
  repository    Repository @relation(fields: [repositoryId], references: [id])
  commitSha     String
  commitMessage String?
  status        AnalysisStatus @default(PENDING)
  totalFiles    Int       @default(0)
  riskScore     Float?    // 0-100 overall repo risk score
  startedAt     DateTime  @default(now())
  completedAt   DateTime?
  fileAnalyses  FileAnalysis[]
  report        Report?
}

enum AnalysisStatus {
  PENDING
  CLONING
  ANALYZING
  AI_PROCESSING
  COMPLETED
  FAILED
}

model FileAnalysis {
  id                  String    @id @default(cuid())
  analysisId          String
  analysis            Analysis  @relation(fields: [analysisId], references: [id])
  filePath            String
  language            String?

  // Raw Metrics
  linesOfCode         Int
  cyclomaticComplexity Float     // average across functions in file
  maxFunctionComplexity Float    // worst single function
  functionCount       Int
  hasTests            Boolean
  testFilePath        String?   // path to associated test file if found
  testCoverage        Float?    // 0-1, null if no test runner detected

  // Git Metrics
  lastModifiedDate    DateTime
  daysSinceModified   Int
  commitCount90d      Int       // commits in last 90 days (churn)
  uniqueAuthors       Int       // all-time unique authors (bus factor)
  primaryAuthor       String?   // login of most commits
  primaryAuthorActive Boolean   @default(true) // is primary author still in repo?

  // Coupling
  importCount         Int       // how many other files import this file
  importedByCount     Int       // how many files this file imports

  // Flags
  isEntryPoint        Boolean   @default(false) // detected route/main/index
  isAuthRelated       Boolean   @default(false) // keyword: auth/login/token/session
  isPaymentRelated    Boolean   @default(false) // keyword: payment/stripe/checkout/billing

  // Risk Scoring
  riskScore           Float     // 0-100
  riskLevel           RiskLevel
  riskFactors         Json      // breakdown: {complexity: 0.8, coverage: 0.9, ...}

  // AI Generated
  businessRiskSummary String?   // plain English paragraph
  estimatedFixDays    Float?
  estimatedRevenueLoss String?  // e.g. "$20,000–$50,000"
  recommendations     Json?     // [{priority, action, effort}]
}

enum RiskLevel {
  CRITICAL
  HIGH
  MEDIUM
  LOW
}

model Dependency {
  id                String    @id @default(cuid())
  analysisId        String
  name              String
  ecosystem         String    // npm, pip, cargo, etc.
  currentVersion    String
  latestVersion     String
  daysBehind        Int
  cveCount          Int       @default(0)
  highSeverityCve   Int       @default(0)
  riskLevel         RiskLevel
}

model Report {
  id                String    @id @default(cuid())
  analysisId        String    @unique
  analysis          Analysis  @relation(fields: [analysisId], references: [id])
  executiveSummary  String    // AI-generated, stakeholder language
  criticalCount     Int
  highCount         Int
  mediumCount       Int
  lowCount          Int
  totalRiskScore    Float
  estimatedTotalDebt String   // "$X to fix everything critical"
  generatedAt       DateTime  @default(now())
}
```

---

## 6. Python Analysis Service

### File Structure
```
analyzer/
├── main.py               # FastAPI app + health check
├── worker.py             # BullMQ Python worker (listens to Redis queue)
├── analyzers/
│   ├── __init__.py
│   ├── clone.py          # Clone repo, get commit info
│   ├── complexity.py     # Cyclomatic complexity per file
│   ├── git_history.py    # Authors, churn, staleness
│   ├── test_detector.py  # Find test files, estimate coverage
│   ├── coupling.py       # Import graph analysis
│   ├── dependencies.py   # npm audit / pip-audit / CVE check
│   └── scorer.py         # Aggregate metrics → risk score 0-100
├── ai/
│   └── translator.py     # Claude API calls for business language
├── db/
│   └── writer.py         # Write results to PostgreSQL
└── requirements.txt
```

### Python Dependencies
```
fastapi==0.111.0
uvicorn==0.30.0
gitpython==3.1.43
radon==6.0.1          # cyclomatic complexity for Python files
lizard==1.17.10       # complexity for JS/TS/Go/Java/C++
anthropic==0.28.0
psycopg2-binary==2.9.9
sqlalchemy==2.0.31
redis==5.0.6
python-dotenv==1.0.1
httpx==0.27.0         # async HTTP for GitHub API
pip-audit==2.7.3      # Python dependency CVEs
```

### Risk Scoring Algorithm

```python
# analyzer/analyzers/scorer.py

def calculate_file_risk_score(metrics: FileMetrics) -> tuple[float, dict]:
    """
    Returns: (score 0-100, breakdown dict)
    100 = maximum risk. 0 = safe.
    """

    # --- Component Scores (each 0-1, higher = more risk) ---

    # Complexity (30% weight)
    complexity_score = min(metrics.cyclomatic_complexity / 20.0, 1.0)

    # Test Coverage (25% weight)
    if metrics.has_tests and metrics.test_coverage is not None:
        coverage_score = 1.0 - metrics.test_coverage
    elif metrics.has_tests:
        coverage_score = 0.3  # has tests but no coverage data
    else:
        coverage_score = 1.0  # no tests at all

    # Bus Factor / Ownership (20% weight)
    if metrics.unique_authors == 1:
        ownership_score = 1.0
    elif metrics.unique_authors == 2:
        ownership_score = 0.7
    elif metrics.unique_authors <= 4:
        ownership_score = 0.4
    else:
        ownership_score = 0.1

    # Primary author inactive → amplify ownership risk
    if not metrics.primary_author_active:
        ownership_score = min(ownership_score * 1.5, 1.0)

    # Staleness (15% weight)
    # > 2 years untouched but high coupling = dangerous
    staleness_score = min(metrics.days_since_modified / 730.0, 1.0)

    # Churn (10% weight) — too many changes = fragile
    # > 30 commits in 90 days on same file = instability
    churn_score = min(metrics.commit_count_90d / 30.0, 1.0)

    # --- Weighted Base Score ---
    base_score = (
        complexity_score  * 0.30 +
        coverage_score    * 0.25 +
        ownership_score   * 0.20 +
        staleness_score   * 0.15 +
        churn_score       * 0.10
    )

    # --- Criticality Multipliers ---
    multiplier = 1.0

    if metrics.is_auth_related:
        multiplier *= 1.4    # auth files treated more seriously

    if metrics.is_payment_related:
        multiplier *= 1.5    # payment files max concern

    if metrics.is_entry_point:
        multiplier *= 1.2

    if metrics.imported_by_count > 10:
        multiplier *= 1.3    # heavily depended on

    final_score = min(base_score * multiplier * 100, 100.0)

    breakdown = {
        "complexity": round(complexity_score, 3),
        "coverage": round(coverage_score, 3),
        "ownership": round(ownership_score, 3),
        "staleness": round(staleness_score, 3),
        "churn": round(churn_score, 3),
        "multiplier": round(multiplier, 3),
    }

    return round(final_score, 2), breakdown


def get_risk_level(score: float) -> str:
    if score >= 75: return "CRITICAL"
    if score >= 50: return "HIGH"
    if score >= 25: return "MEDIUM"
    return "LOW"
```

---

## 7. AI Translation Layer

### Claude Prompt — Per File Risk Card

```python
# analyzer/ai/translator.py

RISK_CARD_SYSTEM_PROMPT = """
You are a senior engineering advisor writing risk assessments for both 
technical and non-technical stakeholders.

You will receive raw metrics about a code file. You must produce:
1. A plain-English risk summary (2-3 sentences, zero jargon, for a PM or CTO)
2. Estimated days to fix and refactor properly
3. Estimated revenue impact if this file causes a production outage
4. 2-3 prioritized recommendations

Rules:
- Never use words like: cyclomatic complexity, coupling, refactor, codebase
- Use business language: "handles all login requests", "processes payments", 
  "has never been tested", "only one person understands this code"
- Revenue estimates should be ranges, not single numbers
- Be specific about what breaks if this file fails
- Output ONLY valid JSON, no markdown, no explanation
"""

RISK_CARD_USER_TEMPLATE = """
File: {file_path}
Language: {language}
Lines of code: {loc}
Complexity score: {complexity}/20 (higher = harder to understand)
Has tests: {has_tests}
Test coverage: {coverage}%
Days since last change: {days_stale}
Number of engineers who've ever touched this: {authors}
Primary author still active: {author_active}
Files that depend on this: {dependents}
Is this an auth/login related file: {is_auth}
Is this payment related: {is_payment}
Is this an entry point (route/main): {is_entry}
Commits in last 90 days: {churn}
Overall risk score: {risk_score}/100

Return JSON with this exact shape:
{{
  "businessRiskSummary": "string",
  "estimatedFixDays": number,
  "estimatedRevenueLoss": "string like '$20,000 – $60,000'",
  "recommendations": [
    {{ "priority": 1, "action": "string", "effort": "Low|Medium|High" }}
  ]
}}
"""
```

### Claude Prompt — Executive Summary

```python
EXECUTIVE_SUMMARY_PROMPT = """
You are writing a one-paragraph executive summary for a CTO or VP Engineering.
You will receive a list of the top critical risks in their codebase.
Write 3-4 sentences. Plain English. No jargon.
Lead with the single most dangerous risk. Close with a recommendation.
"""
```

### Streaming Strategy
- Critical + High files translated first, streamed to frontend via SSE
- Medium + Low files processed in background
- Frontend renders cards progressively as they arrive
- Total AI processing time for 50-file repo: ~30-60 seconds

---

## 8. API Routes

```
POST   /api/auth/[...nextauth]         GitHub OAuth (NextAuth)
GET    /api/repos                      List user's connected repos
POST   /api/repos                      Connect new repo (install webhook)
DELETE /api/repos/:id                  Disconnect repo
POST   /api/repos/:id/analyze          Trigger manual analysis
GET    /api/repos/:id/status           SSE stream: analysis progress
GET    /api/repos/:id/dashboard        Full dashboard data (latest analysis)
GET    /api/repos/:id/files            File risk table (paginated, sortable)
GET    /api/repos/:id/report           Stakeholder report
GET    /api/repos/:id/report/export    Export as PDF or Markdown
POST   /api/webhooks/github            GitHub push webhook handler
```

---

## 9. Frontend Structure

```
apps/web/
├── app/
│   ├── page.tsx                        # Landing page
│   ├── (auth)/
│   │   └── login/page.tsx              # Sign in with GitHub
│   ├── dashboard/
│   │   ├── page.tsx                    # Repo list
│   │   └── [repoId]/
│   │       ├── layout.tsx              # Shared layout with nav
│   │       ├── page.tsx                # Overview / redirect
│   │       ├── dev/page.tsx            # Dev Dashboard
│   │       ├── stakeholder/page.tsx    # Stakeholder Report
│   │       └── files/
│   │           └── [filePath]/page.tsx # Single file deep dive
│   └── api/
│       └── [all API routes above]
│
├── components/
│   ├── ui/                             # shadcn components
│   ├── dashboard/
│   │   ├── RiskScoreGauge.tsx          # Circular gauge 0-100
│   │   ├── FileRiskTable.tsx           # Sortable table with color coding
│   │   ├── RiskCard.tsx                # Per-file business risk card
│   │   ├── ExecutiveSummary.tsx        # AI summary with streaming
│   │   ├── AnalysisProgress.tsx        # SSE-powered live progress
│   │   ├── DependencyTable.tsx         # Outdated deps table
│   │   └── RiskBreakdownChart.tsx      # Recharts bar chart
│   └── layout/
│       ├── Navbar.tsx
│       └── Sidebar.tsx
│
├── lib/
│   ├── auth.ts                         # NextAuth config
│   ├── prisma.ts                       # Prisma client singleton
│   ├── redis.ts                        # Redis client
│   ├── queue.ts                        # BullMQ queue definitions
│   ├── github.ts                       # GitHub API helpers (Octokit)
│   └── claude.ts                       # Anthropic client + helpers
│
└── types/
    └── index.ts                        # Shared TypeScript types
```

---

## 10. Environment Variables

```bash
# .env.local (Next.js)
DATABASE_URL="postgresql://user:pass@localhost:5432/riskengine"
REDIS_URL="redis://localhost:6379"

# GitHub OAuth App
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
GITHUB_WEBHOOK_SECRET=""   # random string for webhook verification

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET=""         # openssl rand -base64 32

# Anthropic
ANTHROPIC_API_KEY=""

# Python service
ANALYZER_SERVICE_URL="http://localhost:8000"
ANALYZER_SECRET=""         # shared secret between Next.js and Python service

# .env (Python service)
DATABASE_URL="postgresql://user:pass@localhost:5432/riskengine"
REDIS_URL="redis://localhost:6379"
ANTHROPIC_API_KEY=""
ANALYZER_SECRET=""
REPOS_CLONE_PATH="/tmp/repos"   # temp dir for cloning
```

---

## 11. Analysis Job Flow (Step by Step)

```
1. User connects repo
   → POST /api/repos
   → Create Repository record in DB
   → Install GitHub webhook (POST /repos/:owner/:repo/hooks via Octokit)
   → Enqueue first analysis job in BullMQ

2. Python worker picks up job
   → Update Analysis.status = CLONING
   → git clone --depth=50 <repo_url> to /tmp/repos/<analysisId>/
   → Get latest commit SHA and message

3. File Discovery
   → Walk directory tree, skip: node_modules, .git, dist, build, vendor
   → Detect language per file by extension
   → Supported: .js .jsx .ts .tsx .py .go .java .rb .rs

4. Per-file analysis (run in parallel, ThreadPoolExecutor)
   → complexity.py   → cyclomatic complexity via lizard
   → git_history.py  → git log --follow, author list, dates, churn
   → test_detector.py → find matching test file, parse coverage if exists
   → coupling.py     → parse imports/requires, build dependency graph

5. Score each file
   → scorer.py → risk score 0-100 + breakdown
   → Write FileAnalysis records to DB

6. Dependency analysis
   → npm audit --json (if package-lock.json exists)
   → pip-audit --json (if requirements.txt exists)
   → Write Dependency records

7. Sort files by risk score descending
   → Take top 20 CRITICAL/HIGH files
   → Send to Claude API (batched, max 5 concurrent)
   → Stream AI responses back via Redis pub/sub

8. Generate Executive Summary
   → Pass top 10 risk cards to Claude
   → Write Report record to DB

9. Update Analysis.status = COMPLETED
   → Publish "analysis:complete" event to Redis
   → Next.js SSE endpoint picks up and pushes to browser
   → Clean up cloned repo from /tmp/

10. On every GitHub push webhook:
    → POST /api/webhooks/github
    → Verify HMAC signature
    → Enqueue new Analysis job
    → Repeat from step 2
```

---

## 12. SSE (Server-Sent Events) Live Updates

```typescript
// app/api/repos/[id]/status/route.ts

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const encoder = new TextEncoder()
  
  const stream = new ReadableStream({
    start(controller) {
      const redis = getRedisClient()
      const channel = `analysis:${params.id}`
      
      redis.subscribe(channel, (message) => {
        const event = `data: ${message}\n\n`
        controller.enqueue(encoder.encode(event))
        
        const parsed = JSON.parse(message)
        if (parsed.status === 'COMPLETED' || parsed.status === 'FAILED') {
          controller.close()
          redis.unsubscribe(channel)
        }
      })
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    }
  })
}
```

**Events published to Redis:**
```json
{ "status": "CLONING",       "progress": 10, "message": "Cloning repository..." }
{ "status": "ANALYZING",     "progress": 40, "message": "Analyzing 84 files..." }
{ "status": "AI_PROCESSING", "progress": 70, "message": "Translating risks...", "fileCard": { ... } }
{ "status": "COMPLETED",     "progress": 100, "reportId": "..." }
```

---

## 13. Deployment

### docker-compose.yml (local dev)
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: riskengine
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  analyzer:
    build: ./analyzer
    environment:
      DATABASE_URL: postgresql://user:password@postgres:5432/riskengine
      REDIS_URL: redis://redis:6379
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY}
    depends_on:
      - postgres
      - redis
    volumes:
      - /tmp/repos:/tmp/repos

volumes:
  pgdata:
```

### Production (Railway)
- **Next.js** → Vercel (automatic, free tier)
- **PostgreSQL** → Railway PostgreSQL plugin
- **Redis** → Railway Redis plugin
- **Python analyzer** → Railway service (Dockerfile)
- Set all env vars in Railway dashboard

---

## 14. Build Order for the Code Writer

Follow this exact order. Each step is independently testable.

**Phase 1 — Foundation (Day 1 morning)**
1. Init Next.js 14 project with TypeScript + Tailwind + shadcn
2. Set up PostgreSQL + Prisma + run migrations
3. Set up Redis locally via Docker
4. GitHub OAuth with NextAuth — login/logout working
5. Basic repo list page (hardcoded UI, no data)

**Phase 2 — GitHub Integration (Day 1 afternoon)**
6. GET /api/repos — list user's GitHub repos via Octokit
7. POST /api/repos — save selected repo to DB + install webhook
8. Webhook endpoint — verify signature, log payload

**Phase 3 — Python Analyzer (Day 2)**
9. FastAPI service running, health check endpoint
10. Clone analyzer working (gitpython)
11. Complexity analyzer (lizard) — returns metrics per file
12. Git history analyzer (git log parsing)
13. Test detector (file name heuristics)
14. Coupling analyzer (regex import parsing)
15. Scorer — takes all metrics, returns risk score
16. BullMQ job: Next.js enqueues, Python dequeues and runs full pipeline
17. Writes FileAnalysis records to DB

**Phase 4 — AI Layer (Day 3 morning)**
18. Claude API client in Python
19. Per-file risk card generation (prompt + parse JSON response)
20. Executive summary generation
21. Writes Report record to DB
22. Publishes events to Redis during processing

**Phase 5 — Dashboard (Day 3 afternoon)**
23. SSE endpoint in Next.js
24. AnalysisProgress component with live updates
25. FileRiskTable component (sortable, color coded by risk level)
26. RiskCard component (business language card)
27. ExecutiveSummary component (streaming text)
28. RiskScoreGauge component
29. Dev View page assembled
30. Stakeholder View page assembled

**Phase 6 — Polish + Demo (Day 4)**
31. PDF export (use `@react-pdf/renderer` or puppeteer)
32. Webhook auto-trigger re-analysis on push
33. Landing page
34. Seed database with demo repo (use a real open source repo with known issues)
35. Record demo video

---

## 15. Demo Script (For Judges)

1. Open landing page — headline: *"Your codebase has landmines. We find them."*
2. Click "Connect GitHub" → OAuth → choose a repo
3. Analysis starts → show live progress bar (SSE)
4. First risk cards stream in — critical files in red
5. Switch to **Stakeholder View**
   > *"Your payment handler (lib/stripe.js) was last touched 847 days ago, has no tests, and only one engineer has ever committed to it. He left the company 6 months ago. If it fails during a sale: estimated 4–6 days to recover, $40,000–$90,000 revenue loss."*
6. Show dependency table — one critical CVE highlighted
7. Show "Export Report" → download PDF
8. Make a commit to the repo → show webhook firing → new analysis auto-runs

---

## 16. Potential GHW Challenges This Hits

| Challenge Type | How |
|---|---|
| Build with LLM API | Claude API for risk translation |
| Deploy an AI app | Vercel + Railway |
| Use streaming | SSE for live dashboard |
| Open source | Publish repo, good README |
| Demo video | Demo script above |
| Technical write-up | This document |
| Use GitHub API | OAuth + webhooks + Octokit |

---

*Architecture designed for GHW: GenAI Week — built to be functional, impressive, and completable in 4 days by a full-stack developer.*
