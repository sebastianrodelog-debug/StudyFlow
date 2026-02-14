"use client"

import { useState } from "react"
import { Plus, Trash2, Clock, MapPin } from "lucide-react"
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

import { useSchedule, ScheduleEntry } from "@/hooks/use-schedule"
import { useAuth } from "@/contexts/auth-context"

const days = ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes"]

const colorOptions = [
  { label: "Rosa", value: "bg-pastel-pink" },
  { label: "Azul", value: "bg-pastel-blue" },
  { label: "Verde", value: "bg-pastel-green" },
  { label: "Amarillo", value: "bg-pastel-yellow" },
  { label: "Lavanda", value: "bg-pastel-lavender" },
  { label: "Durazno", value: "bg-pastel-peach" },
]

export function ScheduleView() {
  const { entries, loading, addEntry, deleteEntry } = useSchedule()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [newEntry, setNewEntry] = useState({
    subject: "",
    day: days[0],
    startTime: "08:00",
    endTime: "10:00",
    room: "",
    color: colorOptions[0].value,
  })

  const resetForm = () => {
    setNewEntry({ subject: "", day: days[0], startTime: "08:00", endTime: "10:00", room: "", color: colorOptions[0].value })
  }

  const handleAddEntry = async () => {
    if (!newEntry.subject.trim()) return
    await addEntry(newEntry)
    resetForm()
    setDialogOpen(false)
  }

  const getEntriesForDay = (day: string) =>
    entries
      .filter((e) => e.day === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mi Horario</h1>
          <p className="text-sm text-muted-foreground">
            Organiza tus clases de la semana
          </p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setDialogOpen(true)
          }}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:shadow-md active:scale-[0.97]"
        >
          <Plus className="h-4 w-4" />
          Agregar Clase
        </button>
      </div>

      {/* Dialog for adding a new class */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Clase</DialogTitle>
            <DialogDescription>
              Agrega una clase a tu horario semanal.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Materia"
              value={newEntry.subject}
              onChange={(e) => setNewEntry((p) => ({ ...p, subject: e.target.value }))}
              className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newEntry.day}
                onChange={(e) => setNewEntry((p) => ({ ...p, day: e.target.value }))}
                className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {days.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Salon / Aula"
                value={newEntry.room}
                onChange={(e) => setNewEntry((p) => ({ ...p, room: e.target.value }))}
                className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">Hora inicio</span>
                <input
                  type="time"
                  value={newEntry.startTime}
                  onChange={(e) => setNewEntry((p) => ({ ...p, startTime: e.target.value }))}
                  className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">Hora fin</span>
                <input
                  type="time"
                  value={newEntry.endTime}
                  onChange={(e) => setNewEntry((p) => ({ ...p, endTime: e.target.value }))}
                  className="rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
            <div>
              <span className="mb-2 block text-xs font-medium text-muted-foreground">Color</span>
              <div className="flex flex-wrap gap-2.5">
                {colorOptions.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => setNewEntry((p) => ({ ...p, color: c.value }))}
                    className={cn(
                      "h-9 w-9 rounded-full transition-all",
                      c.value,
                      newEntry.color === c.value
                        ? "ring-2 ring-primary ring-offset-2"
                        : "hover:scale-110"
                    )}
                    aria-label={`Color ${c.label}`}
                  />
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
              onClick={handleAddEntry}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:shadow-md"
            >
              Guardar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mobile: Day tabs */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-2 md:hidden">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-20 shrink-0 rounded-full" />
          ))
        ) : (
          days.map((day) => (
            <button
              key={day}
              onClick={() => setSelectedDay(selectedDay === day ? null : day)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all",
                selectedDay === day
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {day.slice(0, 3)}
            </button>
          ))
        )}
      </div>

      {/* Mobile: Selected day classes */}
      <div className="flex flex-col gap-3 md:hidden">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))
        ) : (
          (selectedDay ? [selectedDay] : days).map((day) => {
            const dayEntries = getEntriesForDay(day)
            if (dayEntries.length === 0 && selectedDay) return (
              <div key={day} className="rounded-2xl bg-muted py-8 text-center">
                <p className="text-sm text-muted-foreground">Sin clases este dia</p>
              </div>
            )
            return (
              <div key={day}>
                {!selectedDay && (
                  <h3 className="mb-2 text-sm font-bold text-foreground">{day}</h3>
                )}
                <div className="flex flex-col gap-2">
                  {dayEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className={cn("rounded-xl p-3", entry.color)}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-bold text-foreground">{entry.subject}</p>
                          <div className="mt-1 flex items-center gap-3">
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {entry.startTime} - {entry.endTime}
                            </span>
                            {entry.room && (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="h-3 w-3" />
                                {entry.room}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => deleteEntry(entry.id)}
                          className="rounded-lg p-1 text-muted-foreground hover:text-destructive"
                          aria-label="Eliminar clase"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Desktop: Grid view */}
      <div className="hidden md:block overflow-x-auto">
        <div className="grid min-w-[700px] grid-cols-5 gap-3">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ))
          ) : (
            days.map((day) => (
              <div key={day} className="flex flex-col gap-2">
                <div className="rounded-xl bg-primary px-3 py-2 text-center">
                  <span className="text-sm font-bold text-primary-foreground">{day}</span>
                </div>
                {getEntriesForDay(day).map((entry) => (
                  <div
                    key={entry.id}
                    className={cn(
                      "group relative rounded-xl p-3 transition-all hover:shadow-md",
                      entry.color
                    )}
                  >
                    <p className="text-sm font-bold text-foreground">{entry.subject}</p>
                    <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {entry.startTime} - {entry.endTime}
                    </div>
                    {entry.room && (
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        {entry.room}
                      </div>
                    )}
                    <button
                      onClick={() => deleteEntry(entry.id)}
                      className="absolute right-2 top-2 rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                      aria-label="Eliminar clase"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {getEntriesForDay(day).length === 0 && (
                  <div className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-border py-8">
                    <span className="text-xs text-muted-foreground">Libre</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
