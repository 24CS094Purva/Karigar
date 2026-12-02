"use client"

import { DialogTrigger } from "@/components/ui/dialog"
import Image from "next/image"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import {
  Users,
  Calendar,
  CheckSquare,
  CreditCard,
  Plus,
  Search,
  Settings,
  Moon,
  Sun,
  Languages,
  Edit,
  Trash2,
  Eye,
  History,
  FileText,
  Database,
  LogOut,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react"
import { useTheme } from "next-themes"
import { useLanguage } from "@/components/language-provider"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  useEmployees,
  useStats,
  useSettings,
  useDeleteEmployee,
  useTodayAttendance,
  useTasks,
  useCredits,
  useUpdateTask,
  useUpdateCredit,
} from "@/hooks/use-api"
import { format, isBefore, isValid, parseISO, startOfDay, subDays } from "date-fns"
import { useInitializeCsrfToken } from "@/hooks/use-initialize-csrf-token"
import { EmployeeForm } from "@/components/employee-form"
import { EmployeeDetails } from "@/components/employee-details"
import { EmployeeReport } from "@/components/employee-report"
import { SettingsForm } from "@/components/settings-form"
import { QuickAttendance } from "@/components/quick-attendance"
import { QuickCredit } from "@/components/quick-credit"
import { QuickTask } from "@/components/quick-task"
import { ConnectionStatus } from "@/components/connection-status"
import { useToast } from "@/hooks/use-toast"
import { useWebSocket } from "@/lib/websocket"
import type { Employee } from "@/lib/types"
import Link from "next/link"
import { BrandMark } from "@/components/brand-mark"

