"use client"

import { useState, useMemo } from "react"
import {
  Plus,
  BookOpen,
  Target,
  Trash2,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  Clock,
  Calendar,
  Link2,
  ExternalLink,
  Edit3,
  Video,
  Eye,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Progress } from "@/components/ui/progress"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useSubjects, Subject, VideoResource, DailyPlan, StudyTopic } from "@/hooks/use-subjects"

const DAYS = ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado", "Domingo"]

const colorOptions = [
  { label: "Rosa", value: "bg-pastel-pink" },
  { label: "Azul", value: "bg-pastel-blue" },
  { label: "Verde", value: "bg-pastel-green" },
  { label: "Amarillo", value: "bg-pastel-yellow" },
  { label: "Lavanda", value: "bg-pastel-lavender" },
  { label: "Durazno", value: "bg-pastel-peach" },
]

export function StudyPlanner() {
  const { subjects, loading, addSubject, updateSubject, deleteSubject } = useSubjects()

  // State
  const [dialogOpen, setDialogOpen] = useState(false)
  const [videoDialogOpen, setVideoDialogOpen] = useState(false)
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false)

  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null)

  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null)

  const [newSubject, setNewSubject] = useState({
    name: "",
    goal: "",
    color: colorOptions[0].value,
  })

  const [newVideo, setNewVideo] = useState({
    title: "",
    url: "",
    scheduledDay: DAYS[0],
    duration: 15,
  })

  const [editingSchedule, setEditingSchedule] = useState<DailyPlan[]>([])
  const [newTopicInputs, setNewTopicInputs] = useState<Record<string, string>>({})

  // Stats
  const totalWeeklyHours = useMemo(() => {
    return subjects.reduce((acc, sub) => acc + sub.dailyPlan.reduce((a, d) => a + d.hours, 0), 0)
  }, [subjects])

  const { totalVideos, watchedVideos } = useMemo(() => {
    let total = 0
    let watched = 0
    subjects.forEach(sub => {
      total += sub.videos.length
      watched += sub.videos.filter(v => v.watched).length
    })
    return { totalVideos: total, watchedVideos: watched }
  }, [subjects])

  // Handlers
  const resetSubjectForm = () => {
    setNewSubject({ name: "", goal: "", color: colorOptions[0].value })
  }

  const handleAddSubject = async () => {
    if (!newSubject.name.trim()) return
    await addSubject({
      ...newSubject,
      topics: [],
      videos: [],
      dailyPlan: [],
      expanded: true,
    })
    setDialogOpen(false)
    resetSubjectForm()
  }

  const toggleExpand = (id: string) => {
    const subject = subjects.find(s => s.id === id)
    if (subject) {
      updateSubject(id, { expanded: !subject.expanded })
    }
  }

  // Topics Handlers
  const addTopic = async (subjectId: string) => {
    const name = newTopicInputs[subjectId]?.trim()
    if (!name) return

    const subject = subjects.find(s => s.id === subjectId)
    if (!subject) return

    const newTopic: StudyTopic = {
      id: Date.now().toString(),
      name,
      completed: false
    }

    await updateSubject(subjectId, {
      topics: [...subject.topics, newTopic]
    })

    setNewTopicInputs(prev => ({ ...prev, [subjectId]: "" }))
  }

  const toggleTopic = async (subjectId: string, topicId: string) => {
    const subject = subjects.find(s => s.id === subjectId)
    if (!subject) return

    const updatedTopics = subject.topics.map(t =>
      t.id === topicId ? { ...t, completed: !t.completed } : t
    )

    await updateSubject(subjectId, { topics: updatedTopics })
  }

  // Videos Handlers
  const openVideoDialog = (subjectId: string) => {
    setActiveSubjectId(subjectId)
    setNewVideo({ title: "", url: "", scheduledDay: DAYS[0], duration: 15 })
    setVideoDialogOpen(true)
  }

  const extractYouTubeId = (url: string) => {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/.*v=)([^&]+)/)
    return match ? match[1] : null
  }

  const handleAddVideo = async () => {
    if (!activeSubjectId || !newVideo.title.trim() || !newVideo.url.trim()) return

    const subject = subjects.find(s => s.id === activeSubjectId)
    if (!subject) return

    const video: VideoResource = {
      id: Date.now().toString(),
      title: newVideo.title,
      url: newVideo.url,
      scheduledDay: newVideo.scheduledDay,
      duration: newVideo.duration,
      watched: false,
    }

    await updateSubject(activeSubjectId, {
      videos: [...subject.videos, video]
    })

    setVideoDialogOpen(false)
  }

  const toggleVideoWatched = async (subjectId: string, videoId: string) => {
    const subject = subjects.find(s => s.id === subjectId)
    if (!subject) return

    const updatedVideos = subject.videos.map(v =>
      v.id === videoId ? { ...v, watched: !v.watched } : v
    )

    await updateSubject(subjectId, { videos: updatedVideos })
  }

  const deleteVideo = async (subjectId: string, videoId: string) => {
    const subject = subjects.find(s => s.id === subjectId)
    if (!subject) return

    const updatedVideos = subject.videos.filter(v => v.id !== videoId)
    await updateSubject(subjectId, { videos: updatedVideos })
  }

  // Schedule Handlers
  const openScheduleDialog = (subjectId: string) => {
    const subject = subjects.find(s => s.id === subjectId)
    if (!subject) return

    setActiveSubjectId(subjectId)
    // Initialize with existing plan or default empty plan for all days
    const currentPlan = subject.dailyPlan || []
    const fullPlan = DAYS.map(day => {
      const existing = currentPlan.find(p => p.day === day)
      return existing || { day, hours: 0 }
    })

    setEditingSchedule(fullPlan)
    setScheduleDialogOpen(true)
  }

  const saveSchedule = async () => {
    if (!activeSubjectId) return

    // Filter out days with 0 hours to save space, or keep them if explicit 0 is needed?
    // Let's keep only non-zero or just save all. Saving all is safer for UI consistency.
    await updateSubject(activeSubjectId, {
      dailyPlan: editingSchedule
    })

    setScheduleDialogOpen(false)
  }



  return (
    <div className="p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Plan de Estudio</h1>
          <p className="text-sm text-muted-foreground">
            Organiza materias, videos, horarios y avance semanal
          </p>
        </div>
        <button
          onClick={() => { resetSubjectForm(); setDialogOpen(true) }}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:shadow-md active:scale-[0.97]"
        >
          <Plus className="h-4 w-4" />
          Nueva Materia
        </button>
      </div>

      {/* Stats strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))
        ) : (
          <>
            <StatCard icon={BookOpen} label="Materias" value={subjects.length} color="bg-pastel-lavender" />
            <StatCard icon={Clock} label="Horas/Semana" value={totalWeeklyHours} color="bg-pastel-blue" />
            <StatCard icon={Video} label="Videos" value={`${watchedVideos}/${totalVideos}`} color="bg-pastel-pink" />
            <StatCard
              icon={Target}
              label="Progreso"
              value={`${Math.round(
                (subjects.reduce((a, s) => a + s.topics.filter((t) => t.completed).length, 0) /
                  Math.max(subjects.reduce((a, s) => a + s.topics.length, 0), 1)) *
                100
              )}%`}
              color="bg-pastel-green"
            />
          </>
        )}
      </div>

      {/* Subject cards */}
      <div className="flex flex-col gap-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))
        ) : subjects.length > 0 ? (
          subjects.map((subject) => {
            const completed = subject.topics.filter((t) => t.completed).length
            const total = subject.topics.length
            const percent = total > 0 ? Math.round((completed / total) * 100) : 0
            const weeklyHours = subject.dailyPlan.reduce((a, d) => a + d.hours, 0)
            const videosWatched = subject.videos.filter((v) => v.watched).length

            return (
              <div key={subject.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                {/* Subject Header */}
                <button onClick={() => toggleExpand(subject.id)} className="flex w-full items-center gap-3 p-4 text-left">
                  <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", subject.color)}>
                    <BookOpen className="h-5 w-5 text-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-bold text-foreground">{subject.name}</h3>
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {completed}/{total} temas
                      </span>
                    </div>
                    {subject.goal && (
                      <div className="mt-0.5 flex items-center gap-1">
                        <Target className="h-3 w-3 shrink-0 text-muted-foreground" />
                        <p className="truncate text-xs text-muted-foreground">{subject.goal}</p>
                      </div>
                    )}
                    <div className="mt-1.5 flex items-center gap-3">
                      <Progress value={percent} className="h-1.5 flex-1 bg-muted" />
                      <span className="text-xs font-bold text-primary">{percent}%</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {weeklyHours}h/sem
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <PlayCircle className="h-3 w-3" />
                      {videosWatched}/{subject.videos.length}
                    </div>
                  </div>
                  {subject.expanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                </button>

                {/* Expanded content */}
                {subject.expanded && (
                  <div className="border-t border-border">
                    <Tabs defaultValue="temas" className="w-full">
                      <div className="border-b border-border px-4 pt-3">
                        <TabsList className="w-full rounded-xl bg-muted">
                          <TabsTrigger value="temas" className="flex-1 rounded-lg text-xs font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm">
                            Temas
                          </TabsTrigger>
                          <TabsTrigger value="videos" className="flex-1 rounded-lg text-xs font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm">
                            Videos
                          </TabsTrigger>
                          <TabsTrigger value="horario" className="flex-1 rounded-lg text-xs font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm">
                            Horario
                          </TabsTrigger>
                        </TabsList>
                      </div>

                      {/* Tab: Temas */}
                      <TabsContent value="temas" className="px-4 pb-4">
                        <div className="mt-2 flex flex-col gap-1.5">
                          {subject.topics.length === 0 && (
                            <p className="py-4 text-center text-xs text-muted-foreground">
                              Aun no hay temas. Agrega uno abajo.
                            </p>
                          )}
                          {subject.topics.map((topic) => (
                            <label
                              key={topic.id}
                              className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted"
                            >
                              <input
                                type="checkbox"
                                checked={topic.completed}
                                onChange={() => toggleTopic(subject.id, topic.id)}
                                className="h-4 w-4 rounded border-border text-primary accent-[hsl(260,50%,70%)] focus:ring-ring"
                              />
                              <span className={cn("text-sm text-foreground", topic.completed && "text-muted-foreground line-through")}>
                                {topic.name}
                              </span>
                            </label>
                          ))}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <input
                            type="text"
                            placeholder="Agregar tema..."
                            value={newTopicInputs[subject.id] || ""}
                            onChange={(e) => setNewTopicInputs((prev) => ({ ...prev, [subject.id]: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === "Enter") addTopic(subject.id) }}
                            className="flex-1 rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                          <button onClick={() => addTopic(subject.id)} className="rounded-xl bg-primary px-3 py-2 text-primary-foreground">
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </TabsContent>

                      {/* Tab: Videos */}
                      <TabsContent value="videos" className="px-4 pb-4">
                        <div className="mt-2 flex flex-col gap-3">
                          {subject.videos.length === 0 && (
                            <div className="flex flex-col items-center gap-2 py-6">
                              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                                <Video className="h-6 w-6 text-muted-foreground" />
                              </div>
                              <p className="text-xs text-muted-foreground">Sin videos todavia</p>
                            </div>
                          )}
                          {subject.videos.map((video) => {
                            const ytId = extractYouTubeId(video.url)
                            return (
                              <div
                                key={video.id}
                                className={cn(
                                  "group flex gap-3 rounded-xl border border-border bg-background p-3 transition-all hover:shadow-sm",
                                  video.watched && "opacity-60"
                                )}
                              >
                                {/* Thumbnail */}
                                <button
                                  onClick={() => setPreviewVideoUrl(video.url)}
                                  className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:h-20 sm:w-32"
                                >
                                  {ytId ? (
                                    <img
                                      src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`}
                                      alt={video.title}
                                      className="h-full w-full object-cover"
                                      crossOrigin="anonymous"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                      <PlayCircle className="h-8 w-8 text-muted-foreground" />
                                    </div>
                                  )}
                                  <div className="absolute inset-0 flex items-center justify-center bg-foreground/10 opacity-0 transition-opacity group-hover:opacity-100">
                                    <Eye className="h-5 w-5 text-card" />
                                  </div>
                                </button>

                                {/* Info */}
                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                  <div>
                                    <h4 className={cn("text-sm font-semibold text-foreground leading-snug", video.watched && "line-through")}>
                                      {video.title}
                                    </h4>
                                    <div className="mt-1 flex flex-wrap items-center gap-2">
                                      <span className="inline-flex items-center gap-1 rounded-full bg-pastel-blue px-2 py-0.5 text-[10px] font-medium text-foreground">
                                        <Calendar className="h-2.5 w-2.5" />
                                        {video.scheduledDay}
                                      </span>
                                      <span className="inline-flex items-center gap-1 rounded-full bg-pastel-yellow px-2 py-0.5 text-[10px] font-medium text-foreground">
                                        <Clock className="h-2.5 w-2.5" />
                                        {video.duration} min
                                      </span>
                                    </div>
                                  </div>
                                  <div className="mt-2 flex items-center gap-2">
                                    <button
                                      onClick={() => toggleVideoWatched(subject.id, video.id)}
                                      className={cn(
                                        "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all",
                                        video.watched
                                          ? "bg-pastel-green text-accent-foreground"
                                          : "bg-muted text-muted-foreground hover:bg-pastel-lavender"
                                      )}
                                    >
                                      {video.watched ? "Visto" : "Marcar visto"}
                                    </button>
                                    <a
                                      href={video.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                    <button
                                      onClick={() => deleteVideo(subject.id, video.id)}
                                      className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                        <button
                          onClick={() => openVideoDialog(subject.id)}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-transparent py-3 text-sm font-medium text-muted-foreground transition-all hover:border-primary hover:text-primary"
                        >
                          <Plus className="h-4 w-4" />
                          Agregar Video
                        </button>
                      </TabsContent>

                      {/* Tab: Horario */}
                      <TabsContent value="horario" className="px-4 pb-4">
                        <div className="mt-2">
                          {subject.dailyPlan.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 py-6">
                              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                                <Calendar className="h-6 w-6 text-muted-foreground" />
                              </div>
                              <p className="text-xs text-muted-foreground">Sin horario configurado</p>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-2">
                              {subject.dailyPlan.map((dp) => {
                                const dayVideos = subject.videos.filter((v) => v.scheduledDay === dp.day)
                                return (
                                  <div key={dp.day} className="rounded-xl bg-muted/50 p-3">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <div className={cn("h-2.5 w-2.5 rounded-full", subject.color)} />
                                        <span className="text-sm font-semibold text-foreground">{dp.day}</span>
                                      </div>
                                      <span className="rounded-full bg-pastel-blue px-2.5 py-0.5 text-xs font-bold text-foreground">
                                        {dp.hours}h
                                      </span>
                                    </div>
                                    {dayVideos.length > 0 && (
                                      <div className="mt-2 flex flex-col gap-1">
                                        {dayVideos.map((v) => (
                                          <div key={v.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <PlayCircle className="h-3 w-3 shrink-0" />
                                            <span className={cn("truncate", v.watched && "line-through")}>{v.title}</span>
                                            <span className="shrink-0">({v.duration}min)</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                              <div className="mt-1 flex items-center justify-between rounded-xl bg-primary/10 px-3 py-2">
                                <span className="text-xs font-medium text-foreground">Total semanal</span>
                                <span className="text-sm font-bold text-primary">{weeklyHours}h</span>
                              </div>
                            </div>
                          )}
                          <button
                            onClick={() => openScheduleDialog(subject.id)}
                            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-transparent py-3 text-sm font-medium text-muted-foreground transition-all hover:border-primary hover:text-primary"
                          >
                            <Edit3 className="h-4 w-4" />
                            {subject.dailyPlan.length > 0 ? "Editar Horario" : "Configurar Horario"}
                          </button>
                        </div>
                      </TabsContent>
                    </Tabs>

                    {/* Bottom bar */}
                    <div className="flex justify-end border-t border-border px-4 py-2.5">
                      <button
                        onClick={() => deleteSubject(subject.id)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                        Eliminar materia
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">No tienes materias. Agrega una nueva.</p>
        )}
      </div>

      {/* ─── Dialogs ─── */}

      {/* Add Subject Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar Materia</DialogTitle>
            <DialogDescription>Crea una nueva materia para organizar tu plan de estudio.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Nombre</label>
              <input
                type="text"
                placeholder="Ej: Algebra Lineal"
                value={newSubject.name}
                onChange={(e) => setNewSubject((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Meta u objetivo</label>
              <input
                type="text"
                placeholder="Ej: Aprobar el parcial con +8"
                value={newSubject.goal}
                onChange={(e) => setNewSubject((p) => ({ ...p, goal: e.target.value }))}
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <span className="mb-2 block text-xs font-medium text-muted-foreground">Color</span>
              <div className="flex flex-wrap gap-2.5">
                {colorOptions.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => setNewSubject((p) => ({ ...p, color: c.value }))}
                    className={cn(
                      "h-9 w-9 rounded-full transition-all",
                      c.value,
                      newSubject.color === c.value ? "ring-2 ring-primary ring-offset-2" : "hover:scale-110"
                    )}
                    aria-label={c.label}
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
              onClick={handleAddSubject}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:shadow-md"
            >
              Guardar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Video Dialog */}
      <Dialog open={videoDialogOpen} onOpenChange={setVideoDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar Video</DialogTitle>
            <DialogDescription>Agrega un enlace de video para estudiar y asignalo a un dia.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Titulo del video</label>
              <input
                type="text"
                placeholder="Ej: Derivadas desde cero"
                value={newVideo.title}
                onChange={(e) => setNewVideo((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Enlace (URL)</label>
              <div className="flex items-center gap-2 rounded-xl border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
                <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  type="url"
                  placeholder="https://youtube.com/watch?v=..."
                  value={newVideo.url}
                  onChange={(e) => setNewVideo((p) => ({ ...p, url: e.target.value }))}
                  className="w-full bg-transparent py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              </div>
              {/* Live preview */}
              {newVideo.url && extractYouTubeId(newVideo.url) && (
                <div className="mt-2 overflow-hidden rounded-lg">
                  <img
                    src={`https://img.youtube.com/vi/${extractYouTubeId(newVideo.url)}/mqdefault.jpg`}
                    alt="Vista previa"
                    className="h-28 w-full object-cover"
                    crossOrigin="anonymous"
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Dia programado</label>
                <select
                  value={newVideo.scheduledDay}
                  onChange={(e) => setNewVideo((p) => ({ ...p, scheduledDay: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Duracion (min)</label>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={newVideo.duration}
                  onChange={(e) => setNewVideo((p) => ({ ...p, duration: parseInt(e.target.value) || 0 }))}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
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
              onClick={handleAddVideo}
              disabled={!newVideo.title.trim() || !newVideo.url.trim()}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:shadow-md disabled:opacity-50"
            >
              Agregar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Schedule Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configurar Horario Semanal</DialogTitle>
            <DialogDescription>Asigna horas de estudio para cada dia de la semana.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {editingSchedule.map((dp, i) => (
              <div key={dp.day} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
                <span className="w-24 text-sm font-medium text-foreground">{dp.day}</span>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={0.5}
                  value={dp.hours}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value)
                    setEditingSchedule((prev) => prev.map((d, idx) => (idx === i ? { ...d, hours: val } : d)))
                  }}
                  className="flex-1 accent-[hsl(260,50%,70%)]"
                />
                <span className={cn(
                  "w-10 rounded-lg py-0.5 text-center text-xs font-bold",
                  dp.hours > 0 ? "bg-pastel-lavender text-foreground" : "bg-muted text-muted-foreground"
                )}>
                  {dp.hours}h
                </span>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-primary/10 px-3 py-2">
              <span className="text-xs font-medium text-foreground">Total semanal</span>
              <span className="text-sm font-bold text-primary">
                {editingSchedule.reduce((a, d) => a + d.hours, 0)}h
              </span>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <button className="rounded-xl bg-muted px-4 py-2.5 text-sm font-medium text-muted-foreground transition-all hover:bg-border">
                Cancelar
              </button>
            </DialogClose>
            <button
              onClick={saveSchedule}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:shadow-md"
            >
              Guardar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Video Preview Dialog */}
      <Dialog open={!!previewVideoUrl} onOpenChange={() => setPreviewVideoUrl(null)}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>Vista previa</DialogTitle>
            <DialogDescription>Puedes ver el video directamente aqui o abrirlo en una nueva ventana.</DialogDescription>
          </DialogHeader>
          {previewVideoUrl && extractYouTubeId(previewVideoUrl) ? (
            <div className="aspect-video w-full">
              <iframe
                src={`https://www.youtube.com/embed/${extractYouTubeId(previewVideoUrl)}?autoplay=1`}
                title="Video preview"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 px-6 pb-6">
              <p className="text-sm text-muted-foreground">No se puede previsualizar este enlace.</p>
              {previewVideoUrl && (
                <a
                  href={previewVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                >
                  <ExternalLink className="h-4 w-4" />
                  Abrir enlace
                </a>
              )}
            </div>
          )}
          <div className="flex justify-end px-6 pb-4">
            {previewVideoUrl && (
              <a
                href={previewVideoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="h-3 w-3" />
                Abrir en nueva ventana
              </a>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ─── Stat Card ─── */

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType
  label: string
  value: string | number
  color: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl", color)}>
        <Icon className="h-4 w-4 text-foreground" />
      </div>
      <div>
        <p className="text-lg font-bold leading-none text-foreground">{value}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}
