import NextAuth from "next-auth"
import GitHub from "next-auth/providers/github"
import { prisma } from "./prisma"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token
        token.githubId = profile?.id?.toString()
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.accessToken = token.accessToken as string
        
        // Get or create user in database
        const githubId = token.githubId as string
        if (githubId) {
          let user = await prisma.user.findUnique({
            where: { githubId },
          })
          
          if (!user) {
            user = await prisma.user.create({
              data: {
                githubId,
                login: session.user.name || "unknown",
                email: session.user.email,
                avatarUrl: session.user.image,
                accessToken: token.accessToken as string,
              },
            })
          } else {
            // Update access token
            await prisma.user.update({
              where: { githubId },
              data: { accessToken: token.accessToken as string },
            })
          }
          
          session.user.id = user.id
        }
      }
      return session
    },
  },
  pages: {
    signIn: "/login",
  },
})