import { NextRequest, NextResponse } from "next/server"
import { mongoStore } from "@/lib/mongo-store"
import { connectToDatabase } from "@/lib/mongodb"
import { getCurrentUser } from "@/lib/auth"
import { guardWriteRequest, getClientIp } from "@/lib/api-write-guard"
import {
  EmployeeModel,
  AttendanceModel,
  CreditModel,
  TaskModel,
  HistoryModel,
} from "@/lib/mongodb-models"

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const guard = await guardWriteRequest(request, {
      rateLimitKey: `db-setup:${ip}`,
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
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    await connectToDatabase()
    const settings = await mongoStore.getSettings(user.id)

    const [employees, attendance, credits, tasks, history] = await Promise.all([
      EmployeeModel.countDocuments({ ownerId: user.id }),
      AttendanceModel.countDocuments({ ownerId: user.id }),
      CreditModel.countDocuments({ ownerId: user.id }),
      TaskModel.countDocuments({ ownerId: user.id }),
      HistoryModel.countDocuments({ ownerId: user.id }),
    ])

    const response = NextResponse.json({
      success: true,
      data: {
        message: "MongoDB connection verified and workspace settings synced",
        status: "connected",
        database: "MongoDB Atlas",
        settings,
        stats: {
          employees,
          attendance,
          credits,
          tasks,
          history,
        },
      },
    })

    Object.entries(guard.rateLimitHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })

    return response
  } catch (error) {
    console.error("Database setup error:", error)
    return NextResponse.json(
      {
        success: false,
        error: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    )
  }
}
