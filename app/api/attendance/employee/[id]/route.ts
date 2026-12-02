import { type NextRequest, NextResponse } from "next/server"
import { mongoStore } from "@/lib/mongo-store"
import type { ApiResponse } from "@/lib/types"
import { getCurrentUser } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function GET(_request: NextRequest, { params }: { params: Params }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const attendance = await mongoStore.getAttendanceByEmployee(id, user.id)

    return NextResponse.json<ApiResponse>({
      success: true,
      data: attendance,
    })
  } catch {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Failed to fetch employee attendance" },
      { status: 500 },
    )
  }
}
