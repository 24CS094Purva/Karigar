"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, CalendarIcon, RotateCcw, Trash2, Users, Activity, CalendarDays } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { 
  useEmployees, 
  useAttendance, 
  useCreateAttendance, 
  useUpdateAttendance, 
  useDeleteAttendance, 
  useResetAttendance 
} from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, subDays, startOfWeek, isAfter, parseISO, isValid } from "date-fns"
import type { Attendance } from "@/lib/types"
import { Skeleton } from "@/components/ui/skeleton"
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog"

const attendanceStatusConfig = {
  present: { labelKey: "attendance.present", color: "bg-green-500", textColor: "text-green-700", bgColor: "bg-green-100" },
  absent: { labelKey: "attendance.absent", color: "bg-red-500", textColor: "text-red-700", bgColor: "bg-red-100" },
  "half-day": { labelKey: "attendance.halfDay", color: "bg-orange-500", textColor: "text-orange-700", bgColor: "bg-orange-100" },
  "sick-leave": { labelKey: "attendance.sickLeave", color: "bg-blue-500", textColor: "text-blue-700", bgColor: "bg-blue-100" },
  "paid-leave": { labelKey: "attendance.paidLeave", color: "bg-purple-500", textColor: "text-purple-700", bgColor: "bg-purple-100" },
}

type AttendanceStatus = Attendance["status"]

