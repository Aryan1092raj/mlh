import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Shield, AlertTriangle, BarChart3, GitBranch } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">RiskEngine</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/api/auth/signin">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/api/auth/signin">
              <Button>Connect GitHub</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-5xl font-bold mb-6">
            Your codebase has <span className="text-destructive">landmines</span>.
            <br />We find them.
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Connect a GitHub repository and get a living risk report that translates
            technical debt into business impact. Know what's dangerous before it breaks.
          </p>
          <Link href="/api/auth/signin">
            <Button size="lg" className="text-lg px-8">
              Connect GitHub Repo
            </Button>
          </Link>
        </section>

        {/* Features */}
        <section className="container mx-auto px-4 py-16">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Identify Risk</h3>
              <p className="text-muted-foreground">
                We analyze complexity, test coverage, ownership, and staleness to find dangerous files.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Business Language</h3>
              <p className="text-muted-foreground">
                AI translates technical metrics into plain English. "If this breaks, you lose $50K."
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <GitBranch className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Live Updates</h3>
              <p className="text-muted-foreground">
                Webhooks trigger re-analysis on every push. Your dashboard is always current.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="container mx-auto px-4 py-16 bg-muted/30 rounded-lg">
          <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center flex-shrink-0">1</div>
              <div>
                <h4 className="font-semibold">Connect your repository</h4>
                <p className="text-muted-foreground">Sign in with GitHub and select repos to analyze.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center flex-shrink-0">2</div>
              <div>
                <h4 className="font-semibold">We analyze every file</h4>
                <p className="text-muted-foreground">Complexity, coverage, ownership, dependencies - all the metrics that matter.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center flex-shrink-0">3</div>
              <div>
                <h4 className="font-semibold">Get actionable risk reports</h4>
                <p className="text-muted-foreground">Two views: Dev for details, Stakeholder for business impact.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center flex-shrink-0">4</div>
              <div>
                <h4 className="font-semibold">Stay updated automatically</h4>
                <p className="text-muted-foreground">New commits trigger fresh analysis. Always know your current risk.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 mt-16">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>Codebase Risk Engine - Built for engineering teams who care about technical debt.</p>
        </div>
      </footer>
    </div>
  )
}