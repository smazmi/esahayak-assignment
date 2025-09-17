import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    // If user is authenticated, continue
    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl
        
        // Allow access to auth pages when not authenticated
        if (pathname.startsWith('/auth/')) {
          return true
        }
        
        // Allow access to public pages
        if (pathname === '/') {
          return true
        }
        
        // For protected routes, require authentication
        if (pathname.startsWith('/buyers') || pathname.startsWith('/api/buyers')) {
          return !!token
        }
        
        // Allow all other requests
        return true
      },
    },
  }
)

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}