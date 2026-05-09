import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getUserRepositories, installWebhook } from "@/lib/github"
import { redis } from "@/lib/redis"

export async function GET() {
  const session = await auth()
  
  if (!session?.user?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  
  try {
    const repos = await getUserRepositories(session.user.accessToken)
    return NextResponse.json(repos)
  } catch (error) {
    console.error("Failed to fetch repos:", error)
    return NextResponse.json({ error: "Failed to fetch repositories" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await auth()
  
  if (!session?.user?.accessToken || !session.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  
  try {
    const body = await request.json()
    const { fullName, repoId } = body
    
    const [owner, name] = fullName.split("/")
    
    // Install webhook
    const webhookUrl = `${process.env.NEXTAUTH_URL}/api/webhooks/github`
    const webhook = await installWebhook(
      session.user.accessToken,
      owner,
      name,
      webhookUrl,
      process.env.GITHUB_WEBHOOK_SECRET || ""
    )
    
    // Save to database
    const repository = await prisma.repository.create({
      data: {
        userId: session.user.id,
        githubId: repoId,
        fullName,
        name,
        webhookId: webhook.id,
      },
    })
    
    // Enqueue analysis job
    await redis.lpush("analysis:queue", JSON.stringify({
      repositoryId: repository.id,
      action: "analyze",
    }))
    
    return NextResponse.json(repository)
  } catch (error) {
    console.error("Failed to connect repo:", error)
    return NextResponse.json({ error: "Failed to connect repository" }, { status: 500 })
  }
}