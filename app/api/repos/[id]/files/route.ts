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
  
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") || "1")
  const limit = parseInt(searchParams.get("limit") || "20")
  const sortBy = searchParams.get("sortBy") || "riskScore"
  const sortOrder = searchParams.get("sortOrder") || "desc"
  
  try {
    const repository = await prisma.repository.findFirst({
      where: { id: params.id, userId: session.user.id },
    })
    
    if (!repository) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    
    // Get latest analysis
    const latestAnalysis = await prisma.analysis.findFirst({
      where: { repositoryId: params.id },
      orderBy: { startedAt: "desc" },
    })
    
    if (!latestAnalysis) {
      return NextResponse.json({ files: [], total: 0 })
    }
    
    // Get total count
    const total = await prisma.fileAnalysis.count({
      where: { analysisId: latestAnalysis.id },
    })
    
    // Get paginated files
    const files = await prisma.fileAnalysis.findMany({
      where: { analysisId: latestAnalysis.id },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    })
    
    return NextResponse.json({
      files,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error("Failed to get files:", error)
    return NextResponse.json({ error: "Failed to get files" }, { status: 500 })
  }
}