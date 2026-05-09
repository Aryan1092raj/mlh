"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, Clock, Users, DollarSign, Wrench } from "lucide-react"

interface RiskCardProps {
  filePath: string
  riskScore: number
  riskLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
  businessRiskSummary: string | null
  estimatedFixDays: number | null
  estimatedRevenueLoss: string | null
  recommendations: Array<{ priority: number; action: string; effort: string }> | null
}

export function RiskCard({
  filePath,
  riskScore,
  riskLevel,
  businessRiskSummary,
  estimatedFixDays,
  estimatedRevenueLoss,
  recommendations,
}: RiskCardProps) {
  const getLevelColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "critical"
      case "HIGH": return "high"
      case "MEDIUM": return "medium"
      case "LOW": return "low"
      default: return "secondary"
    }
  }
  
  return (
    <Card className="border-l-4 border-l-red-500">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg font-mono">{filePath}</CardTitle>
          </div>
          <Badge variant={getLevelColor(riskLevel)}>{riskLevel}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {businessRiskSummary && (
          <p className="text-sm text-foreground">{businessRiskSummary}</p>
        )}
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          {estimatedFixDays !== null && (
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>Fix time: {estimatedFixDays} days</span>
            </div>
          )}
          {estimatedRevenueLoss && (
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <span>Revenue risk: {estimatedRevenueLoss}</span>
            </div>
          )}
        </div>
        
        {recommendations && recommendations.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              Recommendations
            </h4>
            <ul className="space-y-2">
              {recommendations.map((rec, idx) => (
                <li key={idx} className="text-sm flex items-start gap-2">
                  <span className="font-semibold text-primary">{rec.priority}.</span>
                  <span>{rec.action}</span>
                  <Badge variant="outline" className="text-xs">{rec.effort}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}