"use client"

import {
  CheckSquare,
  BookOpen,
  Calendar,
  StickyNote,
  TrendingUp,
  Clock,
} from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { useTasks } from "@/hooks/use-tasks"
import { useSubjects } from "@/hooks/use-subjects"
import { useSchedule } from "@/hooks/use-schedule"
import { useNotes } from "@/hooks/use-notes"
import { useAuth } from "@/contexts/auth-context"
import { Skeleton } from "@/components/ui/skeleton"

interface DashboardProps {
  onNavigate: (view: "dashboard" | "tasks" | "planner" | "schedule" | "notes") => void
}

const DAYS = ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"]

export function Dashboard({ onNavigate }: DashboardProps) {
  const { user } = useAuth()
  const { tasks, loading: tasksLoading } = useTasks()
  const { subjects, loading: subjectsLoading } = useSubjects()
  const { entries, loading: scheduleLoading } = useSchedule()
  const { notes, loading: notesLoading } = useNotes()

  const isLoading = tasksLoading || subjectsLoading || scheduleLoading || notesLoading

  // ── Stats ─────────────────────────────────────────────────────────

  const pendingTasksCount = tasks.filter((t) => !t.completed).length
  const activeSubjectsCount = subjects.length

  const today = new Date()
  const todayDayName = DAYS[today.getDay()]
  const todayClassesCount = entries.filter((e) => e.day === todayDayName).length

  const notesCount = notes.length

  const quickStats = [
    {
      label: "Tareas Pendientes",
      value: pendingTasksCount.toString(),
      icon: CheckSquare,
      color: "bg-pastel-pink",
      textColor: "text-foreground",
      nav: "tasks" as const,
    },
    {
      label: "Materias Activas",
      value: activeSubjectsCount.toString(),
      icon: BookOpen,
      color: "bg-pastel-blue",
      textColor: "text-foreground",
      nav: "planner" as const,
    },
    {
      label: "Clases Hoy",
      value: todayClassesCount.toString(),
      icon: Calendar,
      color: "bg-pastel-green",
      textColor: "text-foreground",
      nav: "schedule" as const,
    },
    {
      label: "Notas Creadas",
      value: notesCount.toString(),
      icon: StickyNote,
      color: "bg-pastel-yellow",
      textColor: "text-foreground",
      nav: "notes" as const,
    },
  ]

  // ── Upcoming Tasks ────────────────────────────────────────────────

  const upcomingTasks = tasks
    .filter((t) => !t.completed)
    .slice(0, 3)
    .map((t) => ({
      id: t.id,
      title: t.title,
      due: t.dueDate || "Sin fecha",
      priority: t.priority,
      color: t.priority === "alta" ? "bg-pastel-pink" : t.priority === "media" ? "bg-pastel-yellow" : "bg-pastel-green",
    }))

  // ── Today's Schedule ──────────────────────────────────────────────

  const todaySchedule = entries
    .filter((e) => e.day === todayDayName)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .map((e) => ({
      id: e.id,
      time: e.startTime,
      subject: e.subject,
      room: e.room,
    }))

  // ── Weekly Progress ───────────────────────────────────────────────

  const subjectProgress = subjects.map((s) => {
    const totalTopics = s.topics.length
    const completedTopics = s.topics.filter((t) => t.completed).length
    const progress = totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100)
    return {
      id: s.id,
      label: s.name,
      progress,
      color: s.color || "bg-pastel-blue",
    }
  })

  return (
    <div className="p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground md:text-3xl">
          Hola, {user?.displayName?.split(" ")[0] || "Estudiante"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Aqui tienes un resumen de tu dia. Sigue asi.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))
        ) : (
          quickStats.map((stat) => {
            const Icon = stat.icon
            return (
              <button
                key={stat.label}
                onClick={() => onNavigate(stat.nav)}
                className={`${stat.color} flex flex-col items-start rounded-2xl p-4 transition-all duration-200 hover:shadow-md hover:scale-[1.02] active:scale-[0.98]`}
              >
                <Icon className={`mb-2 h-6 w-6 ${stat.textColor}`} />
                <span className={`text-2xl font-bold ${stat.textColor}`}>{stat.value}</span>
                <span className="mt-0.5 text-xs text-muted-foreground">{stat.label}</span>
              </button>
            )
          })
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Upcoming Tasks */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Clock className="h-4 w-4 text-primary" />
              Proximas Tareas
            </h2>
            <button
              onClick={() => onNavigate("tasks")}
              className="text-xs font-medium text-primary hover:underline"
            >
              Ver todas
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {tasksLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))
            ) : upcomingTasks.length > 0 ? (
              upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 rounded-xl bg-muted p-3"
                >
                  <div className={`h-2 w-2 rounded-full ${task.color}`} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{task.title}</p>
                    <p className="text-xs text-muted-foreground">Entrega: {task.due}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${task.priority === "alta"
                      ? "bg-pastel-pink text-foreground"
                      : task.priority === "media"
                        ? "bg-pastel-yellow text-foreground"
                        : "bg-pastel-green text-foreground"
                      }`}
                  >
                    {task.priority}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No tienes tareas pendientes.</p>
            )}
          </div>
        </div>

        {/* Today's Schedule */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Calendar className="h-4 w-4 text-primary" />
              Horario de Hoy
            </h2>
            <button
              onClick={() => onNavigate("schedule")}
              className="text-xs font-medium text-primary hover:underline"
            >
              Ver completo
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {scheduleLoading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))
            ) : todaySchedule.length > 0 ? (
              todaySchedule.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 rounded-xl bg-muted p-3"
                >
                  <span className="min-w-[50px] text-sm font-bold text-primary">
                    {item.time}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.subject}</p>
                    <p className="text-xs text-muted-foreground">{item.room}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No tienes clases hoy.</p>
            )}
          </div>
        </div>

        {/* Weekly Progress */}
        <div className="rounded-2xl border border-border bg-card p-5 md:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">Progreso Semanal</h2>
          </div>
          <div className="flex flex-col gap-4">
            {subjectsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-4 w-[100px]" />
                  <Skeleton className="h-2.5 flex-1" />
                  <Skeleton className="h-4 w-[36px]" />
                </div>
              ))
            ) : subjectProgress.length > 0 ? (
              subjectProgress.map((subject) => (
                <div key={subject.id} className="flex items-center gap-4">
                  <span className="min-w-[100px] text-sm font-medium text-foreground">
                    {subject.label}
                  </span>
                  <div className="flex-1">
                    <Progress value={subject.progress} className="h-2.5 bg-muted [&>div]:rounded-full" />
                  </div>
                  <span className="min-w-[36px] text-right text-sm font-bold text-primary">
                    {subject.progress}%
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Agrega materias para ver tu progreso.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
