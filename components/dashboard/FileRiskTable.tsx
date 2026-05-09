"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileText, ChevronUp, ChevronDown } from "lucide-react"

export interface FileRisk {
  id: string
  filePath: string
  language: string | null
  riskScore: number
  riskLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
  linesOfCode: number
  hasTests: boolean
  daysSinceModified: number
  uniqueAuthors: number
  businessRiskSummary: string | null
}

interface FileRiskTableProps {
  files: FileRisk[]
  onFileClick?: (file: FileRisk) => void
}

type SortKey = "filePath" | "riskScore" | "linesOfCode" | "daysSinceModified" | "uniqueAuthors"

export function FileRiskTable({ files, onFileClick }: FileRiskTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("riskScore")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  
  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortKey(key)
      setSortDirection("desc")
    }
  }
  
  const sortedFiles = [...files].sort((a, b) => {
    const aVal = a[sortKey]
    const bVal = b[sortKey]
    const modifier = sortDirection === "asc" ? 1 : -1
    
    if (typeof aVal === "string" && typeof bVal === "string") {
      return aVal.localeCompare(bVal) * modifier
    }
    return ((aVal as number) - (bVal as number)) * modifier
  })
  
  const getLevelColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "critical"
      case "HIGH": return "high"
      case "MEDIUM": return "medium"
      case "LOW": return "low"
      default: return "secondary"
    }
  }
  
  const getLanguageIcon = (language: string | null) => {
    return <FileText className="h-4 w-4 text-muted-foreground" />
  }
  
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[300px]">
              <button
                className="flex items-center gap-1 hover:text-foreground"
                onClick={() => handleSort("filePath")}
              >
                File
                {sortKey === "filePath" && (
                  sortDirection === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </TableHead>
            <TableHead>
              <button
                className="flex items-center gap-1 hover:text-foreground"
                onClick={() => handleSort("riskScore")}
              >
                Risk Score
                {sortKey === "riskScore" && (
                  sortDirection === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </TableHead>
            <TableHead>Level</TableHead>
            <TableHead>
              <button
                className="flex items-center gap-1 hover:text-foreground"
                onClick={() => handleSort("linesOfCode")}
              >
                Lines
                {sortKey === "linesOfCode" && (
                  sortDirection === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </TableHead>
            <TableHead>Tests</TableHead>
            <TableHead>
              <button
                className="flex items-center gap-1 hover:text-foreground"
                onClick={() => handleSort("daysSinceModified")}
              >
                Stale (days)
                {sortKey === "daysSinceModified" && (
                  sortDirection === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </TableHead>
            <TableHead>
              <button
                className="flex items-center gap-1 hover:text-foreground"
                onClick={() => handleSort("uniqueAuthors")}
              >
                Authors
                {sortKey === "uniqueAuthors" && (
                  sortDirection === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedFiles.map((file) => (
            <TableRow
              key={file.id}
              className="cursor-pointer hover:bg-muted/50"
              onClick={() => onFileClick?.(file)}
            >
              <TableCell>
                <div className="flex items-center gap-2">
                  {getLanguageIcon(file.language)}
                  <span className="font-mono text-sm">{file.filePath}</span>
                </div>
              </TableCell>
              <TableCell>
                <span className="font-semibold">{file.riskScore}</span>
              </TableCell>
              <TableCell>
                <Badge variant={getLevelColor(file.riskLevel)}>{file.riskLevel}</Badge>
              </TableCell>
              <TableCell>{file.linesOfCode}</TableCell>
              <TableCell>{file.hasTests ? "✓" : "✗"}</TableCell>
              <TableCell>{file.daysSinceModified}</TableCell>
              <TableCell>{file.uniqueAuthors}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}