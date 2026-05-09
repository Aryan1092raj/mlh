import { NextRequest } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redis } from "@/lib/redis"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  
  if (!session?.user?.id) {
    return new NextResponse("Unauthorized", { status: 401 })
  }
  
  const repository = await prisma.repository.findFirst({
    where: { id: params.id, userId: session.user.id },
  })
  
  if (!repository) {
    return new NextResponse("Not found", { status: 404 })
  }
  
  // Get latest analysis
  const analysis = await prisma.analysis.findFirst({
    where: { repositoryId: params.id },
    orderBy: { startedAt: "desc" },
  })
  
  if (!analysis) {
    return new NextResponse("No analysis found", { status: 404 })
  }
  
  // Create SSE stream
  const encoder = new TextEncoder()
  
  const stream = new ReadableStream({
    start(controller) {
      const sendUpdate = (data: any) => {
        const message = `data: ${JSON.stringify(data)}\n\n`
        controller.enqueue(encoder.encode(message))
      }
      
      // Send current status immediately
      const progress = getProgressForStatus(analysis.status)
      sendUpdate({
        status: analysis.status,
        progress,
        message: getMessageForStatus(analysis.status),
      })
      
      // Subscribe to Redis channel for updates
      const channel = `analysis:${analysis.id}`
      
      redis.subscribe(channel)
      
      redis.on("message", (ch, message) => {
        if (ch === channel) {
          try {
            const data = JSON.parse(message)
            sendUpdate(data)
            
            if (data.status === "COMPLETED" || data.status === "FAILED") {
              controller.close()
              redis.unsubscribe(channel)
            }
          } catch (e) {
            console.error("Failed to parse message:", e)
          }
        }
      })
      
      // Also poll database every 5 seconds as fallback
      const pollInterval = setInterval(async () => {
        const currentAnalysis = await prisma.analysis.findUnique({
          where: { id: analysis.id },
        })
        
        if (currentAnalysis && currentAnalysis.status !== analysis.status) {
          const progress = getProgressForStatus(currentAnalysis.status)
          sendUpdate({
            status: currentAnalysis.status,
            progress,
            message: getMessageForStatus(currentAnalysis.status),
          })
          
          if (currentAnalysis.status === "COMPLETED" || currentAnalysis.status === "FAILED") {
            clearInterval(pollInterval)
            controller.close()
          }
        }
      }, 5000)
      
      // Cleanup on close
      request.signal.addEventListener("abort", () => {
        clearInterval(pollInterval)
        redis.unsubscribe(channel)
      })
    },
  })
  
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  })
}

function getProgressForStatus(status: string): number {
  switch (status) {
    case "PENDING": return 5
    case "CLONING": return 20
    case "ANALYZING": return 50
    case "AI_PROCESSING": return 75
    case "COMPLETED": return 100
    case "FAILED": return 100
    default: return 0
  }
}

function getMessageForStatus(status: string): string {
  switch (status) {
    case "PENDING": return "Waiting to start..."
    case "CLONING": return "Cloning repository..."
    case "ANALYZING": return "Analyzing files..."
    case "AI_PROCESSING": return "Generating risk insights..."
    case "COMPLETED": return "Analysis complete!"
    case "FAILED": return "Analysis failed"
    default: return "Unknown status"
  }
}