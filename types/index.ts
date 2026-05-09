export interface User {
  id: string
  githubId: string
  login: string
  email?: string
  avatarUrl?: string
  createdAt: Date
}

export interface Repository {
  id: string
  userId: string
  githubId: number
  fullName: string
  name: string
  language?: string
  defaultBranch: string
  webhookId?: number
  lastAnalyzedAt?: Date
  createdAt: Date
}

export interface Analysis {
  id: string
  repositoryId: string
  commitSha: string
  commitMessage?: string
  status: AnalysisStatus
  totalFiles: number
  riskScore?: number
  startedAt: Date
  completedAt?: Date
}

export type AnalysisStatus = 
  | "PENDING" 
  | "CLONING" 
  | "ANALYZING" 
  | "AI_PROCESSING" 
  | "COMPLETED" 
  | "FAILED"

export interface FileAnalysis {
  id: string
  analysisId: string
  filePath: string
  language?: string
  linesOfCode: number
  cyclomaticComplexity: number
  maxFunctionComplexity: number
  functionCount: number
  hasTests: boolean
  testFilePath?: string
  testCoverage?: number
  lastModifiedDate: Date
  daysSinceModified: number
  commitCount90d: number
  uniqueAuthors: number
  primaryAuthor?: string
  primaryAuthorActive: boolean
  importCount: number
  importedByCount: number
  isEntryPoint: boolean
  isAuthRelated: boolean
  isPaymentRelated: boolean
  riskScore: number
  riskLevel: RiskLevel
  riskFactors: RiskFactors
  businessRiskSummary?: string
  estimatedFixDays?: number
  estimatedRevenueLoss?: string
  recommendations?: Recommendation[]
}

export type RiskLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"

export interface RiskFactors {
  complexity: number
  coverage: number
  ownership: number
  staleness: number
  churn: number
  multiplier: number
}

export interface Recommendation {
  priority: number
  action: string
  effort: "Low" | "Medium" | "High"
}

export interface Dependency {
  id: string
  analysisId: string
  name: string
  ecosystem: string
  currentVersion: string
  latestVersion: string
  daysBehind: number
  cveCount: number
  highSeverityCve: number
  riskLevel: RiskLevel
}

export interface Report {
  id: string
  analysisId: string
  executiveSummary: string
  criticalCount: number
  highCount: number
  mediumCount: number
  lowCount: number
  totalRiskScore: number
  estimatedTotalDebt: string
  generatedAt: Date
}

export interface GitHubRepo {
  id: number
  name: string
  fullName: string
  description?: string
  language?: string
  defaultBranch: string
  private: boolean
  updatedAt: string
}

export interface DashboardData {
  repository: Repository
  latestAnalysis?: Analysis
  files: FileAnalysis[]
  report?: Report
  dependencies: Dependency[]
}