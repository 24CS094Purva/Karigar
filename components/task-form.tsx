"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { format, isValid, parseISO } from "date-fns"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/components/language-provider"
import { useEmployees, useCreateTask, useUpdateTask } from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"
import type { Task } from "@/lib/types"

interface TaskFormProps {
  task?: Task | null
  onClose: () => void
}

function parseDeadline(value?: string): Date | undefined {
  if (!value) return undefined
  const parsed = parseISO(value)
  return isValid(parsed) ? parsed : undefined
}

export function TaskForm({ task, onClose }: TaskFormProps) {
  const [title, setTitle] = useState(task?.title || "")
  const [description, setDescription] = useState(task?.description || "")
  const [assignedTo, setAssignedTo] = useState(task?.employeeId || "")
  const [priority, setPriority] = useState<"low" | "medium" | "high">(task?.priority || "medium")
  const [deadline, setDeadline] = useState<Date | undefined>(() => parseDeadline(task?.deadline))

  useEffect(() => {
    setTitle(task?.title || "")
    setDescription(task?.description || "")
    setAssignedTo(task?.employeeId || "")
    setPriority(task?.priority || "medium")
    setDeadline(parseDeadline(task?.deadline))
  }, [task])

  const { t } = useLanguage()
  const { toast } = useToast()
  const { data: employees = [] } = useEmployees()
  const createTaskMutation = useCreateTask()
  const updateTaskMutation = useUpdateTask()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim() || !assignedTo || !deadline) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      })
      return
    }

    try {
      const taskData = {
        title: title.trim(),
        description: description.trim(),
        employeeId: assignedTo,
        priority,
        deadline: format(deadline, "yyyy-MM-dd"),
        isCompleted: task?.isCompleted || false,
      }

      if (task) {
        await updateTaskMutation.mutateAsync({ id: task.id, ...taskData })
        toast({
          title: "Success",
          description: "Task updated successfully.",
        })
      } else {
        await createTaskMutation.mutateAsync(taskData)
        toast({
          title: "Success",
          description: "Task created successfully.",
        })
      }

      onClose()
    } catch (error) {
      console.error("Task creation error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save task. Please try again.",
        variant: "destructive",
      })
    }
  }

  const isLoading = createTaskMutation.isPending || updateTaskMutation.isPending

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">{t("tasks.title")} *</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("tasks.taskTitle")}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">{t("tasks.description")}</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("tasks.description")}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("tasks.assignedTo")} *</Label>
          <Select value={assignedTo} onValueChange={setAssignedTo}>
            <SelectTrigger>
              <SelectValue placeholder={t("tasks.selectEmployee")} />
            </SelectTrigger>
            <SelectContent>
              {employees.map((employee) => (
                <SelectItem key={employee.id} value={employee.id}>
                  {employee.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("tasks.priority")}</Label>
          <Select value={priority} onValueChange={(value: "low" | "medium" | "high") => setPriority(value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">{t("tasks.low")}</SelectItem>
              <SelectItem value="medium">{t("tasks.medium")}</SelectItem>
              <SelectItem value="high">{t("tasks.high")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t("tasks.deadline")} *</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn("w-full justify-start text-left font-normal", !deadline && "text-muted-foreground")}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {deadline ? format(deadline, "PPP") : t("tasks.pickDate")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar mode="single" selected={deadline} onSelect={setDeadline} initialFocus />
          </PopoverContent>
        </Popover>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? t("common.saving") : task ? t("common.update") : t("common.create")}
        </Button>
      </div>
    </form>
  )
}
