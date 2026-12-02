"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Clock } from "lucide-react"
import {
  useEmployees,
  useTodayAttendance,
  useCreateAttendance,
  useUpdateAttendance,
} from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"
import { useLanguage } from "@/components/language-provider"
import { format, isValid, parseISO } from "date-fns"

const attendanceStatusConfig = {
  present: { labelKey: "attendance.present", color: "bg-green-500", variant: "default" as const },
  absent: { labelKey: "attendance.absent", color: "bg-red-500", variant: "destructive" as const },
  "half-day": { labelKey: "attendance.halfDay", color: "bg-orange-500", variant: "secondary" as const },
  "sick-leave": { labelKey: "attendance.sickLeave", color: "bg-blue-500", variant: "default" as const },
  "paid-leave": { labelKey: "attendance.paidLeave", color: "bg-purple-500", variant: "outline" as const },
}

type AttendanceStatus = keyof typeof attendanceStatusConfig

interface QuickAttendanceProps {
  onClose?: () => void
  targetDate?: string
}

export function QuickAttendance({ onClose, targetDate }: QuickAttendanceProps) {
  const [today, setToday] = useState(targetDate || "")
  const { toast } = useToast()
  const { t } = useLanguage()
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([])
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus | "">("")

  const { data: employees = [] } = useEmployees()
  const { data: todayAttendance = [] } = useTodayAttendance(today || undefined)
  const createAttendanceMutation = useCreateAttendance()
  const updateAttendanceMutation = useUpdateAttendance()

  // Sync date from prop or client-side today
  useEffect(() => {
    setToday(targetDate || format(new Date(), "yyyy-MM-dd"))
  }, [targetDate])

  const currentDate = useMemo(() => {
    if (!today) return ""
    const parsed = parseISO(today)
    return isValid(parsed) ? format(parsed, "MMMM dd, yyyy") : today
  }, [today])

  const todayAttendanceMap = useMemo(() => {
    return new Map(todayAttendance.map((record) => [record.employeeId, record]))
  }, [todayAttendance])

  const handleEmployeeToggle = (employeeId: string) => {
    setSelectedEmployees((prev) =>
      prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId],
    )
  }

  const handleSelectAll = () => {
    if (selectedEmployees.length === employees.length) {
      setSelectedEmployees([])
    } else {
      setSelectedEmployees(employees.map((emp) => emp.id))
    }
  }

  const handleMarkAttendance = async () => {
    if (!today || selectedEmployees.length === 0 || !attendanceStatus) {
      toast({
        title: "Missing Information",
        description: "Please select employees and attendance status",
        variant: "destructive",
      })
      return
    }

    const results = await Promise.allSettled(
      selectedEmployees.map((employeeId) => {
        const existing = todayAttendanceMap.get(employeeId)
        if (existing) {
          return updateAttendanceMutation.mutateAsync({
            id: existing.id,
            employeeId,
            status: attendanceStatus,
          })
        }
        return createAttendanceMutation.mutateAsync({
          employeeId,
          date: today,
          status: attendanceStatus,
        })
      }),
    )

    const succeeded = results.filter((r) => r.status === "fulfilled").length
    const failed = results.length - succeeded

    if (failed === 0) {
      toast({
        title: "Success",
        description: `Attendance saved for ${succeeded} employee(s)`,
      })
      setSelectedEmployees([])
      setAttendanceStatus("")
      onClose?.()
      return
    }

    toast({
      title: succeeded > 0 ? "Partial Success" : "Error",
      description:
        succeeded > 0
          ? `Saved ${succeeded} employee(s), failed ${failed}`
          : "Failed to mark attendance. Please try again.",
      variant: "destructive",
    })
  }

  const isPending = createAttendanceMutation.isPending || updateAttendanceMutation.isPending

  return (
    <Card className="relative overflow-hidden border-white/10 bg-gradient-to-b from-emerald-500/10 via-background to-background">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-emerald-500/20 blur-2xl" />
      <CardHeader className="border-b border-border/40 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 p-2">
              <Clock className="h-4 w-4 text-emerald-300" />
            </span>
            {t("dashboard.quickAttendanceTitle")} - {currentDate || t("common.loading")}
          </CardTitle>
          <input
            type="date"
            value={today}
            onChange={(e) => setToday(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            aria-label={t("dashboard.attendanceDate")}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-5">
        {/* Employee Selection */}
        <div className="rounded-xl border border-border/50 bg-background/40 p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">{t("attendance.selectEmployees")}</h4>
            <Button variant="outline" size="sm" className="rounded-full" onClick={handleSelectAll}>
              {selectedEmployees.length === employees.length && employees.length > 0 ? t("attendance.deselectAll") : t("attendance.selectAll")}
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
            {employees.map((employee) => {
              const existingRecord = todayAttendanceMap.get(employee.id)
              const existingConfig = existingRecord
                ? attendanceStatusConfig[existingRecord.status as AttendanceStatus]
                : null

              return (
                <div
                  key={employee.id}
                  className={`
                    flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-all
                    ${selectedEmployees.includes(employee.id) ? "bg-emerald-500/15 border-emerald-400/50 shadow-sm" : "hover:bg-muted/50"}
                  `}
                  onClick={() => handleEmployeeToggle(employee.id)}
                >
                  <div
                    className={`
                      w-4 h-4 rounded border-2 flex items-center justify-center shrink-0
                      ${selectedEmployees.includes(employee.id) ? "bg-primary border-primary" : "border-muted-foreground"}
                    `}
                  >
                    {selectedEmployees.includes(employee.id) && <div className="w-2 h-2 bg-white rounded-sm" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{employee.name}</p>
                    <p className="text-sm text-muted-foreground truncate">{employee.role}</p>
                  </div>
                  {existingConfig && (
                    <Badge variant={existingConfig.variant} className="shrink-0 text-[10px]">
                      {t(existingConfig.labelKey)}
                    </Badge>
                  )}
                </div>
              )
            })}
          </div>
          {selectedEmployees.length > 0 && (
            <div className="mt-2">
              <Badge variant="outline">{selectedEmployees.length} {t("attendance.selectedCount")}</Badge>
            </div>
          )}
        </div>

        {/* Attendance Status Selection */}
        <div className="rounded-xl border border-border/50 bg-background/40 p-4">
          <h4 className="font-medium mb-4">{t("attendance.statusTitle")}</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2">
            {Object.entries(attendanceStatusConfig).map(([status, config]) => (
              <Button
                key={status}
                variant={attendanceStatus === status ? "default" : "outline"}
                className="h-auto min-h-20 rounded-xl p-3 flex flex-col gap-2"
                onClick={() => setAttendanceStatus(status as AttendanceStatus)}
              >
                <div className={`w-4 h-4 rounded-full ${config.color}`} />
                <span className="text-sm">{t(config.labelKey)}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => {
              setSelectedEmployees([])
              setAttendanceStatus("")
            }}
          >
            {t("attendance.clear")}
          </Button>
          <Button
            className="w-full sm:w-auto"
            onClick={handleMarkAttendance}
            disabled={selectedEmployees.length === 0 || !attendanceStatus || isPending}
          >
            {isPending ? t("attendance.marking") : t("attendance.markAttendance")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
