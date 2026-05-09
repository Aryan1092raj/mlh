# Codebase Risk Engine

> Connect a GitHub repo. Get a living risk report that your CTO and your PM both understand.

A full-stack application that analyzes GitHub repositories for technical risk and translates metrics into business-language risk cards using AI (Groq).

## Features

- **GitHub OAuth** - Sign in with your GitHub account
- **Repository Analysis** - Connect repos and analyze code risk
- **Risk Scoring** - Calculates risk scores based on complexity, test coverage, ownership, staleness, and churn
- **AI Translation** - Groq-powered AI generates plain English risk summaries
- **Two Views** - Dev View (technical) and Stakeholder View (business language)
- **Live Updates** - GitHub webhooks trigger re-analysis on push

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API routes, Prisma ORM
- **Database**: PostgreSQL
- **Queue**: Redis + BullMQ
- **Analyzer**: Python FastAPI
- **AI**: Groq (Mixtral model)

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- PostgreSQL
- Redis
- Docker (optional)

### 1. Clone and Install

```bash
# Install Node dependencies
npm install

# Generate Prisma client
npx prisma generate
```

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` - GitHub OAuth app credentials
- `GROQ_API_KEY` - Groq API key
- `NEXTAUTH_SECRET` - Generate with: `openssl rand -base64 32`

### 3. Database Setup

```bash
# Run migrations
npx prisma migrate dev

# Or push schema
npx prisma db push
```

### 4. Start Services

#### Option A: Docker (Recommended)

```bash
docker-compose up -d
```

This starts PostgreSQL, Redis, and the Python analyzer service.

#### Option B: Manual

```bash
# Start PostgreSQL
# Start Redis

# Start Python analyzer
cd analyzer
pip install -r requirements.txt
python worker.py

# Start Next.js
npm run dev
```

### 5. Create GitHub OAuth App

1. Go to GitHub Settings → Developer settings → OAuth Apps
2. Create new OAuth App
3. Set Homepage URL to `http://localhost:3000`
4. Set Authorization callback URL to `http://localhost:3000/api/auth/callback/github`
5. Copy Client ID and Secret to your `.env`

### 6. Run

Open http://localhost:3000 and sign in with GitHub!

## Project Structure

```
.
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard pages
│   └── page.tsx           # Landing page
├── components/            # React components
│   ├── ui/                # shadcn/ui components
│   ├── dashboard/         # Dashboard components
│   └── layout/            # Layout components
├── lib/                   # Utilities
│   ├── auth.ts            # NextAuth config
│   ├── prisma.ts          # Prisma client
│   ├── redis.ts           # Redis client
│   └── github.ts          # GitHub API helpers
├── analyzer/              # Python FastAPI service
│   ├── analyzers/         # Code analyzers
│   ├── ai/                # Groq AI integration
│   ├── db/                # Database models
│   └── worker.py          # Background worker
├── prisma/                # Prisma schema
└── types/                 # TypeScript types
```

## License

MIT