import { type NextRequest, NextResponse } from "next/server"
import { mongoStore } from "@/lib/mongo-store"
import type { ApiResponse } from "@/lib/types"
import { getCurrentUser } from "@/lib/auth"
import { guardWriteRequest, getClientIp } from "@/lib/api-write-guard"

type Params = Promise<{ id: string }>

export async function POST(request: NextRequest, { params }: { params: Params }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const ip = getClientIp(request)
    const guard = await guardWriteRequest(request, {
      rateLimitKey: `history-undo:${ip}`,
      maxRequests: 60,
      windowMs: 60 * 1000,
      requireCsrf: true,
      parseJsonBody: false,
    })

    if (!guard.ok) {
      return guard.response
    }

    const { id } = await params
    const undone = await mongoStore.undoHistoryEntry(id, user.id)

    if (!undone) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "History entry cannot be undone" },
        { status: 400 },
      )
    }

    const response = NextResponse.json<ApiResponse>({
      success: true,
      data: { id },
    })

    Object.entries(guard.rateLimitHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })

    return response
  } catch {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Failed to undo history entry" },
      { status: 500 },
    )
  }
}
