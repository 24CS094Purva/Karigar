"use client"

import type React from "react"
import Image from "next/image"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/components/language-provider"
import { useSettings, useUpdateSettings } from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"
import { Building2, Sparkles } from "lucide-react"
import { BrandMark } from "@/components/brand-mark"

interface SettingsFormProps {
  onClose: () => void
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

export function SettingsForm({ onClose }: SettingsFormProps) {
  const { t } = useLanguage()
  const { toast } = useToast()
  const { data: settings } = useSettings()
  const updateSettingsMutation = useUpdateSettings()

  const [formData, setFormData] = useState({
    organizationName: settings?.organizationName || "",
    companyLogoUrl: settings?.companyLogoUrl || "",
    companyLogoFile: null as File | null,
    leaveDeductionType: settings?.leaveDeduction.type || "percentage",
    leaveDeductionValue: settings?.leaveDeduction.value || 10,
    workingHoursStart: settings?.workingHours?.start || "09:00",
    workingHoursEnd: settings?.workingHours?.end || "17:00",
    weekendDays: (settings?.weekendDays || ["saturday", "sunday"]).map((d) => d.toLowerCase()),
    autoMarkAbsent: settings?.autoMarkAbsent || false,
    emailNotifications: settings?.emailNotifications || false,
    backupFrequency: settings?.backupFrequency || "daily",
    companyAddress: settings?.companyAddress || "",
    companyPhone: settings?.companyPhone || "",
    companyEmail: settings?.companyEmail || "",
  })

  useEffect(() => {
    if (!settings) return
    setFormData((prev) => ({
      ...prev,
      organizationName: settings.organizationName || "",
      companyLogoUrl: settings.companyLogoUrl || "",
      leaveDeductionType: settings.leaveDeduction?.type || "percentage",
      leaveDeductionValue: settings.leaveDeduction?.value ?? 10,
      workingHoursStart: settings.workingHours?.start || "09:00",
      workingHoursEnd: settings.workingHours?.end || "17:00",
      weekendDays: (settings.weekendDays || ["saturday", "sunday"]).map((d) => d.toLowerCase()),
      autoMarkAbsent: settings.autoMarkAbsent || false,
      emailNotifications: settings.emailNotifications || false,
      backupFrequency: settings.backupFrequency || "daily",
      companyAddress: settings.companyAddress || "",
      companyPhone: settings.companyPhone || "",
      companyEmail: settings.companyEmail || "",
    }))
  }, [settings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      await updateSettingsMutation.mutateAsync({
        organizationName: formData.organizationName.trim() || undefined,
        companyLogoUrl: formData.companyLogoUrl.trim(),
        leaveDeduction: {
          type: formData.leaveDeductionType as "percentage" | "fixed",
          value: Number.isFinite(formData.leaveDeductionValue) ? Math.max(0, formData.leaveDeductionValue) : 0,
        },
        workingHours: {
          start: formData.workingHoursStart,
          end: formData.workingHoursEnd,
        },
        weekendDays: formData.weekendDays,
        autoMarkAbsent: formData.autoMarkAbsent,
        emailNotifications: formData.emailNotifications,
        backupFrequency: formData.backupFrequency,
        companyAddress: formData.companyAddress.trim(),
        companyPhone: formData.companyPhone.trim(),
        companyEmail: formData.companyEmail.trim(),
      })
      toast({
        title: t("common.success"),
        description: t("common.save"),
      })
      onClose()
    } catch (error) {
      toast({
        title: t("common.error"),
        description: error instanceof Error ? error.message : "Failed to update settings",
        variant: "destructive",
      })
    }
  }

  const handleWeekendDayToggle = (day: string) => {
    setFormData((prev) => ({
      ...prev,
      weekendDays: prev.weekendDays.includes(day)
        ? prev.weekendDays.filter((d) => d !== day)
        : [...prev.weekendDays, day],
    }))
  }

  const isLoading = updateSettingsMutation.isPending

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card className="border-border/60 bg-gradient-to-r from-amber-50 via-white to-rose-50 shadow-sm dark:from-amber-950/20 dark:via-slate-900 dark:to-rose-950/20">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-border/60 bg-background p-2">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="mb-1">
                <BrandMark
                  size="xs"
                  showName
                  nameClassName="text-xs uppercase tracking-wider text-muted-foreground font-semibold"
                  name="Karigar"
                />
              </div>
              <h3 className="text-base font-semibold">{t("settings.brandTitle")}</h3>
              <p className="text-sm text-muted-foreground">{t("settings.brandDesc")}</p>
            </div>
          </div>
          <Badge variant="outline" className="w-fit">
            <Sparkles className="mr-1 h-3.5 w-3.5" />
            {t("settings.brandedBadge")}
          </Badge>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>{t("settings.orgSettings")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="organizationName">{t("settings.orgName")}</Label>
            <Input
              id="organizationName"
              value={formData.organizationName}
              onChange={(e) => setFormData((prev) => ({ ...prev, organizationName: e.target.value }))}
              placeholder={t("settings.orgName")}
            />
          </div>

          <div className="space-y-3">
            <Label>{t("settings.companyLogo")}</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="companyLogoUrl" className="text-sm">{t("settings.logoUrl")}</Label>
                <Input
                  id="companyLogoUrl"
                  type="url"
                  value={formData.companyLogoUrl}
                  onChange={(e) => setFormData((prev) => ({ ...prev, companyLogoUrl: e.target.value }))}
                  placeholder="https://example.com/logo.png"
                />
                <p className="text-xs text-muted-foreground">{t("settings.logoUrlHint")}</p>
              </div>
              
              {isValidHttpUrl(formData.companyLogoUrl.trim()) && (
                <div className="flex items-center justify-center border rounded-lg p-4 bg-muted/50">
                  <div className="relative h-20 w-20">
                    <Image
                      src={formData.companyLogoUrl}
                      alt="Company Logo Preview"
                      fill
                      className="object-contain"
                      onError={() => {
                        toast({
                          title: "Error",
                          description: "Failed to load image from URL",
                          variant: "destructive",
                        })
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyEmail">{t("settings.companyEmail")}</Label>
              <Input
                id="companyEmail"
                type="email"
                value={formData.companyEmail}
                onChange={(e) => setFormData((prev) => ({ ...prev, companyEmail: e.target.value }))}
                placeholder="company@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="companyPhone">{t("settings.companyPhone")}</Label>
              <Input
                id="companyPhone"
                value={formData.companyPhone}
                onChange={(e) => setFormData((prev) => ({ ...prev, companyPhone: e.target.value }))}
                placeholder="+1 (555) 123-4567"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="companyAddress">{t("settings.companyAddress")}</Label>
            <Textarea
              id="companyAddress"
              value={formData.companyAddress}
              onChange={(e) => setFormData((prev) => ({ ...prev, companyAddress: e.target.value }))}
              placeholder={t("settings.companyAddress")}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>{t("settings.workingHours")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="workingHoursStart">{t("settings.startTime")}</Label>
              <Input
                id="workingHoursStart"
                type="time"
                value={formData.workingHoursStart}
                onChange={(e) => setFormData((prev) => ({ ...prev, workingHoursStart: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workingHoursEnd">{t("settings.endTime")}</Label>
              <Input
                id="workingHoursEnd"
                type="time"
                value={formData.workingHoursEnd}
                onChange={(e) => setFormData((prev) => ({ ...prev, workingHoursEnd: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("settings.weekendDays")}</Label>
            <div className="grid grid-cols-4 gap-2">
              {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => (
                <div key={day} className="flex items-center space-x-2">
                  <Switch
                    id={day}
                    checked={formData.weekendDays.includes(day)}
                    onCheckedChange={() => handleWeekendDayToggle(day)}
                  />
                  <Label htmlFor={day} className="text-sm capitalize">
                    {day.slice(0, 3)}
                  </Label>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>{t("settings.leaveDeduction")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="deductionType">{t("settings.deductionType")}</Label>
            <Select
              value={formData.leaveDeductionType}
              onValueChange={(value: "percentage" | "fixed") =>
                setFormData((prev) => ({ ...prev, leaveDeductionType: value }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">{t("settings.percentage")}</SelectItem>
                <SelectItem value="fixed">{t("settings.fixedAmount")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="deductionValue">
              {t("settings.deductionValue")} {formData.leaveDeductionType === "percentage" ? "(%)" : "(₹)"}
            </Label>
            <Input
              id="deductionValue"
              type="number"
              value={formData.leaveDeductionValue}
              onChange={(e) => setFormData((prev) => ({ ...prev, leaveDeductionValue: Number(e.target.value) }))}
              placeholder={formData.leaveDeductionType === "percentage" ? "10" : "1000"}
            />
            <p className="text-sm text-muted-foreground">
              {formData.leaveDeductionType === "percentage"
                ? t("settings.percentageHint")
                : t("settings.fixedHint")}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>{t("settings.automationTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="autoMarkAbsent">{t("settings.autoMarkAbsent")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("settings.autoMarkAbsentDesc")}
              </p>
            </div>
            <Switch
              id="autoMarkAbsent"
              checked={formData.autoMarkAbsent}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, autoMarkAbsent: checked }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="emailNotifications">{t("settings.emailNotifications")}</Label>
              <p className="text-sm text-muted-foreground">{t("settings.emailNotificationsDesc")}</p>
            </div>
            <Switch
              id="emailNotifications"
              checked={formData.emailNotifications}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, emailNotifications: checked }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="backupFrequency">{t("settings.backupFrequency")}</Label>
            <Select
              value={formData.backupFrequency}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, backupFrequency: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hourly">{t("settings.hourly")}</SelectItem>
                <SelectItem value="daily">{t("settings.daily")}</SelectItem>
                <SelectItem value="weekly">{t("settings.weekly")}</SelectItem>
                <SelectItem value="monthly">{t("settings.monthly")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? t("common.loading") : t("common.save")}
        </Button>
      </div>
    </form>
  )
}
