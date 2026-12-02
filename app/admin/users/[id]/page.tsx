"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BrandMark } from "@/components/brand-mark"

interface DetailedUser {
  id: string
  username: string
  email?: string
  role: "admin" | "user"
  createdAt: string
}

interface UserDetailsPayload {
  user: DetailedUser
  settings: {
    organizationName?: string
    companyEmail?: string
  } | null
  totals?: {
    employees: number
    attendance: number
    credits: number
    tasks: number
  }
  employees: Array<{ _id: string; name: string; role: string; status?: string }>
  attendance: Array<{ _id: string; employeeId: string; employeeName?: string; date: string; status: string }>
  credits: Array<{ _id: string; employeeId: string; employeeName?: string; amount: number; isPaid: boolean }>
  tasks: Array<{ _id: string; employeeId?: string; employeeName?: string; title: string; priority: string; isCompleted: boolean }>
}

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>()
  const [data, setData] = useState<UserDetailsPayload | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchDetails = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/admin/users/${params.id}`, { cache: "no-store" })
        const result = await response.json()

        if (!response.ok || !result?.success) {
          setError(result?.error || "Failed to load user details.")
          return
        }

        setData(result.data)
      } catch {
        setError("Unable to load user details right now.")
      } finally {
        setIsLoading(false)
      }
    }

    if (params.id) {
      fetchDetails()
    }
  }, [params.id])

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-100 via-white to-slate-200 px-4 py-8 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <BrandMark size="xs" />
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Admin Console</p>
            </div>
            <h1 className="text-3xl font-semibold">User Details</h1>
          </div>
          <Button variant="outline" asChild>
            <Link href="/admin/users">Back to Users</Link>
          </Button>
        </div>

        {isLoading ? <p className="text-sm text-muted-foreground">Loading details...</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        {!isLoading && !error && data ? (
          <>
            <Card className="border-border/60 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {data.user.username}
                  <Badge variant={data.user.role === "admin" ? "default" : "secondary"}>{data.user.role}</Badge>
                </CardTitle>
                <CardDescription>
                  Created: {new Date(data.user.createdAt).toLocaleString()}
                  {data.user.email ? ` • ${data.user.email}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Organization: {data.settings?.organizationName || "Not configured"}
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="border-border/60 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Employees</CardTitle>
                  <CardDescription>
                    {data.totals?.employees ?? data.employees.length} total (showing {Math.min(10, data.employees.length)})
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-sm">
                  {data.employees.length === 0 ? (
                    <p className="text-muted-foreground">No employees</p>
                  ) : (
                    data.employees.slice(0, 10).map((entry) => (
                      <div key={entry._id} className="flex items-center justify-between gap-2 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{entry.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{entry.role}</p>
                        </div>
                        <Badge variant={entry.status === "inactive" ? "secondary" : "outline"} className="shrink-0 capitalize">
                          {entry.status || "active"}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="border-border/60 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Attendance</CardTitle>
                  <CardDescription>
                    {data.totals?.attendance ?? data.attendance.length} total (showing latest {Math.min(10, data.attendance.length)})
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-sm">
                  {data.attendance.length === 0 ? (
                    <p className="text-muted-foreground">No attendance records</p>
                  ) : (
                    data.attendance.slice(0, 10).map((entry) => (
                      <div key={entry._id} className="flex items-center justify-between gap-2 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{entry.employeeName || entry.employeeId}</p>
                          <p className="text-xs text-muted-foreground">{entry.date}</p>
                        </div>
                        <Badge variant={entry.status === "absent" ? "destructive" : "outline"} className="shrink-0 capitalize">
                          {entry.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="border-border/60 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Credits</CardTitle>
                  <CardDescription>
                    {data.totals?.credits ?? data.credits.length} total (showing latest {Math.min(10, data.credits.length)})
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-sm">
                  {data.credits.length === 0 ? (
                    <p className="text-muted-foreground">No credit records</p>
                  ) : (
                    data.credits.slice(0, 10).map((entry) => (
                      <div key={entry._id} className="flex items-center justify-between gap-2 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{entry.employeeName || entry.employeeId}</p>
                          <p className="text-xs text-muted-foreground">₹{entry.amount.toLocaleString()}</p>
                        </div>
                        <Badge variant={entry.isPaid ? "default" : "destructive"} className="shrink-0">
                          {entry.isPaid ? "Paid" : "Pending"}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="border-border/60 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Tasks</CardTitle>
                  <CardDescription>
                    {data.totals?.tasks ?? data.tasks.length} total (showing latest {Math.min(10, data.tasks.length)})
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-sm">
                  {data.tasks.length === 0 ? (
                    <p className="text-muted-foreground">No tasks</p>
                  ) : (
                    data.tasks.slice(0, 10).map((entry) => (
                      <div key={entry._id} className="flex items-center justify-between gap-2 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{entry.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {entry.employeeName || "Employee"} • {entry.priority}
                          </p>
                        </div>
                        <Badge variant={entry.isCompleted ? "default" : "outline"} className="shrink-0">
                          {entry.isCompleted ? "Done" : "Open"}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </main>
  )
}
