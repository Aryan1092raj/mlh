"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface ExecutiveSummaryProps {
  summary: string | null
  criticalCount: number
  highCount: number
  mediumCount: number
  lowCount: number
  totalRiskScore: number
  estimatedTotalDebt: string | null
}

export function ExecutiveSummary({
  summary,
  criticalCount,
  highCount,
  mediumCount,
  lowCount,
  totalRiskScore,
  estimatedTotalDebt,
}: ExecutiveSummaryProps) {
  const [displayedSummary, setDisplayedSummary] = useState("")
  
  useEffect(() => {
    if (summary) {
      let index = 0
      const interval = setInterval(() => {
        setDisplayedSummary(summary.slice(0, index))
        index += 3
        if (index > summary.length) clearInterval(interval)
      }, 10)
      return () => clearInterval(interval)
    }
  }, [summary])
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Executive Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {displayedSummary && (
          <p className="text-lg leading-relaxed">{displayedSummary}</p>
        )}
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-red-50 rounded-lg dark:bg-red-950">
            <div className="text-3xl font-bold text-red-600">{criticalCount}</div>
            <div className="text-sm text-muted-foreground">Critical</div>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg dark:bg-orange-950">
            <div className="text-3xl font-bold text-orange-600">{highCount}</div>
            <div className="text-sm text-muted-foreground">High</div>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg dark:bg-yellow-950">
            <div className="text-3xl font-bold text-yellow-600">{mediumCount}</div>
            <div className="text-sm text-muted-foreground">Medium</div>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg dark:bg-green-950">
            <div className="text-3xl font-bold text-green-600">{lowCount}</div>
            <div className="text-sm text-muted-foreground">Low</div>
          </div>
        </div>
        
        <div className="flex items-center justify-between border-t pt-4">
          <div>
            <div className="text-sm text-muted-foreground">Overall Risk Score</div>
            <div className="text-2xl font-bold">{totalRiskScore}/100</div>
          </div>
          {estimatedTotalDebt && (
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Estimated Fix Cost</div>
              <div className="text-2xl font-bold text-destructive">{estimatedTotalDebt}</div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}