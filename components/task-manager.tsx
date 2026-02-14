"use client"

import { useState, useEffect } from "react"
import { Plus, Trash2, Check, Filter } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useTasks } from "@/hooks/use-tasks"
import { useSubjects } from "@/hooks/use-subjects"

const priorityColors = {
  alta: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  media: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  baja: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
}

export function TaskManager() {
  const { tasks, loading, addTask, toggleTask, deleteTask } = useTasks()
  const { subjects } = useSubjects()

  const [filter, setFilter] = useState<"todas" | "pendientes" | "completadas">("todas")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newTask, setNewTask] = useState<{
    title: string
    subject: string
    dueDate: string
    priority: "alta" | "media" | "baja"
  }>({
    title: "",
    subject: "",
    dueDate: new Date().toISOString().split("T")[0],
    priority: "media",
  })

  // Update default subject when subjects are loaded
  useEffect(() => {
    if (subjects.length > 0 && !newTask.subject) {
      setNewTask(prev => ({ ...prev, subject: subjects[0].name }))
    }
  }, [subjects])

  const resetForm = () => {
    setNewTask({
      title: "",
      subject: subjects[0]?.name || "",
      dueDate: new Date().toISOString().split("T")[0],
      priority: "media",
    })
  }

  const handleAdd = async () => {
    if (!newTask.title.trim()) return

    await addTask({
      title: newTask.title,
      subject: newTask.subject || "General",
      dueDate: newTask.dueDate,
      priority: newTask.priority,
    })

    resetForm()
    setDialogOpen(false)
  }

  const filteredTasks = tasks.filter((task) => {
    if (filter === "pendientes") return !task.completed
    if (filter === "completadas") return task.completed
    return true
  })

  const completedCount = tasks.filter((t) => t.completed).length

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mis Tareas</h1>
          {loading ? (
            <Skeleton className="mt-1 h-5 w-48" />
          ) : (
            <p className="text-sm text-muted-foreground">
              {completedCount} de {tasks.length} completadas
            </p>
          )}
        </div>
        <button
          onClick={() => {
            resetForm()
            setDialogOpen(true)
          }}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:shadow-md active:scale-[0.97]"
        >
          <Plus className="h-4 w-4" />
          Nueva Tarea
        </button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar Tarea</DialogTitle>
            <DialogDescription>
              Completa los campos para crear una nueva tarea.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Titulo de la tarea"
              value={newTask.title}
              onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))}
              className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:col-span-2"
            />
            <select
              value={newTask.subject}
              onChange={(e) => setNewTask((p) => ({ ...p, subject: e.target.value }))}
              className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {subjects.length > 0 ? (
                subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))
              ) : (
                <option value="General">General</option>
              )}
            </select>
            <input
              type="date"
              value={newTask.dueDate}
              onChange={(e) => setNewTask((p) => ({ ...p, dueDate: e.target.value }))}
              className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">Prioridad</span>
              <div className="flex gap-2">
                {(["alta", "media", "baja"] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setNewTask((prev) => ({ ...prev, priority: p }))}
                    className={cn(
                      "flex-1 rounded-xl py-2 text-sm font-medium capitalize transition-all",
                      newTask.priority === p
                        ? cn(priorityColors[p], "text-foreground ring-2 ring-primary ring-offset-2")
                        : "bg-muted text-muted-foreground hover:bg-border"
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <button className="rounded-xl bg-muted px-4 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:bg-border">
                Cancelar
              </button>
            </DialogClose>
            <button
              onClick={handleAdd}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:shadow-md"
            >
              Guardar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="mb-4 flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {(["todas", "pendientes", "completadas"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-all",
              filter === f
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-border"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl bg-muted py-12">
            <Check className="mb-2 h-10 w-10 text-primary" />
            <p className="text-sm font-medium text-muted-foreground">No hay tareas aqui</p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-all duration-200 md:p-4",
                task.completed && "opacity-60"
              )}
            >
              <button
                onClick={() => toggleTask(task.id, task.completed)}
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                  task.completed
                    ? "border-primary bg-primary"
                    : "border-border hover:border-primary"
                )}
                aria-label={task.completed ? "Marcar como pendiente" : "Marcar como completada"}
              >
                {task.completed && <Check className="h-3 w-3 text-primary-foreground" />}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "truncate text-sm font-medium text-foreground",
                    task.completed && "line-through"
                  )}
                >
                  {task.title}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">{task.subject}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(task.dueDate).toLocaleDateString("es-ES", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              </div>
              <span
                className={cn(
                  "hidden rounded-full px-2 py-0.5 text-xs font-medium sm:inline-block",
                  priorityColors[task.priority],
                  "text-foreground"
                )}
              >
                {task.priority}
              </span>
              <div className={cn("h-2 w-2 rounded-full sm:hidden", priorityColors[task.priority])} />
              <button
                onClick={() => deleteTask(task.id)}
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                aria-label="Eliminar tarea"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
