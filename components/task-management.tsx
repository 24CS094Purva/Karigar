"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Search, Edit, Trash2, CheckCircle, Clock, AlertTriangle, Calendar, User, Filter } from "lucide-react"
import { format, isAfter, isBefore, addDays, formatDistanceToNowStrict, parseISO, startOfDay, isValid } from "date-fns"
import { useTasks, useEmployees, useUpdateTask, useDeleteTask } from "@/hooks/use-api"
import { TaskForm } from "@/components/task-form"
import { useToast } from "@/hooks/use-toast"
import { useLanguage } from "@/components/language-provider"
import type { Task } from "@/lib/types"
import { Skeleton } from "@/components/ui/skeleton"

export function TaskManagement() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterEmployee, setFilterEmployee] = useState<string>("all")
  const [filterPriority, setFilterPriority] = useState<string>("all")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [currentDate, setCurrentDate] = useState<Date | null>(null)

  // Set current date on client-side only to avoid hydration issues
  useEffect(() => {
    setCurrentDate(new Date())
  }, [])

  const { toast } = useToast()
  const { t } = useLanguage()
  const { data: tasks = [], isLoading } = useTasks()
  const { data: employees = [] } = useEmployees()
  const updateTaskMutation = useUpdateTask()
  const deleteTaskMutation = useDeleteTask()

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesEmployee = filterEmployee === "all" || task.employeeId === filterEmployee
    const matchesPriority = filterPriority === "all" || task.priority === filterPriority
    const matchesStatus = filterStatus === "all" || (task.isCompleted ? "completed" : "pending") === filterStatus

    return matchesSearch && matchesEmployee && matchesPriority && matchesStatus
  })

  // Group tasks by status - only filter if currentDate is available
  const pendingTasks = filteredTasks.filter((task) => !task.isCompleted)
  const completedTasks = filteredTasks.filter((task) => task.isCompleted)
  
  const todayStart = startOfDay(currentDate || new Date())

  const overdueTasks = currentDate
    ? pendingTasks.filter((task) => {
        const parsed = parseISO(task.deadline)
        return isValid(parsed) && isBefore(startOfDay(parsed), todayStart)
      })
    : []

  const dueSoonTasks = currentDate
    ? pendingTasks.filter((task) => {
        const parsed = parseISO(task.deadline)
        if (!isValid(parsed)) return false
        const deadlineDay = startOfDay(parsed)
        const threeDaysFromNow = addDays(todayStart, 3)
        return !isBefore(deadlineDay, todayStart) && !isAfter(deadlineDay, threeDaysFromNow)
      })
    : []

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find((emp) => emp.id === employeeId)
    return employee?.name || "Unknown"
  }

  const getEmployeeAvatar = (employeeId: string) => {
    const employee = employees.find((emp) => emp.id === employeeId)
    return employee?.profilePhoto || `/placeholder.svg?height=32&width=32&query=${employee?.name || "User"}`
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "destructive"
      case "medium":
        return "default"
      case "low":
        return "secondary"
      default:
        return "secondary"
    }
  }

  const getStatusIcon = (task: Task) => {
    if (task.isCompleted) {
      return <CheckCircle className="h-4 w-4 text-green-500" />
    }
    if (currentDate) {
      const parsed = parseISO(task.deadline)
      if (isValid(parsed) && isBefore(startOfDay(parsed), startOfDay(currentDate))) {
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      }
    }
    return <Clock className="h-4 w-4 text-yellow-500" />
  }

  const handleToggleComplete = async (task: Task) => {
    try {
      await updateTaskMutation.mutateAsync({
        id: task.id,
        isCompleted: !task.isCompleted,
      })
      toast({
        title: "Success",
        description: `Task ${task.isCompleted ? "reopened" : "completed"} successfully.`,
      })
    } catch {
      toast({
        title: "Error",
        description: "Failed to update task status.",
        variant: "destructive",
      })
    }
  }

  const handleEditTask = (task: Task) => {
    setEditingTask(task)
    setIsTaskFormOpen(true)
  }

  const handleDeleteTask = async (task: Task) => {
    if (confirm(`Are you sure you want to delete "${task.title}"?`)) {
      try {
        await deleteTaskMutation.mutateAsync({ id: task.id, employeeId: task.employeeId })
        toast({
          title: "Success",
          description: "Task deleted successfully.",
        })
      } catch {
        toast({
          title: "Error",
          description: "Failed to delete task.",
          variant: "destructive",
        })
      }
    }
  }

  const handleAddTask = () => {
    setEditingTask(null)
    setIsTaskFormOpen(true)
  }

  if (isLoading || !currentDate) {
    return (
      <div className="container mx-auto px-4 py-6 space-y-4">
        <Card className="border-border/60 shadow-sm">
          <CardContent className="space-y-3 p-5">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-80" />
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card key={`task-skeleton-${idx}`} className="border-border/60 shadow-sm">
              <CardContent className="space-y-2 p-4">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="border-border/60 shadow-sm">
          <CardContent className="space-y-3 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-r from-cyan-50 via-white to-amber-50 p-5 shadow-sm dark:from-cyan-950/30 dark:via-slate-900 dark:to-amber-950/20">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("tasks.liveBoard")}</p>
            <h1 className="text-3xl font-bold">{t("tasks.management")}</h1>
            <p className="text-muted-foreground">{t("tasks.liveSubtitle")}</p>
          </div>
          <Badge variant="outline" className="w-fit">{t("tasks.openTasks")}: {pendingTasks.length}</Badge>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{t("tasks.operations")}</h2>
          <p className="text-sm text-muted-foreground">{t("tasks.operationsDesc")}</p>
        </div>
        <Dialog open={isTaskFormOpen} onOpenChange={setIsTaskFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAddTask}>
              <Plus className="h-4 w-4 mr-2" />
              {t("tasks.add")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingTask ? t("tasks.editTask") : t("tasks.addNewTask")}</DialogTitle>
              <DialogDescription>
                {editingTask ? t("tasks.editTaskDesc") : t("tasks.addTaskDesc")}
              </DialogDescription>
            </DialogHeader>
            <TaskForm
              task={editingTask}
              onClose={() => {
                setIsTaskFormOpen(false)
                setEditingTask(null)
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("tasks.totalTasks")}</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tasks.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">{t("tasks.allRecordsDb")}</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("tasks.pending")}</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingTasks.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">{t("tasks.awaitingCompletion")}</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("dashboard.overdue")}</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overdueTasks.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">{t("tasks.needAttention")}</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("tasks.dueSoon")}</CardTitle>
            <Calendar className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dueSoonTasks.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">{t("tasks.upcoming3Days")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            {t("tasks.filters")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("tasks.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>

            <Select value={filterEmployee} onValueChange={setFilterEmployee}>
              <SelectTrigger>
                <SelectValue placeholder={t("credits.allEmployees")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("credits.allEmployees")}</SelectItem>
                {employees.map((employee) => (
                  <SelectItem key={employee.id} value={employee.id}>
                    {employee.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger>
                <SelectValue placeholder={t("tasks.allPriorities")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("tasks.allPriorities")}</SelectItem>
                <SelectItem value="high">{t("tasks.high")}</SelectItem>
                <SelectItem value="medium">{t("tasks.medium")}</SelectItem>
                <SelectItem value="low">{t("tasks.low")}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder={t("tasks.allStatus")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("tasks.allStatus")}</SelectItem>
                <SelectItem value="pending">{t("tasks.pending")}</SelectItem>
                <SelectItem value="completed">{t("tasks.completed")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Task Lists */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="w-full overflow-x-auto justify-start">
          <TabsTrigger value="all">{t("tasks.allTasks")} ({filteredTasks.length})</TabsTrigger>
          <TabsTrigger value="pending">{t("tasks.pending")} ({pendingTasks.length})</TabsTrigger>
          <TabsTrigger value="overdue">{t("dashboard.overdue")} ({overdueTasks.length})</TabsTrigger>
          <TabsTrigger value="completed">{t("tasks.completed")} ({completedTasks.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <TaskList
            tasks={filteredTasks}
            onToggleComplete={handleToggleComplete}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            getEmployeeName={getEmployeeName}
            getEmployeeAvatar={getEmployeeAvatar}
            getPriorityColor={getPriorityColor}
            getStatusIcon={getStatusIcon}
          />
        </TabsContent>

        <TabsContent value="pending">
          <TaskList
            tasks={pendingTasks}
            onToggleComplete={handleToggleComplete}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            getEmployeeName={getEmployeeName}
            getEmployeeAvatar={getEmployeeAvatar}
            getPriorityColor={getPriorityColor}
            getStatusIcon={getStatusIcon}
          />
        </TabsContent>

        <TabsContent value="overdue">
          <TaskList
            tasks={overdueTasks}
            onToggleComplete={handleToggleComplete}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            getEmployeeName={getEmployeeName}
            getEmployeeAvatar={getEmployeeAvatar}
            getPriorityColor={getPriorityColor}
            getStatusIcon={getStatusIcon}
          />
        </TabsContent>

        <TabsContent value="completed">
          <TaskList
            tasks={completedTasks}
            onToggleComplete={handleToggleComplete}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            getEmployeeName={getEmployeeName}
            getEmployeeAvatar={getEmployeeAvatar}
            getPriorityColor={getPriorityColor}
            getStatusIcon={getStatusIcon}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface TaskListProps {
  tasks: Task[]
  onToggleComplete: (task: Task) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  getEmployeeName: (id: string) => string
  getEmployeeAvatar: (id: string) => string
  getPriorityColor: (priority: string) => "destructive" | "default" | "secondary"
  getStatusIcon: (task: Task) => React.ReactNode
}

function TaskList({
  tasks,
  onToggleComplete,
  onEdit,
  onDelete,
  getEmployeeName,
  getEmployeeAvatar,
  getPriorityColor,
  getStatusIcon,
}: TaskListProps) {
  const { t } = useLanguage()
  if (tasks.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">
            <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t("tasks.noTasksFound")}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {tasks.map((task) => (
        <Card key={task.id} className="border-border/60 shadow-sm transition-shadow hover:shadow-md">
          <CardContent className="p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  {getStatusIcon(task)}
                  <h3 className="font-semibold text-lg">{task.title}</h3>
                  <Badge variant={getPriorityColor(task.priority)}>{t(`tasks.${task.priority}`)}</Badge>
                  <Badge variant={task.isCompleted ? "default" : "secondary"}>
                    {task.isCompleted ? t("tasks.completed") : t("tasks.pending")}
                  </Badge>
                </div>

                {task.description && <p className="text-muted-foreground mb-3">{task.description}</p>}

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={getEmployeeAvatar(task.employeeId) || "/placeholder.svg"} />
                      <AvatarFallback className="text-xs">
                        {getEmployeeName(task.employeeId)
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <span>{getEmployeeName(task.employeeId)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>{t("dashboard.due")}: {format(new Date(task.deadline), "MMM dd, yyyy")}</span>
                    <span className="text-xs">({formatDistanceToNowStrict(new Date(task.deadline), { addSuffix: true })})</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 lg:ml-4 lg:justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onToggleComplete(task)}
                  className={task.isCompleted ? "bg-green-50 border-green-200" : ""}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  {task.isCompleted ? t("tasks.reopen") : t("tasks.complete")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => onEdit(task)}>
                  <Edit className="h-4 w-4 mr-1" />
                  {t("common.edit")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => onDelete(task)}>
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
