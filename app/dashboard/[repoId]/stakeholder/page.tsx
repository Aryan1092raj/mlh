import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ExecutiveSummary } from "@/components/dashboard/ExecutiveSummary"
import { RiskCard } from "@/components/dashboard/RiskCard"
import { RiskScoreGauge } from "@/components/dashboard/RiskScoreGauge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, Play, AlertTriangle } from "lucide-react"

async function getRepositoryData(repoId: string, userId: string) {
  const repo = await prisma.repository.findFirst({
    where: { id: repoId, userId },
    include: {
      analyses: {
        orderBy: { startedAt: "desc" },
        take: 1,
        include: {
          fileAnalyses: {
            where: {
              riskLevel: { in: ["CRITICAL", "HIGH"] },
            },
            orderBy: { riskScore: "desc" },
            take: 10,
          },
          report: true,
        },
      },
    },
  })
  
  return repo
}

export default async function StakeholderPage({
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
  
  // If no analysis or not completed
  if (!latestAnalysis || latestAnalysis.status !== "COMPLETED") {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Stakeholder Report</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="font-semibold">No analysis available</p>
                <p className="text-sm text-muted-foreground">
                  Run an analysis first to generate a stakeholder report.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  const report = latestAnalysis.report
  
  if (!report) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p>Report not available yet.</p>
        </CardContent>
      </Card>
    )
  }
  
  const criticalFiles = latestAnalysis.fileAnalyses.filter(
    (fa) => fa.riskLevel === "CRITICAL" || fa.riskLevel === "HIGH"
  )
  
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Stakeholder Risk Report</h2>
          <p className="text-muted-foreground">
            Business impact analysis for {repository.name}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>
      
      {/* Risk Score */}
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-4">Overall Repository Risk</p>
          <RiskScoreGauge score={latestAnalysis.riskScore || 0} size="lg" />
        </div>
      </div>
      
      {/* Executive Summary */}
      <ExecutiveSummary
        summary={report.executiveSummary}
        criticalCount={report.criticalCount}
        highCount={report.highCount}
        mediumCount={report.mediumCount}
        lowCount={report.lowCount}
        totalRiskScore={report.totalRiskScore}
        estimatedTotalDebt={report.estimatedTotalDebt}
      />
      
      {/* Top Risk Cards */}
      {criticalFiles.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4">Top Business Risks</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {criticalFiles.slice(0, 6).map((file) => (
              <RiskCard
                key={file.id}
                filePath={file.filePath}
                riskScore={file.riskScore}
                riskLevel={file.riskLevel as any}
                businessRiskSummary={file.businessRiskSummary}
                estimatedFixDays={file.estimatedFixDays}
                estimatedRevenueLoss={file.estimatedRevenueLoss}
                recommendations={file.recommendations as any}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}