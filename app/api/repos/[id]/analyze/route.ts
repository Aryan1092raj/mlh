import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redis } from "@/lib/redis"

export async function POST(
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
      return NextResponse.json({ error: "Repository not found" }, { status: 404 })
    }
    
    // Create new analysis record
    const analysis = await prisma.analysis.create({
      data: {
        repositoryId: repository.id,
        commitSha: "pending",
        status: "PENDING",
      },
    })
    
    // Enqueue analysis job
    await redis.lpush("analysis:queue", JSON.stringify({
      analysisId: analysis.id,
      repositoryId: repository.id,
      action: "analyze",
    }))
    
    return NextResponse.json({ analysisId: analysis.id })
  } catch (error) {
    console.error("Failed to start analysis:", error)
    return NextResponse.json({ error: "Failed to start analysis" }, { status: 500 })
  }
}