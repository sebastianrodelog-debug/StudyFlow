"use client"

import { useState } from "react"
import {
  LayoutDashboard,
  CheckSquare,
  BookOpen,
  Calendar,
  StickyNote,
  Menu,
  X,
  LogOut,
  Moon,
  Sun,
  Laptop,
  Code,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Dashboard } from "@/components/dashboard"
import { TaskManager } from "@/components/task-manager"
import { StudyPlanner } from "@/components/study-planner"
import { ScheduleView } from "@/components/schedule-view"
import { NotesBoard } from "@/components/notes-board"
import { dailyTips } from "@/lib/tips"
import { useAuth } from "@/contexts/auth-context"
import { useTheme } from "next-themes"
import { useNotifications } from "@/hooks/use-notifications"

type View = "dashboard" | "tasks" | "planner" | "schedule" | "notes"

const navItems: { id: View; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Inicio", icon: LayoutDashboard },
  { id: "tasks", label: "Tareas", icon: CheckSquare },
  { id: "planner", label: "Plan de Estudio", icon: BookOpen },
  { id: "schedule", label: "Horario", icon: Calendar },
  { id: "notes", label: "Notas", icon: StickyNote },
]

export function AppShell() {
  const { user, signOut: logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const [activeView, setActiveView] = useState<View>("dashboard")
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useNotifications()

  // Select a tip based on the current date
  const tipOfTheDay = useState(() => {
    const today = new Date()
    // Create a seed from the date (YYYYMMDD)
    const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
    // Simple pseudo-random selection that stays constant for the day
    // Using a simple multiplier to shuffle the order pseudo-randomly so it's not sequential
    const index = (seed * 1664525 + 1013904223) % dailyTips.length
    return dailyTips[Math.abs(index)]
  })[0]

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-foreground/10 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-card transition-transform duration-300 md:relative md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
              <BookOpen className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-foreground">StudyFlow</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted md:hidden"
            aria-label="Cerrar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveView(item.id)
                  setSidebarOpen(false)
                }}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="p-4 mt-auto">
          <div className="rounded-xl bg-pastel-lavender p-4 mb-4">
            <p className="text-sm font-semibold text-foreground">Consejo del dia</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {tipOfTheDay}
            </p>
          </div>

          <div className="flex items-center gap-2 px-2 mb-4 text-xs text-muted-foreground opacity-70 hover:opacity-100 transition-opacity">
            <Code className="h-3 w-3" />
            <span>Powered by Sebastian R.</span>
          </div>

          <div className="border-t border-border pt-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <span className="text-xs font-bold">
                    {user?.email?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
                <div className="flex flex-col truncate">
                  <span className="truncate text-xs font-medium text-foreground">
                    {user?.email || "Usuario"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">Estudiante</span>
                </div>
              </div>
              <button
                onClick={logout}
                className="shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                title="Cerrar sesion"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-muted p-1">
              <button
                onClick={() => setTheme("light")}
                className={cn(
                  "flex-1 rounded-md p-1.5 transition-all text-muted-foreground hover:text-foreground",
                  theme === "light" && "bg-background text-foreground shadow-sm"
                )}
                title="Claro"
              >
                <Sun className="mx-auto h-4 w-4" />
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={cn(
                  "flex-1 rounded-md p-1.5 transition-all text-muted-foreground hover:text-foreground",
                  theme === "dark" && "bg-background text-foreground shadow-sm"
                )}
                title="Oscuro"
              >
                <Moon className="mx-auto h-4 w-4" />
              </button>
              <button
                onClick={() => setTheme("system")}
                className={cn(
                  "flex-1 rounded-md p-1.5 transition-all text-muted-foreground hover:text-foreground",
                  theme === "system" && "bg-background text-foreground shadow-sm"
                )}
                title="Sistema"
              >
                <Laptop className="mx-auto h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3 md:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-base font-bold text-foreground">StudyFlow</span>
        </header>

        <div className="flex-1 overflow-auto">
          {activeView === "dashboard" && <Dashboard onNavigate={setActiveView} />}
          {activeView === "tasks" && <TaskManager />}
          {activeView === "planner" && <StudyPlanner />}
          {activeView === "schedule" && <ScheduleView />}
          {activeView === "notes" && <NotesBoard />}
        </div>
      </main>
    </div>
  )
}
