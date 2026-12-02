import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { UserModel, EmployeeModel, AttendanceModel, CreditModel, TaskModel, SettingsModel } from '@/lib/mongodb-models'
import { connectToDatabase } from '@/lib/mongodb'

type Params = Promise<{ id: string }>

export async function GET(_request: NextRequest, { params }: { params: Params }) {
  try {
    const adminUser = await getCurrentUser()
    if (!adminUser || adminUser.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    await connectToDatabase()
    const { id } = await params

    const user = await UserModel.findById(id, { password: 0 }).lean()
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    const [
      employeeNames,
      employees,
      attendance,
      credits,
      tasks,
      settings,
      totalEmployees,
      totalAttendance,
      totalCredits,
      totalTasks,
    ] = await Promise.all([
      EmployeeModel.find({ ownerId: id }).select('name').lean(),
      EmployeeModel.find({ ownerId: id }).sort({ createdAt: -1 }).limit(20).lean(),
      AttendanceModel.find({ ownerId: id }).sort({ date: -1, createdAt: -1 }).limit(20).lean(),
      CreditModel.find({ ownerId: id }).sort({ createdAt: -1 }).limit(20).lean(),
      TaskModel.find({ ownerId: id }).sort({ createdAt: -1 }).limit(20).lean(),
      SettingsModel.findOne({ ownerId: id }).lean(),
      EmployeeModel.countDocuments({ ownerId: id }),
      AttendanceModel.countDocuments({ ownerId: id }),
      CreditModel.countDocuments({ ownerId: id }),
      TaskModel.countDocuments({ ownerId: id }),
    ])

    const nameMap = new Map(
      (employeeNames as Array<{ _id: { toString(): string }; name: string }>).map((emp) => [
        emp._id.toString(),
        emp.name,
      ])
    )

    const withEmployeeName = <T extends { employeeId?: string }>(items: T[]) =>
      items.map((item) => ({
        ...item,
        employeeName: item.employeeId ? nameMap.get(item.employeeId.toString()) || 'Unknown Employee' : 'Unknown Employee',
      }))

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user._id.toString(),
          username: user.username,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
        settings,
        totals: {
          employees: totalEmployees,
          attendance: totalAttendance,
          credits: totalCredits,
          tasks: totalTasks,
        },
        employees,
        attendance: withEmployeeName(attendance),
        credits: withEmployeeName(credits),
        tasks: withEmployeeName(tasks),
      },
    })
  } catch (error) {
    console.error('Admin user details error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch user details' }, { status: 500 })
  }
}
