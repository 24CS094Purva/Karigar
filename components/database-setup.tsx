"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Database,
  CheckCircle,
  AlertCircle,
  Download,
  RefreshCcw,
  ArrowLeft,
  ShieldCheck,
  FileSpreadsheet,
} from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { useLanguage } from "@/components/language-provider"

interface DatabaseSetupProps {
  onSetupComplete?: () => void
}

interface DatabaseStats {
  employees: number
  attendance: number
  credits: number
  tasks: number
  history: number
}

interface DatabaseInfo {
  database: string
  readyState: string
  status: string
  stats: DatabaseStats
}

export default function DatabaseSetup({ onSetupComplete }: DatabaseSetupProps) {
  const { t } = useLanguage()
  const [info, setInfo] = useState<DatabaseInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingInfo, setIsFetchingInfo] = useState(true)
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle")
  const [message, setMessage] = useState("")

  const fetchDatabaseInfo = useCallback(async () => {
    setIsFetchingInfo(true)
    try {
      const response = await fetch("/api/database/info", { cache: "no-store" })
      const data = await response.json()
      if (response.ok && data.success && data.data) {
        setInfo(data.data)
      } else {
        setStatus("error")
        setMessage(data?.error || t("db.accessError"))
      }
    } catch {
      setStatus("error")
      setMessage(t("db.accessError"))
    } finally {
      setIsFetchingInfo(false)
    }
  }, [t])

  useEffect(() => {
    fetchDatabaseInfo()
  }, [fetchDatabaseInfo])

  const handleVerifyConnection = async () => {
    setIsLoading(true)
    setStatus("idle")
    setMessage("")

    try {
      const response = await fetch("/api/database/setup", { method: "POST" })
      const data = await response.json()

      if (response.ok && data.success) {
        setStatus("success")
        setMessage(data.data.message)
        await fetchDatabaseInfo()
      } else {
        setStatus("error")
        setMessage(data.error || t("db.accessError"))
      }
    } catch {
      setStatus("error")
      setMessage(t("db.accessError"))
    } finally {
      setIsLoading(false)
    }
  }

  const handleExportDownload = async (format: "json" | "csv") => {
    setIsLoading(true)
    setStatus("idle")
    setMessage("")

    try {
      const response = await fetch("/api/user/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        setStatus("error")
        setMessage(err.error || "Export failed")
        return
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const anchor = document.createElement("a")
      const disposition = response.headers.get("Content-Disposition")
      const filenameMatch = disposition?.match(/filename="([^"]+)"/)
      anchor.href = url
      anchor.download = filenameMatch?.[1] || `karigar-backup.${format}`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.URL.revokeObjectURL(url)

      setStatus("success")
      setMessage(`Exported ${format.toUpperCase()} backup successfully.`)
    } catch {
      setStatus("error")
      setMessage("Failed to export workspace data.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleBackupCheck = async () => {
    setIsLoading(true)
    setStatus("idle")
    setMessage("")
    try {
      const response = await fetch("/api/database/backup", { method: "POST" })
      const data = await response.json()

      if (response.ok && data.success) {
        setStatus("success")
        setMessage(data.data.message)
      } else {
        setStatus("error")
        setMessage(data.error || "Backup check failed")
      }
    } catch {
      setStatus("error")
      setMessage("Failed to check backup status")
    } finally {
      setIsLoading(false)
    }
  }

  const isConnected = info?.status === "connected"

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="rounded-2xl border border-border/60 bg-gradient-to-r from-sky-50 via-white to-lime-50 p-5 shadow-sm dark:from-sky-950/30 dark:via-slate-900 dark:to-lime-950/20">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("db.eyebrow")}</p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">{t("db.title")}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t("db.subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t("db.backToDashboard")}
              </Button>
            </Link>
            <Button variant="outline" onClick={fetchDatabaseInfo} disabled={isLoading || isFetchingInfo}>
              <RefreshCcw className="h-4 w-4 mr-2" />
              {t("db.refresh")}
            </Button>
          </div>
        </div>
      </div>

      {/* Current Database Status */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Database className="h-5 w-5 text-sky-500" />
              {t("db.connectionStatus")}
            </span>
            {info && (
              <Badge variant={isConnected ? "default" : "destructive"}>
                {isConnected ? t("db.connected") : t("db.disconnected")}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <span className="text-muted-foreground">{t("db.engine")}</span>
              <Badge variant="outline" className="font-mono text-xs">
                {info?.database || "MongoDB"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <span className="text-muted-foreground">{t("db.state")}</span>
              <Badge variant="outline" className="font-mono text-xs capitalize">
                {info?.readyState || "..."}
              </Badge>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium mb-3">{t("db.workspaceRecords")}</p>
            {isFetchingInfo && !info?.stats ? (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={`db-stats-skeleton-${idx}`} className="rounded-lg border bg-muted/50 p-3">
                    <Skeleton className="h-8 w-12 mx-auto" />
                    <Skeleton className="h-3 w-20 mx-auto mt-2" />
                  </div>
                ))}
              </div>
            ) : info?.stats ? (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="text-center p-3 rounded-lg border bg-muted/40">
                  <div className="text-2xl font-bold text-blue-500">{info.stats.employees}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t("db.employees")}</div>
                </div>
                <div className="text-center p-3 rounded-lg border bg-muted/40">
                  <div className="text-2xl font-bold text-green-500">{info.stats.attendance}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t("db.attendance")}</div>
                </div>
                <div className="text-center p-3 rounded-lg border bg-muted/40">
                  <div className="text-2xl font-bold text-orange-500">{info.stats.credits}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t("db.credits")}</div>
                </div>
                <div className="text-center p-3 rounded-lg border bg-muted/40">
                  <div className="text-2xl font-bold text-purple-500">{info.stats.tasks}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t("db.tasks")}</div>
                </div>
                <div className="text-center p-3 rounded-lg border bg-muted/40 col-span-2 md:col-span-1">
                  <div className="text-2xl font-bold text-cyan-500">{info.stats.history}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t("db.history")}</div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="pt-2">
            <Button onClick={handleVerifyConnection} disabled={isLoading} variant="outline">
              <ShieldCheck className="h-4 w-4 mr-2" />
              {isLoading ? t("db.verifying") : t("db.verifyConnection")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data Backup & Export */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            {t("db.backupTitle")}
          </CardTitle>
          <CardDescription>{t("db.backupDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button onClick={() => handleExportDownload("json")} disabled={isLoading}>
              <Download className="h-4 w-4 mr-2" />
              {t("db.downloadJson")}
            </Button>
            <Button onClick={() => handleExportDownload("csv")} disabled={isLoading} variant="outline">
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              {t("db.downloadCsv")}
            </Button>
            <Button onClick={handleBackupCheck} disabled={isLoading} variant="outline">
              <ShieldCheck className="h-4 w-4 mr-2" />
              {t("db.checkCloudBackup")}
            </Button>
          </div>

          {status !== "idle" && (
            <Alert className={status === "success" ? "border-green-500/40 bg-green-500/10" : "border-red-500/40 bg-red-500/10"}>
              {status === "success" ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-500" />
              )}
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Separator />

      <div className="text-center">
        <Button onClick={onSetupComplete} size="lg" className="w-full sm:w-auto">
          {t("db.continue")}
        </Button>
      </div>
    </div>
  )
}
