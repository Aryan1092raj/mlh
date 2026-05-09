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
    
    if (!repository) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    
    return NextResponse.json(repository)
  } catch (error) {
    console.error("Failed to get dashboard:", error)
    return NextResponse.json({ error: "Failed to get dashboard" }, { status: 500 })
  }
}