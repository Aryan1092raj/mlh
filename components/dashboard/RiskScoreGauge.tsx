"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface RiskScoreGaugeProps {
  score: number
  size?: "sm" | "md" | "lg"
}

export function RiskScoreGauge({ score, size = "md" }: RiskScoreGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0)
  
  useEffect(() => {
    const timer = setTimeout(() => setAnimatedScore(score), 100)
    return () => clearTimeout(timer)
  }, [score])
  
  const sizes = {
    sm: { width: 100, strokeWidth: 8, fontSize: "text-lg" },
    md: { width: 160, strokeWidth: 12, fontSize: "text-3xl" },
    lg: { width: 220, strokeWidth: 16, fontSize: "text-5xl" },
  }
  
  const { width, strokeWidth, fontSize } = sizes[size]
  const radius = (width - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animatedScore / 100) * circumference
  
  const getColor = (score: number) => {
    if (score >= 75) return "#dc2626" // red-600
    if (score >= 50) return "#ea580c" // orange-600
    if (score >= 25) return "#ca8a04" // yellow-600
    return "#16a34a" // green-600
  }
  
  return (
    <div className="relative" style={{ width, height: width }}>
      <svg width={width} height={width} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={width / 2}
          cy={width / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        {/* Progress circle */}
        <circle
          cx={width / 2}
          cy={width / 2}
          r={radius}
          fill="none"
          stroke={getColor(score)}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("font-bold", fontSize)}>{score}</span>
      </div>
    </div>
  )
}