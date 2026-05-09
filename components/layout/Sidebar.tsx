"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { BarChart3, Users, GitBranch, Settings } from "lucide-react"

interface SidebarProps {
  repoId: string
  repoName: string
}

export function Sidebar({ repoId, repoName }: SidebarProps) {
  const pathname = usePathname()
  
  const links = [
    {
      href: `/dashboard/${repoId}`,
      label: "Overview",
      icon: GitBranch,
    },
    {
      href: `/dashboard/${repoId}/dev`,
      label: "Dev View",
      icon: BarChart3,
    },
    {
      href: `/dashboard/${repoId}/stakeholder`,
      label: "Stakeholder View",
      icon: Users,
    },
  ]
  
  return (
    <aside className="w-64 border-r bg-muted/30 min-h-screen p-4">
      <div className="mb-6">
        <h2 className="font-semibold truncate">{repoName}</h2>
        <p className="text-sm text-muted-foreground">Repository</p>
      </div>
      
      <nav className="space-y-1">
        {links.map((link) => {
          const isActive = pathname === link.href
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              )}
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          )
        })}
      </nav>
      
      <div className="mt-6 pt-6 border-t">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <GitBranch className="h-4 w-4" />
          All Repositories
        </Link>
      </div>
    </aside>
  )
}