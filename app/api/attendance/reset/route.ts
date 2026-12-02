import { type NextRequest, NextResponse } from "next/server"
import { mongoStore } from "@/lib/mongo-store"
import type { ApiResponse } from "@/lib/types"
import { getCurrentUser } from "@/lib/auth"
import { guardWriteRequest, getClientIp } from "@/lib/api-write-guard"

export async function DELETE(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const guard = await guardWriteRequest(request, {
      rateLimitKey: `attendance-reset:${ip}`,
      maxRequests: 20,
      windowMs: 60 * 1000,
      requireCsrf: true,
      parseJsonBody: false,
    })

    if (!guard.ok) {
      return guard.response
    }

    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const url = new URL(request.url)
    const dateParam = url.searchParams.get("date")
    const validDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : undefined

    const deletedCount = await mongoStore.clearAttendanceByDate(user.id, validDate)

    const response = NextResponse.json<ApiResponse>({
      success: true,
      data: {
        deletedCount,
        date: validDate || new Date().toISOString().split("T")[0],
        message: `Reset attendance for ${deletedCount} records`,
      },
    })

    Object.entries(guard.rateLimitHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })

    return response
  } catch {
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: "Failed to reset attendance",
      },
      { status: 500 },
    )
  }
}
