"use client"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AlertTriangle, Package } from "lucide-react"

export interface Dependency {
  id: string
  name: string
  ecosystem: string
  currentVersion: string
  latestVersion: string
  daysBehind: number
  cveCount: number
  highSeverityCve: number
  riskLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
}

interface DependencyTableProps {
  dependencies: Dependency[]
}

export function DependencyTable({ dependencies }: DependencyTableProps) {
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
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Package</TableHead>
            <TableHead>Ecosystem</TableHead>
            <TableHead>Current</TableHead>
            <TableHead>Latest</TableHead>
            <TableHead>Days Behind</TableHead>
            <TableHead>CVEs</TableHead>
            <TableHead>Level</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dependencies.map((dep) => (
            <TableRow key={dep.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span className="font-mono text-sm">{dep.name}</span>
                </div>
              </TableCell>
              <TableCell>{dep.ecosystem}</TableCell>
              <TableCell>{dep.currentVersion}</TableCell>
              <TableCell>{dep.latestVersion}</TableCell>
              <TableCell>{dep.daysBehind}</TableCell>
              <TableCell>
                {dep.cveCount > 0 ? (
                  <div className="flex items-center gap-1 text-destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <span>{dep.cveCount}</span>
                    {dep.highSeverityCve > 0 && (
                      <Badge variant="destructive" className="ml-1">{dep.highSeverityCve} high</Badge>
                    )}
                  </div>
                ) : (
                  <span className="text-muted-foreground">0</span>
                )}
              </TableCell>
              <TableCell>
                <Badge variant={getLevelColor(dep.riskLevel)}>{dep.riskLevel}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}