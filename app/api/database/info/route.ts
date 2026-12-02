import { NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/mongodb"
import { getCurrentUser } from "@/lib/auth"
import {
  EmployeeModel,
  AttendanceModel,
  CreditModel,
  TaskModel,
  HistoryModel,
} from "@/lib/mongodb-models"
import mongoose from "mongoose"

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const readyStates: Record<number, string> = {
      0: "disconnected",
      1: "connected",
      2: "connecting",
      3: "disconnecting",
    }

    try {
      await connectToDatabase()
    } catch {
      return NextResponse.json({
        success: true,
        data: {
          database: "MongoDB",
          readyState: "disconnected",
          status: "disconnected",
          stats: {
            employees: 0,
            attendance: 0,
            credits: 0,
            tasks: 0,
            history: 0,
          },
        },
      })
    }

    const [employees, attendance, credits, tasks, history] = await Promise.all([
      EmployeeModel.countDocuments({ ownerId: user.id }),
      AttendanceModel.countDocuments({ ownerId: user.id }),
      CreditModel.countDocuments({ ownerId: user.id }),
      TaskModel.countDocuments({ ownerId: user.id }),
      HistoryModel.countDocuments({ ownerId: user.id }),
    ])

    const db = mongoose.connection.db
    const isAdmin = user.role === "admin"
    const collections = isAdmin && db ? (await db.listCollections().toArray()).map((c) => c.name) : undefined

    return NextResponse.json({
      success: true,
      data: {
        database: "MongoDB Atlas",
        dbName: isAdmin ? mongoose.connection.name || "unknown" : "karigar-workspace",
        readyState: readyStates[mongoose.connection.readyState] || "unknown",
        status: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
        collections,
        stats: {
          employees,
          attendance,
          credits,
          tasks,
          history,
        },
      },
    })
  } catch (error) {
    console.error("Database info error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to get database info",
      },
      { status: 500 },
    )
  }
}