export function Dashboard() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [isEmployeeFormOpen, setIsEmployeeFormOpen] = useState(false)
  const [isEmployeeDetailsOpen, setIsEmployeeDetailsOpen] = useState(false)
  const [isEmployeeReportOpen, setIsEmployeeReportOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isQuickAttendanceOpen, setIsQuickAttendanceOpen] = useState(false)
  const [isQuickCreditOpen, setIsQuickCreditOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)
  const [isQuickTaskOpen, setIsQuickTaskOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const todayDateStr = format(new Date(), "yyyy-MM-dd")
  const yesterdayDateStr = format(subDays(new Date(), 1), "yyyy-MM-dd")
  const [attendanceDate, setAttendanceDate] = useState(todayDateStr)
  const router = useRouter()

  // Initialize CSRF token for API requests
  useInitializeCsrfToken()

  const { setTheme } = useTheme()
  const { setLanguage, t } = useLanguage()
  const { toast } = useToast()
  // Added WebSocket connection for real-time updates
  useWebSocket()

  const { data: employees = [], isLoading: employeesLoading, error: employeesError } = useEmployees()
  const { data: stats, isLoading: statsLoading } = useStats(attendanceDate)
  const { data: todayAttendance = [] } = useTodayAttendance(attendanceDate)
  const { data: tasks = [] } = useTasks()
  const { data: credits = [] } = useCredits()
  const { data: settings } = useSettings()
  const deleteEmployeeMutation = useDeleteEmployee()
  const updateTaskMutation = useUpdateTask()
  const updateCreditMutation = useUpdateCredit()

  const todayStatusByEmployee = new Map(todayAttendance.map((record) => [record.employeeId, record.status]))
  const employeeNameById = new Map(employees.map((emp) => [emp.id, emp.name]))
  const pendingTasksList = tasks.filter((task) => !task.isCompleted)
  const unpaidCreditsList = credits.filter((credit) => !credit.isPaid)
  const todayStart = startOfDay(new Date())

  const pendingTaskCountByEmployee = new Map<string, number>()
  for (const task of pendingTasksList) {
    pendingTaskCountByEmployee.set(task.employeeId, (pendingTaskCountByEmployee.get(task.employeeId) || 0) + 1)
  }

  const unpaidCreditTotalByEmployee = new Map<string, number>()
  for (const credit of unpaidCreditsList) {
    unpaidCreditTotalByEmployee.set(
      credit.employeeId,
      (unpaidCreditTotalByEmployee.get(credit.employeeId) || 0) + credit.amount,
    )
  }

  const companyName = settings?.organizationName?.trim() || "Karigar"
  const companyLogo = settings?.companyLogoUrl

  const filteredEmployees = employees.filter(
    (employee) =>
      employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.role.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleDeleteEmployee = async (employee: Employee) => {
    if (confirm(`Are you sure you want to delete ${employee.name}?`)) {
      try {
        await deleteEmployeeMutation.mutateAsync(employee.id)
        toast({
          title: "Success",
          description: `${employee.name} has been deleted successfully.`,
        })
      } catch {
        toast({
          title: "Error",
          description: "Failed to delete employee. Please try again.",
          variant: "destructive",
        })
      }
    }
  }

  const handleEditEmployee = (employee: Employee) => {
    setEditingEmployee(employee)
    setIsEmployeeFormOpen(true)
  }

  const handleViewEmployee = (employee: Employee) => {
    setSelectedEmployee(employee)
    setIsEmployeeDetailsOpen(true)
  }

  const handleViewEmployeeReport = (employee: Employee) => {
    setSelectedEmployee(employee)
    setIsEmployeeReportOpen(true)
  }

  const handleAddEmployee = () => {
    setEditingEmployee(null)
    setIsEmployeeFormOpen(true)
  }

  const handleLogout = async () => {
    if (isLoggingOut) return

    setIsLoggingOut(true)
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      })
      router.push("/")
      router.refresh()
    } catch {
      toast({
        title: "Error",
        description: "Failed to logout. Please try again.",
        variant: "destructive",
      })
      setIsLoggingOut(false)
    }
  }

  if (employeesError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="pt-6">
            <p className="text-center text-destructive">{t("dashboard.failedToLoad")}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {companyLogo ? (
                <Image
                  src={companyLogo}
                  alt={`${companyName} Logo`}
                  width={32}
                  height={32}
                  className="rounded"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded bg-muted text-xs font-semibold text-muted-foreground">
                  {companyName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground">{companyName}</h1>
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("dashboard.title")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <ConnectionStatus />

              <Button
                variant="outline"
                size="sm"
                className="h-9 sm:h-10"
                onClick={handleLogout}
                disabled={isLoggingOut}
                title={t("nav.logout")}
              >
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{t("nav.logout")}</span>
              </Button>

              <Link href="/database-setup">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent"
                  title={t("dashboard.databaseSetup")}
                >
                  <Database className="h-4 w-4" />
                </Button>
              </Link>

              <Link href="/history">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent"
                  title={t("dashboard.changeHistory")}
                >
                  <History className="h-4 w-4" />
                </Button>
              </Link>

              {/* Language Toggle */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent">
                    <Languages className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setLanguage("en")}>English</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLanguage("gu")}>ગુજરાતી</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Theme Toggle */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent">
                    <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                    <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setTheme("light")}>{t("dashboard.themeLight")}</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme("dark")}>{t("dashboard.themeDark")}</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme("system")}>{t("dashboard.themeSystem")}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Settings */}
              <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[96vw] sm:max-w-5xl max-h-[92vh] overflow-hidden border-border/70 p-0">
                  <DialogHeader>
                    <div className="rounded-t-xl border-b border-border/60 bg-gradient-to-r from-slate-50 via-white to-orange-50 px-5 py-4 dark:from-slate-950 dark:via-slate-900 dark:to-orange-950/20 sm:px-7">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          {companyLogo ? (
                            <Image
                              src={companyLogo}
                              alt={`${companyName} Logo`}
                              width={42}
                              height={42}
                              className="rounded-md border border-border/50 bg-background p-1"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border/50 bg-background font-semibold text-foreground">
                              K
                            </div>
                          )}
                          <div>
                            <div className="mb-1">
                              <BrandMark
                                size="xs"
                                showName
                                nameClassName="text-xs uppercase tracking-wider text-muted-foreground font-semibold"
                                name="Karigar"
                              />
                            </div>
                            <DialogTitle className="text-xl">{t("common.settings")}</DialogTitle>
                          </div>
                        </div>
                        <Badge variant="outline" className="hidden sm:inline-flex">{companyName}</Badge>
                      </div>
                      <DialogDescription className="mt-2 text-sm text-muted-foreground">
                        {t("dashboard.settingsDesc")}
                      </DialogDescription>
                    </div>
                  </DialogHeader>
                  <div className="max-h-[78vh] overflow-y-auto px-3 pb-4 pt-3 sm:px-5">
                    <SettingsForm onClose={() => setIsSettingsOpen(false)} />
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="mb-8 grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <Card className="group relative overflow-hidden border-white/10 bg-gradient-to-br from-sky-500/10 via-background to-background shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-sky-500/15 blur-2xl" />
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">{t("dashboard.totalEmployees")}</CardTitle>
              <span className="rounded-full border border-sky-400/30 bg-sky-500/15 p-2">
                <Users className="h-4 w-4 text-sky-300" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight">{statsLoading ? "..." : stats?.totalEmployees || 0}</div>
              <p className="mt-1 text-xs text-muted-foreground">{t("dashboard.employeesInRegistry")}</p>
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden border-white/10 bg-gradient-to-br from-emerald-500/10 via-background to-background shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-emerald-500/15 blur-2xl" />
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <div>
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">{t("dashboard.attendanceToday")}</CardTitle>
                <p className="text-[11px] text-muted-foreground/80 mt-0.5">{attendanceDate}</p>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 p-2">
                <Calendar className="h-4 w-4 text-emerald-300" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight">
                {statsLoading ? "..." : (stats?.markedToday ?? stats?.attendanceToday ?? 0)}
                {!statsLoading && stats && stats.totalEmployees > 0 && (
                  <span className="ml-1 text-base font-normal text-muted-foreground">/{stats.totalEmployees}</span>
                )}
              </div>
              {stats && stats.totalEmployees > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {(() => {
                    const breakdown = stats.attendanceBreakdown
                    if (!breakdown) {
                      return `${Math.round((stats.attendanceToday / stats.totalEmployees) * 100)}% ${t("dashboard.presentToday")}`
                    }
                    const leaveCount = breakdown["sick-leave"] + breakdown["paid-leave"]
                    const parts = [
                      breakdown.present > 0 ? `${breakdown.present} ${t("attendance.present")}` : null,
                      breakdown["half-day"] > 0 ? `${breakdown["half-day"]} ${t("attendance.halfDay")}` : null,
                      leaveCount > 0 ? `${leaveCount} ${t("attendance.paidLeave")}` : null,
                      breakdown.absent > 0 ? `${breakdown.absent} ${t("attendance.absent")}` : null,
                    ].filter(Boolean)
                    return parts.length > 0 ? parts.join(" • ") : t("dashboard.noAttendanceMarkedToday")
                  })()}
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">{t("dashboard.noAttendanceTrend")}</p>
              )}
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden border-white/10 bg-gradient-to-br from-amber-500/10 via-background to-background shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-amber-500/15 blur-2xl" />
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">{t("dashboard.pendingTasks")}</CardTitle>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/15 p-2">
                <CheckSquare className="h-4 w-4 text-amber-300" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight">{statsLoading ? "..." : stats?.pendingTasks || 0}</div>
              <p className="mt-1 text-xs text-muted-foreground">{t("dashboard.pendingAssignments")}</p>
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden border-white/10 bg-gradient-to-br from-rose-500/10 via-background to-background shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-rose-500/15 blur-2xl" />
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">{t("dashboard.outstandingCredits")}</CardTitle>
              <span className="rounded-full border border-rose-400/30 bg-rose-500/15 p-2">
                <CreditCard className="h-4 w-4 text-rose-300" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight">{statsLoading ? "..." : stats?.outstandingCredits || 0}</div>
              <p className="mt-1 text-xs text-muted-foreground">{t("dashboard.unsettledCredits")}</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mb-8 border-white/10 bg-gradient-to-b from-muted/20 to-background">
          <CardHeader>
            <CardTitle>{t("dashboard.quickActions")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Button
                onClick={handleAddEmployee}
                className="h-20 sm:h-24 touch-manipulation flex flex-col gap-2 rounded-xl border border-sky-400/30 bg-gradient-to-b from-sky-500/20 to-sky-600/10 text-sm font-medium hover:from-sky-500/30 hover:to-sky-600/20"
              >
                <Plus className="h-5 w-5" />
                <span className="text-center leading-tight">{t("dashboard.addEmployee")}</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 sm:h-24 touch-manipulation flex flex-col gap-2 rounded-xl border-emerald-400/30 bg-emerald-500/10 text-sm hover:bg-emerald-500/15"
                onClick={() => setIsQuickAttendanceOpen(true)}
              >
                <Calendar className="h-5 w-5 text-emerald-300" />
                <span className="text-center leading-tight">{t("dashboard.markAttendance")}</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 sm:h-24 touch-manipulation flex flex-col gap-2 rounded-xl border-rose-400/30 bg-rose-500/10 text-sm hover:bg-rose-500/15"
                onClick={() => setIsQuickCreditOpen(true)}
              >
                <CreditCard className="h-5 w-5 text-rose-300" />
                <span className="text-center leading-tight">{t("dashboard.addCredit")}</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 sm:h-24 touch-manipulation flex flex-col gap-2 rounded-xl border-amber-400/30 bg-amber-500/10 text-sm hover:bg-amber-500/15"
                onClick={() => setIsQuickTaskOpen(true)}
              >
                <CheckSquare className="h-5 w-5 text-amber-300" />
                <span className="text-center leading-tight">{t("dashboard.assignTask")}</span>
              </Button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link href="/attendance">
                <Button variant="secondary" size="sm" className="rounded-full text-xs sm:text-sm">
                {t("attendance.calendar")} →
                </Button>
              </Link>
              <Link href="/credits">
                <Button variant="secondary" size="sm" className="rounded-full text-xs sm:text-sm">
                {t("credits.management")} →
                </Button>
              </Link>
              <Link href="/tasks">
                <Button variant="secondary" size="sm" className="rounded-full text-xs sm:text-sm">
                {t("tasks.management")} →
                </Button>
              </Link>
              <Link href="/history">
                <Button variant="secondary" size="sm" className="rounded-full text-xs sm:text-sm">
                {t("dashboard.changeHistory")} →
                </Button>
              </Link>
              <Link href="/analytics">
                <Button variant="secondary" size="sm" className="rounded-full text-xs sm:text-sm">
                {t("dashboard.dataAnalytics")} →
                </Button>
              </Link>
              <Link href="/database-setup">
                <Button variant="secondary" size="sm" className="rounded-full text-xs sm:text-sm">
                  {t("dashboard.databaseSetup")} →
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Live Operational Work: Pending Tasks & Outstanding Credits */}
        <div className="mb-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-amber-400" />
                  {t("dashboard.pendingTasks")} ({pendingTasksList.length})
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">{t("dashboard.pendingTasksLiveDesc")}</p>
              </div>
              <Link href="/tasks">
                <Button variant="ghost" size="sm" className="text-xs">
                  {t("dashboard.viewAll")} →
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {pendingTasksList.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("dashboard.noPendingTasks")}</p>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {pendingTasksList.slice(0, 6).map((task) => {
                    const parsedDeadline = parseISO(task.deadline)
                    const isOverdue = isValid(parsedDeadline) && isBefore(startOfDay(parsedDeadline), todayStart)
                    return (
                      <div
                        key={task.id}
                        className="flex items-start justify-between gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-sm truncate">{task.title}</p>
                            <Badge
                              variant={task.priority === "high" ? "destructive" : task.priority === "medium" ? "default" : "secondary"}
                              className="text-[10px]"
                            >
                              {t(`tasks.${task.priority}`)}
                            </Badge>
                            {isOverdue && (
                              <Badge variant="destructive" className="text-[10px] gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                {t("dashboard.overdue")}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {employeeNameById.get(task.employeeId) || t("employee.name")} • {t("dashboard.due")}{" "}
                            {isValid(parsedDeadline) ? format(parsedDeadline, "MMM dd, yyyy") : task.deadline}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="shrink-0"
                          disabled={updateTaskMutation.isPending}
                          onClick={async () => {
                            try {
                              await updateTaskMutation.mutateAsync({ id: task.id, isCompleted: true })
                              toast({ title: t("common.success"), description: `${t("tasks.completed")}: "${task.title}"` })
                            } catch {
                              toast({ title: t("common.error"), description: "Failed to complete task", variant: "destructive" })
                            }
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          {t("dashboard.done")}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-rose-400" />
                  {t("dashboard.outstandingCredits")} ({unpaidCreditsList.length})
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("dashboard.totalDue")}: ₹{unpaidCreditsList.reduce((sum, c) => sum + c.amount, 0).toLocaleString()}
                </p>
              </div>
              <Link href="/credits">
                <Button variant="ghost" size="sm" className="text-xs">
                  {t("dashboard.viewAll")} →
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {unpaidCreditsList.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("dashboard.noOutstandingCredits")}</p>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {unpaidCreditsList.slice(0, 6).map((credit) => {
                    const parsedDue = parseISO(credit.promiseReturnDate)
                    const isOverdue = isValid(parsedDue) && isBefore(startOfDay(parsedDue), todayStart)
                    return (
                      <div
                        key={credit.id}
                        className="flex items-start justify-between gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-sm truncate">
                              {employeeNameById.get(credit.employeeId) || t("employee.name")}
                            </p>
                            <span className="text-sm font-semibold text-rose-500">₹{credit.amount.toLocaleString()}</span>
                            {isOverdue && (
                              <Badge variant="destructive" className="text-[10px] gap-1">
                                <Clock className="h-3 w-3" />
                                {t("dashboard.overdue")}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {t("dashboard.promiseReturn")}: {isValid(parsedDue) ? format(parsedDue, "MMM dd, yyyy") : credit.promiseReturnDate}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="shrink-0"
                          disabled={updateCreditMutation.isPending}
                          onClick={async () => {
                            try {
                              await updateCreditMutation.mutateAsync({
                                id: credit.id,
                                employeeId: credit.employeeId,
                                isPaid: true,
                              })
                              toast({ title: t("common.success"), description: t("dashboard.markPaid") })
                            } catch {
                              toast({ title: t("common.error"), description: "Failed to update credit", variant: "destructive" })
                            }
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          {t("dashboard.markPaid")}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Employee List */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{t("dashboard.employeeList")}</CardTitle>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant={attendanceDate === todayDateStr ? "default" : "outline"}
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setAttendanceDate(todayDateStr)}
                  >
                    {t("attendance.today")}
                  </Button>
                  <Button
                    type="button"
                    variant={attendanceDate === yesterdayDateStr ? "default" : "outline"}
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setAttendanceDate(yesterdayDateStr)}
                  >
                    {t("attendance.yesterday")}
                  </Button>
                  <Input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => e.target.value && setAttendanceDate(e.target.value)}
                    className="h-7 w-auto px-2 text-xs"
                    aria-label={t("dashboard.attendanceDate")}
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t("dashboard.search")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 w-full sm:w-64"
                  />
                </div>
                <Button onClick={handleAddEmployee} className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  {t("employee.add")}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {employeesLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">{t("common.loading")}</p>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">
                  {searchTerm
                    ? t("dashboard.noEmployeesFound")
                    : t("dashboard.noEmployeesYet")}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredEmployees.map((employee) => (
                  <div
                    key={employee.id}
                    className="flex flex-col lg:flex-row items-start lg:items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors gap-4"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <Avatar className="h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0">
                        <AvatarImage
                          src={employee.profilePhoto || `/placeholder.svg?height=40&width=40&query=${employee.name}`}
                        />
                        <AvatarFallback className="text-sm">
                          {employee.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium truncate">{employee.name}</h3>
                        <p className="text-sm text-muted-foreground truncate">{employee.role}</p>
                        <p className="text-sm text-muted-foreground truncate">{employee.email}</p>
                        {(pendingTaskCountByEmployee.get(employee.id) || 0) > 0 ||
                        (unpaidCreditTotalByEmployee.get(employee.id) || 0) > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-muted-foreground">
                            {(pendingTaskCountByEmployee.get(employee.id) || 0) > 0 && (
                              <span className="rounded bg-amber-500/10 px-2 py-0.5 text-amber-500">
                                {pendingTaskCountByEmployee.get(employee.id)} {t("dashboard.pendingTaskSuffix")}
                              </span>
                            )}
                            {(unpaidCreditTotalByEmployee.get(employee.id) || 0) > 0 && (
                              <span className="rounded bg-rose-500/10 px-2 py-0.5 text-rose-500">
                                ₹{(unpaidCreditTotalByEmployee.get(employee.id) || 0).toLocaleString()} {t("dashboard.unpaidCreditSuffix")}
                              </span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full lg:w-auto">
                      <div className="text-left sm:text-right">
                        <p className="font-medium">₹{employee.salary.toLocaleString()}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5 sm:justify-end">
                          <Badge variant={employee.status === "active" ? "default" : "secondary"}>
                            {employee.status === "active" ? t("employee.active") : t("employee.inactive")}
                          </Badge>
                          {(() => {
                            const todayStatus = todayStatusByEmployee.get(employee.id)
                            if (!todayStatus) {
                              return (
                                <Badge variant="outline" className="text-muted-foreground">
                                  {t("dashboard.unmarkedToday")}
                                </Badge>
                              )
                            }
                            const statusStyle: Record<string, string> = {
                              present: "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
                              absent: "border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-300",
                              "half-day": "border-orange-500/40 bg-orange-500/15 text-orange-600 dark:text-orange-300",
                              "sick-leave": "border-blue-500/40 bg-blue-500/15 text-blue-600 dark:text-blue-300",
                              "paid-leave": "border-purple-500/40 bg-purple-500/15 text-purple-600 dark:text-purple-300",
                            }
                            const statusLabels: Record<string, string> = {
                              present: t("attendance.present"),
                              absent: t("attendance.absent"),
                              "half-day": t("attendance.halfDay"),
                              "sick-leave": t("attendance.sickLeave"),
                              "paid-leave": t("attendance.paidLeave"),
                            }
                            return (
                              <Badge variant="outline" className={statusStyle[todayStatus] || ""}>
                                {statusLabels[todayStatus] || todayStatus}
                              </Badge>
                            )
                          })()}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewEmployee(employee)}
                          className="flex-1 sm:flex-initial"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          <span className="hidden sm:inline">{t("common.view")}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewEmployeeReport(employee)}
                          className="flex-1 sm:flex-initial"
                        >
                          <FileText className="h-4 w-4 mr-1" />
                          <span className="hidden sm:inline">{t("dashboard.report")}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditEmployee(employee)}
                          className="flex-1 sm:flex-initial"
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          <span className="hidden sm:inline">{t("common.edit")}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteEmployee(employee)}
                          disabled={deleteEmployeeMutation.isPending}
                          className="flex-1 sm:flex-initial"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          <span className="hidden sm:inline">{t("common.delete")}</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Employee Form Dialog */}
      <Dialog open={isEmployeeFormOpen} onOpenChange={setIsEmployeeFormOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingEmployee ? t("employee.update") : t("employee.add")}</DialogTitle>
            <DialogDescription>
              {editingEmployee
                ? t("dashboard.updateEmployeeDesc")
                : t("dashboard.addEmployeeDesc")}
            </DialogDescription>
          </DialogHeader>
          <EmployeeForm
            employee={editingEmployee}
            onClose={() => {
              setIsEmployeeFormOpen(false)
              setEditingEmployee(null)
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Employee Details Dialog */}
      <Dialog open={isEmployeeDetailsOpen} onOpenChange={setIsEmployeeDetailsOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-[90vw] lg:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedEmployee?.name}</DialogTitle>
            <DialogDescription>
              {t("dashboard.viewEmployeeDesc")}
            </DialogDescription>
          </DialogHeader>
          {selectedEmployee && (
            <EmployeeDetails
              employee={selectedEmployee}
              onClose={() => {
                setIsEmployeeDetailsOpen(false)
                setSelectedEmployee(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {selectedEmployee && (
        <EmployeeReport
          employee={selectedEmployee}
          isOpen={isEmployeeReportOpen}
          onClose={() => {
            setIsEmployeeReportOpen(false)
            setSelectedEmployee(null)
          }}
        />
      )}

      {/* Quick Attendance Dialog */}
      <Dialog open={isQuickAttendanceOpen} onOpenChange={setIsQuickAttendanceOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("dashboard.quickAttendanceTitle")}</DialogTitle>
            <DialogDescription>{t("dashboard.quickAttendanceDesc")}</DialogDescription>
          </DialogHeader>
          <QuickAttendance targetDate={attendanceDate} onClose={() => setIsQuickAttendanceOpen(false)} />
        </DialogContent>
      </Dialog>

      {/* Quick Credit Dialog */}
      <Dialog open={isQuickCreditOpen} onOpenChange={setIsQuickCreditOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("dashboard.quickCreditTitle")}</DialogTitle>
            <DialogDescription>
              {t("dashboard.quickCreditDesc")}
            </DialogDescription>
          </DialogHeader>
          <QuickCredit onClose={() => setIsQuickCreditOpen(false)} />
        </DialogContent>
      </Dialog>

      {/* Quick Task Dialog */}
      <Dialog open={isQuickTaskOpen} onOpenChange={setIsQuickTaskOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("dashboard.quickTaskTitle")}</DialogTitle>
            <DialogDescription>{t("dashboard.quickTaskDesc")}</DialogDescription>
          </DialogHeader>
          <QuickTask onClose={() => setIsQuickTaskOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
