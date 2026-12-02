import { NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { getCurrentUser } from "@/lib/auth"
import { guardWriteRequest, getClientIp } from "@/lib/api-write-guard"
import mongoose from "mongoose"

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const guard = await guardWriteRequest(request, {
      rateLimitKey: `db-backup:${ip}`,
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
    const isConnected = mongoose.connection.readyState === 1
    const timestamp = new Date().toISOString()

    const response = NextResponse.json({
      success: true,
      data: {
        timestamp,
        message: isConnected
          ? "MongoDB connection is active. Cloud snapshots are managed by Atlas; you can download a JSON or CSV export anytime."
          : "MongoDB connection is not active.",
        status: isConnected ? "backup_enabled" : "disconnected",
      },
    })

    Object.entries(guard.rateLimitHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })

    return response
  } catch (error) {
    console.error("Backup check error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
