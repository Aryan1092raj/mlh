"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Shield, LogOut, Github } from "lucide-react"
import { signOut } from "next-auth/react"

interface NavbarProps {
  user?: {
    name?: string | null
    email?: string | null
    image?: string | null
  } | null
}

export function Navbar({ user }: NavbarProps) {
  return (
    <header className="border-b bg-background">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Shield className="h-8 w-8 text-primary" />
          <span className="text-xl font-bold">RiskEngine</span>
        </Link>
        
        {user && (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {user.image && (
                <img src={user.image} alt={user.name || ""} className="h-8 w-8 rounded-full" />
              )}
              <span className="text-sm font-medium">{user.name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}