import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { removeWebhook } from "@/lib/github"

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
        },
      },
    })
    
    if (!repository) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    
    return NextResponse.json(repository)
  } catch (error) {
    console.error("Failed to get repo:", error)
    return NextResponse.json({ error: "Failed to get repository" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  
  if (!session?.user?.accessToken || !session.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  
  try {
    const repository = await prisma.repository.findFirst({
      where: { id: params.id, userId: session.user.id },
    })
    
    if (!repository) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    
    // Remove webhook
    if (repository.webhookId) {
      const [owner, name] = repository.fullName.split("/")
      try {
        await removeWebhook(
          session.user.accessToken,
          owner,
          name,
          repository.webhookId
        )
      } catch (e) {
        console.error("Failed to remove webhook:", e)
      }
    }
    
    // Delete from database (cascades to analyses)
    await prisma.repository.delete({
      where: { id: params.id },
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete repo:", error)
    return NextResponse.json({ error: "Failed to delete repository" }, { status: 500 })
  }
}