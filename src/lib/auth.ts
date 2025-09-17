import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const authOptions: NextAuthOptions = {
  adapter: DrizzleAdapter(db) as any,
  providers: [
    // Demo credentials provider for testing
    CredentialsProvider({
      id: 'demo',
      name: 'Demo Login',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'demo@example.com' }
      },
      async authorize(credentials) {
        if (!credentials?.email) return null;
        
        // For demo purposes, create or find demo user
        if (credentials.email === 'demo@example.com') {
          let user = await db.select().from(users).where(eq(users.email, credentials.email)).limit(1);
          
          if (user.length === 0) {
            const [newUser] = await db.insert(users).values({
              email: credentials.email,
              name: 'Demo User',
              role: 'admin'
            }).returning();
            return {
              id: newUser.id,
              email: newUser.email,
              name: newUser.name,
              role: newUser.role,
            };
          }
          
          return {
            id: user[0].id,
            email: user[0].email,
            name: user[0].name,
            role: user[0].role,
          };
        }
        
        return null;
      }
    })
  ],
  pages: {
    signIn: '/auth/signin',
  },
  callbacks: {
    async redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith("/")) return `${baseUrl}${url}`
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url
      return baseUrl + '/buyers'
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        
        // Get user role
        const user = await db.select().from(users).where(eq(users.id, token.sub)).limit(1);
        if (user.length > 0) {
          session.user.role = user[0].role;
        }
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
      }
      return token;
    }
  },
  session: {
    strategy: 'jwt',
  },
};