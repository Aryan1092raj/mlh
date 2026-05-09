import { redirect } from "next/navigation"
import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { BarChart3, Users, ArrowLeft } from "lucide-react"

async function getRepository(repoId: string, userId: string) {
  return await prisma.repository.findFirst({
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
}

export default async function RepoLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: { repoId: string }
}) {
  const session = await auth()
  
  if (!session?.user?.id) {
    redirect("/api/auth/signin")
  }
  
  const repository = await getRepository(params.repoId, session.user.id)
  
  if (!repository) {
    redirect("/dashboard")
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <Link href="/dashboard">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Repositories
        </Button>
      </Link>
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{repository.name}</h1>
        <p className="text-muted-foreground">{repository.fullName}</p>
      </div>
      
      <Tabs defaultValue="dev">
        <TabsList className="mb-6">
          <TabsTrigger value="dev" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Dev View
          </TabsTrigger>
          <TabsTrigger value="stakeholder" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Stakeholder View
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="dev">{children}</TabsContent>
        <TabsContent value="stakeholder">{children}</TabsContent>
      </Tabs>
    </div>
  )
}