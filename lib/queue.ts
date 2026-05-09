import { Queue, Worker } from "bullmq"
import { redis } from "./redis"

export const ANALYSIS_QUEUE_NAME = "analysis"

export function createAnalysisQueue() {
  return new Queue(ANALYSIS_QUEUE_NAME, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  })
}

export interface AnalysisJobData {
  analysisId: string
  repositoryId: string
  action: "analyze"
}

export async function enqueueAnalysisJob(data: AnalysisJobData) {
  const queue = createAnalysisQueue()
  
  await queue.add("analyze", data, {
    jobId: data.analysisId,
  })
}

export async function getAnalysisJobStatus(analysisId: string) {
  const queue = createAnalysisQueue()
  
  const job = await queue.getJob(analysisId)
  
  if (!job) {
    return null
  }
  
  return {
    id: job.id,
    status: job.status,
    progress: job.progress,
    data: job.data,
    returnvalue: job.returnvalue,
    failedReason: job.failedReason,
  }
}