import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  
  try {
    const repository = await prisma.repository.findFirst({
      where: { id: params.id, userId: session.user.id },
    })
    
    if (!repository) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    
    // Get latest analysis with report
    const latestAnalysis = await prisma.analysis.findFirst({
      where: { repositoryId: params.id },
      orderBy: { startedAt: "desc" },
      include: {
        report: true,
        fileAnalyses: {
          where: {
            riskLevel: { in: ["CRITICAL", "HIGH", "MEDIUM", "LOW"] },
          },
          orderBy: { riskScore: "desc" },
          take: 50,
        },
      },
    })
    
    if (!latestAnalysis) {
      return NextResponse.json({ error: "No analysis found" }, { status: 404 })
    }
    
    return NextResponse.json({
      analysis: latestAnalysis,
      report: latestAnalysis.report,
      riskFiles: latestAnalysis.fileAnalyses,
    })
  } catch (error) {
    console.error("Failed to get report:", error)
    return NextResponse.json({ error: "Failed to get report" }, { status: 500 })
  }
}