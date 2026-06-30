/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { verifyAccessToken } from '@/lib/jwt'

// Define protected route matching categories
const CUSTOMER_ROUTES = ['/checkout', '/my-bookings']

/**
 * Middleware: Guards routes by validating JWT tokens and parsing user roles.
 * Performs automatic silent refresh rotation if access_token has expired.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check if target is public route
  const isDashboardRoute = pathname.startsWith('/dashboard')
  const isCustomerRoute = CUSTOMER_ROUTES.some((route) => pathname.startsWith(route))

  if (!isDashboardRoute && !isCustomerRoute) {
    return NextResponse.next()
  }

  // 1. Read tokens from cookies
  const accessToken = request.cookies.get('access_token')?.value
  const refreshToken = request.cookies.get('refresh_token')?.value

  let userPayload = null

  if (accessToken) {
    // 2. Validate Access Token
    userPayload = await verifyAccessToken(accessToken)
  }

  // 3. If access token is missing or expired, attempt silent rotation via Refresh API
  if (!userPayload && refreshToken) {
    try {
      const refreshUrl = new URL('/api/auth/refresh', request.url)
      const refreshResponse = await fetch(refreshUrl, {
        method: 'POST',
        headers: {
          cookie: request.headers.get('cookie') || '',
        },
      })

      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json()
        if (refreshData.success && refreshData.accessToken) {
          // Re-verify the newly rotated access token
          userPayload = await verifyAccessToken(refreshData.accessToken)

          if (userPayload) {
            // Re-create the next response and forward cookies from rotation API to client
            const nextResponse = NextResponse.next()
            const setCookie = refreshResponse.headers.get('set-cookie')
            if (setCookie) {
              nextResponse.headers.set('set-cookie', setCookie)
            }
            
            // Proceed to verify role checks using the updated token payload
            return checkRoleAuthorization(request, userPayload, nextResponse)
          }
        }
      }
    } catch (err) {
      console.error('Middleware silent refresh failed:', err)
    }
  }

  // 4. If tokens are invalid/expired and refresh failed, redirect to login
  if (!userPayload) {
    const loginUrl = new URL('/auth/signin', request.url)
    // Add redirect param
    loginUrl.searchParams.set('callbackUrl', pathname)
    const response = NextResponse.redirect(loginUrl)
    // Clear cookies
    response.cookies.delete('access_token')
    response.cookies.delete('refresh_token')
    return response
  }

  // 5. Check role authorization
  return checkRoleAuthorization(request, userPayload, NextResponse.next())
}

/**
 * Validates route permissions against user roles.
 */
function checkRoleAuthorization(request: NextRequest, user: any, response: NextResponse) {
  const { pathname } = request.nextUrl

  // A. Guard user manager page (/dashboard/users)
  if (pathname.startsWith('/dashboard/users')) {
    if (!user.roles.includes('SUPER_ADMIN')) {
      return NextResponse.redirect(new URL('/', request.url)) // Redirect to homepage on Forbidden
    }
  }

  // B. Guard main back-office dashboard (/dashboard/*)
  if (pathname.startsWith('/dashboard')) {
    const hasDashboardRole =
      user.roles.includes('SUPER_ADMIN') ||
      user.roles.includes('ADMIN_OPERASIONAL') ||
      user.roles.includes('TOUR_LEADER')
    if (!hasDashboardRole) {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }

  return response
}

// Next.js middleware matcher rules
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/checkout/:path*',
    '/my-bookings/:path*',
  ],
}
