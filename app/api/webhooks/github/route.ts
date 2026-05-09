import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { redis } from "@/lib/redis"
import crypto from "crypto"

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get("x-hub-signature-256")
    const body = await request.text()
    
    // Verify webhook signature
    if (process.env.GITHUB_WEBHOOK_SECRET) {
      const expectedSignature =
        "sha256=" +
        crypto
          .createHmac("sha256", process.env.GITHUB_WEBHOOK_SECRET)
          .update(body)
          .digest("hex")
      
      if (signature !== expectedSignature) {
        console.error("Invalid webhook signature")
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
      }
    }
    
    const payload = JSON.parse(body)
    
    // Only handle push events
    if (payload.ref_type !== "branch" || payload.deleted) {
      // Handle push to default branch
    }
    
    const repoFullName = payload.repository?.full_name
    
    if (!repoFullName) {
      return NextResponse.json({ error: "No repository in payload" }, { status: 400 })
    }
    
    // Find repository in database
    const repository = await prisma.repository.findFirst({
      where: { fullName: repoFullName },
    })
    
    if (!repository) {
      // Repository not tracked, ignore
      return NextResponse.json({ message: "Repository not tracked" })
    }
    
    // Create new analysis
    const analysis = await prisma.analysis.create({
      data: {
        repositoryId: repository.id,
        commitSha: payload.after || payload.head_commit?.id || "unknown",
        commitMessage: payload.head_commit?.message || null,
        status: "PENDING",
      },
    })
    
    // Update repository last analyzed time
    await prisma.repository.update({
      where: { id: repository.id },
      data: { lastAnalyzedAt: new Date() },
    })
    
    // Enqueue analysis job
    await redis.lpush("analysis:queue", JSON.stringify({
      analysisId: analysis.id,
      repositoryId: repository.id,
      action: "analyze",
    }))
    
    return NextResponse.json({ message: "Analysis triggered", analysisId: analysis.id })
  } catch (error) {
    console.error("Webhook error:", error)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}