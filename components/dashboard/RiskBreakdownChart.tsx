"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts"

interface RiskBreakdownChartProps {
  criticalCount: number
  highCount: number
  mediumCount: number
  lowCount: number
}

export function RiskBreakdownChart({ criticalCount, highCount, mediumCount, lowCount }: RiskBreakdownChartProps) {
  const data = [
    { name: "Critical", count: criticalCount, color: "#dc2626" },
    { name: "High", count: highCount, color: "#ea580c" },
    { name: "Medium", count: mediumCount, color: "#ca8a04" },
    { name: "Low", count: lowCount, color: "#16a34a" },
  ]
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Risk Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical">
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={80} />
              <Tooltip />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}