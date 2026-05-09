import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Github, Shield } from "lucide-react"

export default async function LoginPage() {
  const session = await auth()
  
  if (session?.user) {
    redirect("/dashboard")
  }
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted">
      <div className="text-center space-y-8">
        <div className="flex items-center justify-center gap-3">
          <Shield className="h-16 w-16 text-primary" />
        </div>
        
        <div>
          <h1 className="text-4xl font-bold mb-4">Codebase Risk Engine</h1>
          <p className="text-xl text-muted-foreground max-w-md">
            Connect a GitHub repo. Get a living risk report that your CTO and your PM both understand.
          </p>
        </div>
        
        <div className="space-y-4">
          <form
            action="/api/auth/signin"
            method="POST"
          >
            <input type="hidden" name="provider" value="github" />
            <Button size="lg" className="text-lg px-8" type="submit">
              <Github className="h-5 w-5 mr-2" />
              Sign in with GitHub
            </Button>
          </form>
          
          <p className="text-sm text-muted-foreground">
            We only request read access to your repositories
          </p>
        </div>
        
        <div className="pt-8">
          <a href="/" className="text-sm text-muted-foreground hover:underline">
            ← Back to home
          </a>
        </div>
      </div>
    </div>
  )
}