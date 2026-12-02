"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { CreditCard } from "lucide-react"
import { useEmployees, useCreateCredit } from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"
import { useLanguage } from "@/components/language-provider"
import { format, addDays } from "date-fns"

interface QuickCreditProps {
  onClose?: () => void
}

export function QuickCredit({ onClose }: QuickCreditProps) {
  const { toast } = useToast()
  const { t } = useLanguage()
  const [selectedEmployee, setSelectedEmployee] = useState<string>("")
  const [amount, setAmount] = useState<number>(0)
  const [promiseDays, setPromiseDays] = useState<number>(30)
  const [today, setToday] = useState<Date | null>(null)

  // Set current date on client-side only to avoid hydration issues
  useEffect(() => {
    setToday(new Date())
  }, [])

  const { data: employees = [] } = useEmployees()
  const createCreditMutation = useCreateCredit()

  const promiseDate = today ? addDays(today, promiseDays) : null

  // Don't render until dates are set
  if (!today || !promiseDate) {
    return <div>Loading...</div>
  }

  const handleSubmit = async () => {
    if (!today || !promiseDate || !selectedEmployee || amount <= 0) {
      toast({
        title: "Missing Information",
        description: "Please select an employee and enter a valid amount",
        variant: "destructive",
      })
      return
    }

    try {
      await createCreditMutation.mutateAsync({
        employeeId: selectedEmployee,
        amount,
        dateTaken: format(today, "yyyy-MM-dd"),
        promiseReturnDate: format(promiseDate, "yyyy-MM-dd"),
        isPaid: false,
      })

      toast({
        title: "Success",
        description: "Credit record created successfully",
      })

      // Reset form
      setSelectedEmployee("")
      setAmount(0)
      setPromiseDays(30)
      onClose?.()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create credit record",
        variant: "destructive",
      })
    }
  }

  const selectedEmployeeData = employees.find((emp) => emp.id === selectedEmployee)

  return (
    <Card className="relative overflow-hidden border-white/10 bg-gradient-to-b from-rose-500/10 via-background to-background">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-rose-500/20 blur-2xl" />
      <CardHeader className="border-b border-border/40 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <span className="rounded-full border border-rose-400/30 bg-rose-500/15 p-2">
            <CreditCard className="h-4 w-4 text-rose-300" />
          </span>
          {t("dashboard.quickCreditTitle")} - {format(today, "MMMM dd, yyyy")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-5">
        {/* Employee Selection */}
        <div className="space-y-2 rounded-xl border border-border/50 bg-background/40 p-4">
          <Label>{t("credits.selectEmployeeLabel")}</Label>
          <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
            <SelectTrigger>
              <SelectValue placeholder={t("credits.chooseEmployee")} />
            </SelectTrigger>
            <SelectContent>
              {employees.map((employee) => (
                <SelectItem key={employee.id} value={employee.id}>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage
                        src={employee.profilePhoto || `/placeholder.svg?height=24&width=24&query=${employee.name}`}
                      />
                      <AvatarFallback className="text-xs">
                        {employee.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <span>
                      {employee.name} - {employee.role}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Selected Employee Info */}
        {selectedEmployeeData && (
          <Card className="border-rose-400/30 bg-rose-500/10">
            <CardContent className="pt-4">
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage
                    src={
                      selectedEmployeeData.profilePhoto ||
                      `/placeholder.svg?height=40&width=40&query=${selectedEmployeeData.name || "/placeholder.svg"}`
                    }
                  />
                  <AvatarFallback>
                    {selectedEmployeeData.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-medium">{selectedEmployeeData.name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedEmployeeData.role}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("employee.baseSalary")}: ₹{selectedEmployeeData.salary.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Credit Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border/50 bg-background/40 p-4">
          <div className="space-y-2">
            <Label htmlFor="amount">{t("credits.creditAmount")}</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="promiseDays">{t("credits.promiseDays")}</Label>
            <Select value={promiseDays.toString()} onValueChange={(value) => setPromiseDays(Number(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 {t("credits.days")}</SelectItem>
                <SelectItem value="15">15 {t("credits.days")}</SelectItem>
                <SelectItem value="30">30 {t("credits.days")}</SelectItem>
                <SelectItem value="60">60 {t("credits.days")}</SelectItem>
                <SelectItem value="90">90 {t("credits.days")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => {
              setSelectedEmployee("")
              setAmount(0)
              setPromiseDays(30)
            }}
          >
            {t("attendance.clear")}
          </Button>
          <Button className="w-full sm:w-auto" onClick={handleSubmit} disabled={!selectedEmployee || amount <= 0 || createCreditMutation.isPending}>
            {createCreditMutation.isPending ? t("credits.creating") : t("credits.add")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
