import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, GitBranch, ExternalLink, Play } from "lucide-react"
import Link from "next/link"

async function getRepositories(userId: string) {
  return await prisma.repository.findMany({
    where: { userId },
    include: {
      analyses: {
        orderBy: { startedAt: "desc" },
        take: 1,
      },
    },
  })
}

export default async function DashboardPage() {
  const session = await auth()
  
  if (!session?.user?.id) {
    redirect("/api/auth/signin")
  }
  
  const repositories = await getRepositories(session.user.id)
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Your Repositories</h1>
          <p className="text-muted-foreground">Manage and analyze your connected repositories</p>
        </div>
        <Link href="/dashboard/connect">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Connect Repository
          </Button>
        </Link>
      </div>
      
      {repositories.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <GitBranch className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No repositories connected</h2>
            <p className="text-muted-foreground mb-4">Connect a GitHub repository to start analyzing risk.</p>
            <Link href="/dashboard/connect">
              <Button>Connect Your First Repository</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {repositories.map((repo) => {
            const latestAnalysis = repo.analyses[0]
            
            return (
              <Card key={repo.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GitBranch className="h-5 w-5" />
                    {repo.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {repo.language || "Unknown language"}
                  </p>
                  
                  {latestAnalysis ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Status:</span>
                        <span className={latestAnalysis.status === "COMPLETED" ? "text-green-600" : "text-yellow-600"}>
                          {latestAnalysis.status}
                        </span>
                      </div>
                      {latestAnalysis.riskScore !== null && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Risk Score:</span>
                          <span className="font-semibold">{latestAnalysis.riskScore}</span>
                        </div>
                      )}
                      <div className="flex gap-2 mt-4">
                        <Link href={`/dashboard/${repo.id}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full">
                            View Dashboard
                          </Button>
                        </Link>
                        <Link href={`/dashboard/${repo.id}/dev`} className="flex-1">
                          <Button variant="secondary" size="sm" className="w-full">
                            <Play className="h-4 w-4 mr-1" />
                            Analyze
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <Link href={`/dashboard/${repo.id}/dev`}>
                      <Button className="w-full mt-2">
                        Run Analysis
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}