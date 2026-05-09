import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { FileRiskTable, FileRisk } from "@/components/dashboard/FileRiskTable"
import { RiskScoreGauge } from "@/components/dashboard/RiskScoreGauge"
import { RiskBreakdownChart } from "@/components/dashboard/RiskBreakdownChart"
import { DependencyTable, Dependency } from "@/components/dashboard/DependencyTable"
import { AnalysisProgress } from "@/components/dashboard/AnalysisProgress"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Play, FileCode, GitBranch } from "lucide-react"

async function getRepositoryData(repoId: string, userId: string) {
  const repo = await prisma.repository.findFirst({
    where: { id: repoId, userId },
    include: {
      analyses: {
        orderBy: { startedAt: "desc" },
        take: 1,
        include: {
          fileAnalyses: {
            orderBy: { riskScore: "desc" },
          },
          report: true,
          dependencies: true,
        },
      },
    },
  })
  
  return repo
}

export default async function DevDashboardPage({
  params,
}: {
  params: { repoId: string }
}) {
  const session = await auth()
  
  if (!session?.user?.id) {
    redirect("/api/auth/signin")
  }
  
  const repository = await getRepositoryData(params.repoId, session.user.id)
  
  if (!repository) {
    redirect("/dashboard")
  }
  
  const latestAnalysis = repository.analyses[0]
  
  // If no analysis, show prompt to run one
  if (!latestAnalysis || latestAnalysis.status !== "COMPLETED") {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Run Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              No analysis has been run yet. Run an analysis to see risk insights.
            </p>
            <form action={`/api/repos/${params.repoId}/analyze`} method="POST">
              <Button type="submit">
                <Play className="h-4 w-4 mr-2" />
                Run Analysis
              </Button>
            </form>
          </CardContent>
        </Card>
        
        {latestAnalysis && latestAnalysis.status !== "COMPLETED" && (
          <AnalysisProgress analysisId={latestAnalysis.id} initialStatus={latestAnalysis.status as any} />
        )}
      </div>
    )
  }
  
  const fileRisks: FileRisk[] = latestAnalysis.fileAnalyses.map((fa) => ({
    id: fa.id,
    filePath: fa.filePath,
    language: fa.language,
    riskScore: fa.riskScore,
    riskLevel: fa.riskLevel as any,
    linesOfCode: fa.linesOfCode,
    hasTests: fa.hasTests,
    daysSinceModified: fa.daysSinceModified,
    uniqueAuthors: fa.uniqueAuthors,
    businessRiskSummary: fa.businessRiskSummary,
  }))
  
  const dependencies: Dependency[] = latestAnalysis.dependencies.map((d) => ({
    id: d.id,
    name: d.name,
    ecosystem: d.ecosystem,
    currentVersion: d.currentVersion,
    latestVersion: d.latestVersion,
    daysBehind: d.daysBehind,
    cveCount: d.cveCount,
    highSeverityCve: d.highSeverityCve,
    riskLevel: d.riskLevel as any,
  }))
  
  const report = latestAnalysis.report
  
  const criticalCount = report?.criticalCount || 0
  const highCount = report?.highCount || 0
  const mediumCount = report?.mediumCount || 0
  const lowCount = report?.lowCount || 0
  
  return (
    <div className="space-y-8">
      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Files</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-2">
              <FileCode className="h-5 w-5 text-muted-foreground" />
              {latestAnalysis.totalFiles}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overall Risk</CardTitle>
          </CardHeader>
          <CardContent>
            <RiskScoreGauge score={latestAnalysis.riskScore || 0} size="sm" />
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Commit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-mono break-all">
              {latestAnalysis.commitSha.substring(0, 7)}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {latestAnalysis.commitMessage || "No message"}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Last Analyzed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg">
              {latestAnalysis.completedAt
                ? new Date(latestAnalysis.completedAt).toLocaleDateString()
                : "Never"}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Risk Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        <RiskBreakdownChart
          criticalCount={criticalCount}
          highCount={highCount}
          mediumCount={mediumCount}
          lowCount={lowCount}
        />
        
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              Analyzed {latestAnalysis.totalFiles} files. Found {criticalCount} critical, {highCount} high, {mediumCount} medium, and {lowCount} low risk files.
              {latestAnalysis.riskScore && ` Overall repository risk score: ${latestAnalysis.riskScore}/100.`}
            </p>
          </CardContent>
        </Card>
      </div>
      
      {/* Dependencies */}
      {dependencies.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Dependencies</h2>
          <DependencyTable dependencies={dependencies} />
        </div>
      )}
      
      {/* File Risk Table */}
      <div>
        <h2 className="text-xl font-semibold mb-4">File Risk Details</h2>
        <FileRiskTable files={fileRisks} />
      </div>
    </div>
  )
}