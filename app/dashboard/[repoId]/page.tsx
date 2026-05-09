import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RiskScoreGauge } from "@/components/dashboard/RiskScoreGauge"
import { BarChart3, Play, GitBranch, Clock, FileCode } from "lucide-react"

async function getRepositoryData(repoId: string, userId: string) {
  const repo = await prisma.repository.findFirst({
    where: { id: repoId, userId },
    include: {
      analyses: {
        orderBy: { startedAt: "desc" },
        take: 1,
        include: {
          report: true,
        },
      },
    },
  })
  
  return repo
}

export default async function RepoOverviewPage({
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
  
  return (
    <div className="space-y-8">
      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileCode className="h-4 w-4" />
              Repository
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{repository.name}</div>
            <div className="text-sm text-muted-foreground">{repository.language || "Unknown"}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Risk Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            {latestAnalysis?.riskScore !== null && latestAnalysis?.riskScore !== undefined ? (
              <div className="flex items-center justify-center">
                <RiskScoreGauge score={latestAnalysis.riskScore} size="sm" />
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Not analyzed</div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <GitBranch className="h-4 w-4" />
              Last Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            {latestAnalysis?.completedAt ? (
              <div className="text-lg">
                {new Date(latestAnalysis.completedAt).toLocaleDateString()}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Never</div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={latestAnalysis?.status === "COMPLETED" ? "text-green-600" : "text-yellow-600"}>
              {latestAnalysis?.status || "Not started"}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4">
          <form action={`/api/repos/${params.repoId}/analyze`} method="POST">
            <Button type="submit">
              <Play className="h-4 w-4 mr-2" />
              Run Analysis
            </Button>
          </form>
          <Button variant="outline" asChild>
            <a href={`/dashboard/${params.repoId}/dev`}>View Details</a>
          </Button>
          <Button variant="outline" asChild>
            <a href={`/dashboard/${params.repoId}/stakeholder`}>Stakeholder Report</a>
          </Button>
        </CardContent>
      </Card>
      
      {/* Recent Activity */}
      {latestAnalysis && (
        <Card>
          <CardHeader>
            <CardTitle>Latest Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Commit:</span>
                <span className="font-mono">{latestAnalysis.commitSha?.substring(0, 7) || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Files analyzed:</span>
                <span>{latestAnalysis.totalFiles || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status:</span>
                <span>{latestAnalysis.status}</span>
              </div>
              {latestAnalysis.report && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Critical files:</span>
                    <span className="text-red-600">{latestAnalysis.report.criticalCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">High risk files:</span>
                    <span className="text-orange-600">{latestAnalysis.report.highCount}</span>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}