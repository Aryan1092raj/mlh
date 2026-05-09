"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Loader2, GitBranch, ExternalLink, Search } from "lucide-react"
import { GitHubRepo } from "@/types"

export default function ConnectRepoPage() {
  const router = useRouter()
  const [repos, setRepos] = useState<GitHubRepo[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  
  useEffect(() => {
    async function fetchRepos() {
      try {
        const res = await fetch("/api/repos")
        if (res.ok) {
          const data = await res.json()
          setRepos(data)
        }
      } catch (e) {
        console.error("Failed to fetch repos:", e)
      } finally {
        setLoading(false)
      }
    }
    
    fetchRepos()
  }, [])
  
  const handleConnect = async (repo: GitHubRepo) => {
    setConnecting(repo.id)
    
    try {
      const res = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: repo.fullName,
          repoId: repo.id,
        }),
      })
      
      if (res.ok) {
        router.push(`/dashboard`)
      } else {
        alert("Failed to connect repository")
      }
    } catch (e) {
      console.error("Failed to connect:", e)
      alert("Failed to connect repository")
    } finally {
      setConnecting(null)
    }
  }
  
  const filteredRepos = repos.filter(
    (repo) =>
      repo.name.toLowerCase().includes(search.toLowerCase()) ||
      repo.fullName.toLowerCase().includes(search.toLowerCase())
  )
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Connect Repository</h1>
        <p className="text-muted-foreground">Select a GitHub repository to analyze</p>
      </div>
      
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search repositories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredRepos.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <GitBranch className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No repositories found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredRepos.map((repo) => (
            <Card key={repo.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <GitBranch className="h-5 w-5" />
                  {repo.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {repo.description || "No description"}
                </p>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {repo.language && (
                      <Badge variant="secondary">{repo.language}</Badge>
                    )}
                    {repo.private && (
                      <Badge variant="outline">Private</Badge>
                    )}
                  </div>
                </div>
                
                <Button
                  onClick={() => handleConnect(repo)}
                  disabled={connecting === repo.id}
                  className="w-full"
                >
                  {connecting === repo.id ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Connect
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}