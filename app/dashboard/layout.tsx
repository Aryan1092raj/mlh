import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { Navbar } from "@/components/layout/Navbar"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  
  if (!session?.user) {
    redirect("/api/auth/signin")
  }
  
  return (
    <div className="min-h-screen">
      <Navbar user={session.user} />
      {children}
    </div>
  )
}