export function AttendanceCalendar() {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [currentDate, setCurrentDate] = useState<Date | null>(null)
  const [selectedEmployee, setSelectedEmployee] = useState<string>("")
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<string>("")
  const [editingAttendance, setEditingAttendance] = useState<Attendance | null>(null)
  const [bulkStatus, setBulkStatus] = useState<AttendanceStatus>("present")
  const [isBulkUpdating, setIsBulkUpdating] = useState(false)
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState<{ show: boolean; attendance: Attendance | null }>({ 
    show: false, 
    attendance: null 
  })

  // Set current date on client-side only to avoid hydration issues
  useEffect(() => {
    setCurrentDate(new Date())
  }, [])

  const { data: employees = [], isLoading: employeesLoading } = useEmployees()
  const { data: attendance = [], isLoading: attendanceLoading } = useAttendance(selectedEmployee)
  const createAttendanceMutation = useCreateAttendance()
  const updateAttendanceMutation = useUpdateAttendance()
  const deleteAttendanceMutation = useDeleteAttendance()
  const resetAttendanceMutation = useResetAttendance()

  // Calculate month values - use null safety instead of early return
  const monthStart = currentDate ? startOfMonth(currentDate) : null
  const monthEnd = currentDate ? endOfMonth(currentDate) : null
  const monthDays = currentDate && monthStart && monthEnd 
    ? eachDayOfInterval({ start: monthStart, end: monthEnd })
    : []
  const leadingEmptyDays = monthStart ? Array.from({ length: monthStart.getDay() }) : []

  // Get attendance for the current month
  const monthAttendance = useMemo(() => {
    if (!currentDate) return new Map()

    const currentMonthKey = format(currentDate, "yyyy-MM")
    const attendanceMap = new Map<string, Attendance>()
    attendance.forEach((record) => {
      if (record.date.startsWith(currentMonthKey)) {
        attendanceMap.set(record.date, record)
        return
      }
      const parsed = parseISO(record.date)
      if (isValid(parsed) && format(parsed, "yyyy-MM") === currentMonthKey) {
        attendanceMap.set(format(parsed, "yyyy-MM-dd"), record)
      }
    })
    return attendanceMap
  }, [attendance, currentDate])

  const allAttendanceByDate = useMemo(() => {
    const map = new Map<string, Attendance>()
    attendance.forEach((record) => {
      map.set(record.date, record)
    })
    return map
  }, [attendance])

  // Don't render calendar until currentDate is set - move after all hooks
  if (!currentDate || employeesLoading || (selectedEmployee && attendanceLoading)) {
    return (
      <div className="space-y-6">
        <Card className="border-border/60 shadow-sm">
          <CardContent className="space-y-3 p-5">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-4 w-80" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60 shadow-sm">
          <CardContent className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 14 }).map((_, idx) => (
                <Skeleton key={`attendance-skeleton-${idx}`} className="h-10 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handlePreviousMonth = () => {
    setCurrentDate(subMonths(currentDate, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1))
  }

  const handleDateClick = (date: Date) => {
    if (!selectedEmployee) {
      toast({
        title: "Select Employee",
        description: "Please select an employee first",
        variant: "destructive",
      })
      return
    }
    
    const existingAttendance = getAttendanceForDate(date)
    if (existingAttendance) {
      // If attendance exists, set up for editing
      setEditingAttendance(existingAttendance)
      setSelectedStatus(existingAttendance.status)
    } else {
      // New attendance
      setEditingAttendance(null)
      setSelectedStatus("")
    }
    setSelectedDate(date)
  }

  const applyDatePreset = (preset: "today" | "yesterday" | "week-start" | "month-start") => {
    const now = new Date()
    const presetDate =
      preset === "today"
        ? now
        : preset === "yesterday"
          ? subDays(now, 1)
          : preset === "week-start"
            ? startOfWeek(now, { weekStartsOn: 1 })
            : startOfMonth(now)

    setCurrentDate(presetDate)
    handleDateClick(presetDate)
  }

  const getBulkDates = (preset: "today" | "last-7" | "week-to-date" | "month-to-date") => {
    const today = new Date()
    if (preset === "today") {
      return [today]
    }
    if (preset === "last-7") {
      return Array.from({ length: 7 }).map((_, index) => subDays(today, index)).reverse()
    }
    if (preset === "week-to-date") {
      return eachDayOfInterval({
        start: startOfWeek(today, { weekStartsOn: 1 }),
        end: today,
      })
    }
    return eachDayOfInterval({
      start: startOfMonth(today),
      end: today,
    })
  }

  const handleBulkAttendance = async (preset: "today" | "last-7" | "week-to-date" | "month-to-date") => {
    if (!selectedEmployee) {
      toast({
        title: "Select Employee",
        description: "Please select an employee first",
        variant: "destructive",
      })
      return
    }

    const dates = getBulkDates(preset).filter((date) => !isAfter(date, new Date()))
    if (dates.length === 0) return

    setIsBulkUpdating(true)
    let created = 0
    let updated = 0
    let failed = 0

    for (const date of dates) {
      const dateKey = format(date, "yyyy-MM-dd")
      const existing = allAttendanceByDate.get(dateKey)

      try {
        if (existing) {
          await updateAttendanceMutation.mutateAsync({
            id: existing.id,
            employeeId: selectedEmployee,
            status: bulkStatus,
          })
          updated += 1
        } else {
          await createAttendanceMutation.mutateAsync({
            employeeId: selectedEmployee,
            date: dateKey,
            status: bulkStatus,
          })
          created += 1
        }
      } catch {
        failed += 1
      }
    }

    setIsBulkUpdating(false)
    toast({
      title: "Bulk Update Complete",
      description: `Created: ${created}, Updated: ${updated}, Failed: ${failed}`,
      variant: failed > 0 ? "destructive" : "default",
    })
  }

  const handleMarkAttendance = async () => {
    if (!selectedEmployee || !selectedDate || !selectedStatus) {
      toast({
        title: "Missing Information",
        description: "Please select employee, date, and attendance status",
        variant: "destructive",
      })
      return
    }

    try {
      if (editingAttendance) {
        // Update existing attendance
        await updateAttendanceMutation.mutateAsync({
          id: editingAttendance.id,
          employeeId: selectedEmployee,
          status: selectedStatus as AttendanceStatus,
        })
        toast({
          title: "Success",
          description: "Attendance updated successfully",
        })
      } else {
        // Create new attendance
        await createAttendanceMutation.mutateAsync({
          employeeId: selectedEmployee,
          date: format(selectedDate, "yyyy-MM-dd"),
          status: selectedStatus as AttendanceStatus,
        })
        toast({
          title: "Success",
          description: "Attendance marked successfully",
        })
      }

      setSelectedDate(null)
      setSelectedStatus("")
      setEditingAttendance(null)
    } catch (error: unknown) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to mark attendance",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAttendance = async (attendance: Attendance) => {
    try {
      await deleteAttendanceMutation.mutateAsync({
        id: attendance.id,
        employeeId: attendance.employeeId,
      })
      toast({
        title: "Success",
        description: "Attendance deleted successfully",
      })
      setShowDeleteDialog({ show: false, attendance: null })
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete attendance",
        variant: "destructive",
      })
    }
  }

  const handleResetAttendance = async () => {
    try {
      const today = format(new Date(), "yyyy-MM-dd")
      await resetAttendanceMutation.mutateAsync(today)
      toast({
        title: "Success",
        description: "Today's attendance has been reset",
      })
      setShowResetDialog(false)
    } catch {
      toast({
        title: "Error",
        description: "Failed to reset attendance",
        variant: "destructive",
      })
    }
  }

  const getAttendanceForDate = (date: Date) => {
    return monthAttendance.get(format(date, "yyyy-MM-dd"))
  }

  const selectedEmployeeData = employees.find((emp) => emp.id === selectedEmployee)
  const monthlyTotal = monthAttendance.size
  const presentCount = Array.from(monthAttendance.values()).filter((record) => record.status === "present").length
  const absentCount = Array.from(monthAttendance.values()).filter((record) => record.status === "absent").length
  const monthlyCoverage = monthDays.length > 0 ? Math.round((monthlyTotal / monthDays.length) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border/60 bg-gradient-to-r from-slate-50 via-white to-blue-50 p-5 shadow-sm dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("attendance.liveTitle")}</p>
            <h2 className="mt-1 text-2xl font-semibold">{t("attendance.trackDayByDay")}</h2>
            <p className="text-sm text-muted-foreground">{t("attendance.realtimeSubtitle")}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div className="rounded-xl border bg-background/80 px-3 py-2">
              <div className="text-muted-foreground">{t("attendance.daysMarked")}</div>
              <div className="font-semibold">{monthlyTotal}</div>
            </div>
            <div className="rounded-xl border bg-background/80 px-3 py-2">
              <div className="text-muted-foreground">{t("attendance.present")}</div>
              <div className="font-semibold text-emerald-700">{presentCount}</div>
            </div>
            <div className="rounded-xl border bg-background/80 px-3 py-2">
              <div className="text-muted-foreground">{t("attendance.absent")}</div>
              <div className="font-semibold text-rose-700">{absentCount}</div>
            </div>
            <div className="rounded-xl border bg-background/80 px-3 py-2">
              <div className="text-muted-foreground">{t("attendance.coverage")}</div>
              <div className="font-semibold text-blue-700">{monthlyCoverage}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Employee Selection */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            {t("attendance.calendar")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex-1 min-w-0">
              <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                <SelectTrigger>
                  <SelectValue placeholder={t("attendance.selectEmployee")} />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name} - {employee.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedEmployeeData && (
              <Badge variant="outline" className="w-fit">
                <Users className="mr-1 h-3 w-3" />
                {selectedEmployeeData.name}
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowResetDialog(true)}
              className="flex items-center gap-2 w-full md:w-auto"
            >
              <RotateCcw className="h-4 w-4" />
              {t("attendance.resetToday")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {!selectedEmployee && (
        <Card className="border-dashed border-border/70 bg-muted/20">
          <CardContent className="py-10 text-center">
            <CalendarDays className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-3 text-lg font-semibold">{t("attendance.noEmployeeSelected")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("attendance.noEmployeeSelectedDesc")}
            </p>
          </CardContent>
        </Card>
      )}

      {selectedEmployee && (
        <>
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">{t("attendance.oneClickPresets")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => applyDatePreset("today")}>{t("attendance.today")}</Button>
                <Button variant="outline" size="sm" onClick={() => applyDatePreset("yesterday")}>{t("attendance.yesterday")}</Button>
                <Button variant="outline" size="sm" onClick={() => applyDatePreset("week-start")}>{t("attendance.weekStart")}</Button>
                <Button variant="outline" size="sm" onClick={() => applyDatePreset("month-start")}>{t("attendance.monthStart")}</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">{t("attendance.bulkAction")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-[220px_1fr] md:items-center">
                <Select value={bulkStatus} onValueChange={(value) => setBulkStatus(value as AttendanceStatus)}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("attendance.selectStatusPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(attendanceStatusConfig).map(([status, config]) => (
                      <SelectItem key={status} value={status}>
                        {t(config.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" disabled={isBulkUpdating} onClick={() => handleBulkAttendance("today")}>{t("attendance.today")}</Button>
                  <Button variant="outline" size="sm" disabled={isBulkUpdating} onClick={() => handleBulkAttendance("last-7")}>{t("attendance.last7Days")}</Button>
                  <Button variant="outline" size="sm" disabled={isBulkUpdating} onClick={() => handleBulkAttendance("week-to-date")}>{t("attendance.weekToDate")}</Button>
                  <Button variant="outline" size="sm" disabled={isBulkUpdating} onClick={() => handleBulkAttendance("month-to-date")}>{t("attendance.monthToDate")}</Button>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {t("attendance.bulkHint")}
              </p>
            </CardContent>
          </Card>

          {/* Calendar Navigation */}
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" onClick={handlePreviousMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h3 className="text-lg font-semibold">{format(currentDate, "MMMM yyyy")}</h3>
                <Button variant="outline" size="sm" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 mb-4">
                {/* Day headers */}
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                    {day}
                  </div>
                ))}

                {leadingEmptyDays.map((_, index) => (
                  <div key={`empty-${index}`} className="h-12" />
                ))}

                {/* Calendar days */}
                {monthDays.map((date) => {
                  const attendance = getAttendanceForDate(date)
                  const isSelected = selectedDate && isSameDay(date, selectedDate)
                  const isToday = isSameDay(date, new Date())

                  return (
                    <Button
                      key={date.toISOString()}
                      variant={isSelected ? "default" : "ghost"}
                      className={`
                        h-12 p-1 relative border border-transparent hover:border-border/70
                        ${isToday ? "ring-2 ring-primary" : ""}
                        ${attendance && attendance.status in attendanceStatusConfig ? attendanceStatusConfig[attendance.status as keyof typeof attendanceStatusConfig].bgColor : ""}
                      `}
                      onClick={() => handleDateClick(date)}
                    >
                      <div className="flex flex-col items-center">
                        <span
                          className={`text-sm ${attendance && attendance.status in attendanceStatusConfig ? attendanceStatusConfig[attendance.status as keyof typeof attendanceStatusConfig].textColor : ""}`}
                        >
                          {format(date, "d")}
                        </span>
                        {attendance && attendance.status in attendanceStatusConfig && (
                          <div className={`w-2 h-2 rounded-full ${attendanceStatusConfig[attendance.status as keyof typeof attendanceStatusConfig].color}`} />
                        )}
                      </div>
                    </Button>
                  )
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-4 justify-center">
                {Object.entries(attendanceStatusConfig).map(([status, config]) => (
                  <div key={status} className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${config.color}`} />
                    <span className="text-sm">{t(config.labelKey)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                  <Activity className="h-3.5 w-3.5" />
                  {t("attendance.tipLabel")}
                </span>{" "}
                {t("attendance.tipText")}
              </div>
              {monthAttendance.size === 0 && (
                <div className="mt-4 rounded-xl border border-dashed px-4 py-6 text-center">
                  <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium">{t("attendance.noAttendanceMonth")}</p>
                  <p className="text-xs text-muted-foreground">{t("attendance.noAttendanceMonthDesc")}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Attendance Marking */}
          {selectedDate && (
            <Card className="border-border/60 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>
                    {editingAttendance ? t("attendance.updateAttendance") : t("attendance.markAttendance")} - {format(selectedDate, "MMMM dd, yyyy")}
                  </span>
                  {editingAttendance && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowDeleteDialog({ show: true, attendance: editingAttendance })}
                      className="flex items-center gap-2 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                      {t("common.delete")}
                    </Button>
                  )}
                </CardTitle>
                {editingAttendance && (
                  <p className="text-sm text-muted-foreground">
                    {t("attendance.currentStatus")} <Badge variant="outline">{t(attendanceStatusConfig[editingAttendance.status as keyof typeof attendanceStatusConfig]?.labelKey || "")}</Badge>
                  </p>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder={t("attendance.selectStatusPlaceholder")} />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(attendanceStatusConfig).map(([status, config]) => (
                          <SelectItem key={status} value={status}>
                            <div className="flex items-center gap-2">
                              <div className={`w-3 h-3 rounded-full ${config.color}`} />
                              {t(config.labelKey)}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={handleMarkAttendance}
                    disabled={!selectedStatus || createAttendanceMutation.isPending || updateAttendanceMutation.isPending}
                  >
                    {createAttendanceMutation.isPending || updateAttendanceMutation.isPending 
                      ? t("common.processing") 
                      : editingAttendance 
                        ? t("attendance.updateAttendance") 
                        : t("attendance.markAttendance")
                    }
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedDate(null)
                      setSelectedStatus("")
                      setEditingAttendance(null)
                    }}
                  >
                    {t("common.cancel")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Monthly Summary */}
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle>{t("attendance.monthlySummary")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {Object.entries(attendanceStatusConfig).map(([status, config]) => {
                  const count = Array.from(monthAttendance.values()).filter((record) => record.status === status).length

                  return (
                    <div key={status} className="text-center">
                      <div className={`text-2xl font-bold ${config.textColor}`}>{count}</div>
                      <p className="text-sm text-muted-foreground">{t(config.labelKey)}</p>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Reset Attendance Dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("attendance.resetDialogTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("attendance.resetDialogDesc")} ({format(new Date(), "MMMM dd, yyyy")})
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResetAttendance}
              className="bg-red-600 hover:bg-red-700"
            >
              {t("attendance.resetToday")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Attendance Dialog */}
      <AlertDialog 
        open={showDeleteDialog.show} 
        onOpenChange={(open) => setShowDeleteDialog({ show: open, attendance: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("attendance.deleteDialogTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("attendance.deleteDialogDesc")}
              {showDeleteDialog.attendance && (
                <div className="mt-2 p-2 bg-muted rounded">
                  <p><strong>{showDeleteDialog.attendance.date}</strong></p>
                  <p>{t(attendanceStatusConfig[showDeleteDialog.attendance.status as keyof typeof attendanceStatusConfig]?.labelKey || "")}</p>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => showDeleteDialog.attendance && handleDeleteAttendance(showDeleteDialog.attendance)}
              className="bg-red-600 hover:bg-red-700"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
