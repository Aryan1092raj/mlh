"use client"

import { useEffect, useState } from "react"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, CheckCircle2, AlertCircle, Clock } from "lucide-react"

export type AnalysisStatus = 
  | "PENDING"
  | "CLONING"
  | "ANALYZING"
  | "AI_PROCESSING"
  | "COMPLETED"
  | "FAILED"

interface AnalysisProgressProps {
  analysisId: string
  initialStatus?: AnalysisStatus
  onComplete?: () => void
  onError?: (error: string) => void
}

interface ProgressUpdate {
  status: AnalysisStatus
  progress: number
  message: string
}

export function AnalysisProgress({ analysisId, initialStatus = "PENDING", onComplete, onError }: AnalysisProgressProps) {
  const [status, setStatus] = useState<AnalysisStatus>(initialStatus)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState("Waiting to start...")
  
  useEffect(() => {
    const eventSource = new EventSource(`/api/repos/${analysisId}/status`)
    
    eventSource.onmessage = (event) => {
      try {
        const data: ProgressUpdate = JSON.parse(event.data)
        setStatus(data.status)
        setProgress(data.progress)
        setMessage(data.message)
        
        if (data.status === "COMPLETED") {
          eventSource.close()
          onComplete?.()
        } else if (data.status === "FAILED") {
          eventSource.close()
          onError?.(data.message)
        }
      } catch (e) {
        console.error("Failed to parse SSE message:", e)
      }
    }
    
    eventSource.onerror = () => {
      eventSource.close()
    }
    
    return () => {
      eventSource.close()
    }
  }, [analysisId, onComplete, onError])
  
  const getStatusIcon = () => {
    switch (status) {
      case "COMPLETED":
        return <CheckCircle2 className="h-6 w-6 text-green-500" />
      case "FAILED":
        return <AlertCircle className="h-6 w-6 text-red-500" />
      case "CLONING":
      case "ANALYZING":
      case "AI_PROCESSING":
        return <Loader2 className="h-6 w-6 animate-spin text-primary" />
      default:
        return <Clock className="h-6 w-6 text-muted-foreground" />
    }
  }
  
  const getStatusText = () => {
    switch (status) {
      case "PENDING": return "Pending"
      case "CLONING": return "Cloning repository..."
      case "ANALYZING": return "Analyzing files..."
      case "AI_PROCESSING": return "Generating risk insights..."
      case "COMPLETED": return "Analysis complete!"
      case "FAILED": return "Analysis failed"
      default: return "Unknown"
    }
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getStatusIcon()}
          {getStatusText()}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={progress} className="h-2" />
        <p className="text-sm text-muted-foreground">{message}</p>
        <div className="text-sm text-muted-foreground">
          Progress: {progress}%
        </div>
      </CardContent>
    </Card>
  )
}