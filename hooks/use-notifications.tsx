"use client"

import { useEffect, useRef } from "react"
import { useTasks } from "@/hooks/use-tasks"
import { useSchedule } from "@/hooks/use-schedule"
import { useSubjects } from "@/hooks/use-subjects"
import { toast } from "sonner"

export function useNotifications() {
    const { tasks, loading: tasksLoading } = useTasks()
    const { entries: schedule, loading: scheduleLoading } = useSchedule()
    const { subjects, loading: subjectsLoading } = useSubjects()

    // Use a ref to ensure we only run the check once per session/mount
    const hasChecked = useRef(false)

    useEffect(() => {
        if (tasksLoading || scheduleLoading || subjectsLoading || hasChecked.current) {
            return
        }

        const checkDailyNotifications = async () => {
            hasChecked.current = true

            // Request permission for browser notifications
            console.log("Current notification permission:", Notification.permission)
            if ("Notification" in window) {
                if (Notification.permission === "default") {
                    const permission = await Notification.requestPermission()
                    console.log("Permission request result:", permission)
                    if (permission === "granted") {
                        new Notification("Notificaciones activadas", { body: "Te avisaremos de tus tareas diarias.", icon: "/icon.png" })
                    }
                } else if (Notification.permission === "denied") {
                    console.warn("Notifications are blocked by the user.")
                    toast.error("Notificaciones bloqueadas", { description: "Habilitalas en tu navegador para recibir alertas." })
                }
            }

            const today = new Date()
            const dateString = today.toISOString().split("T")[0] // YYYY-MM-DD
            const dayIndex = today.getDay() // 0 = Sunday, 1 = Monday...
            const days = ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"]
            const dayName = days[dayIndex]

            // 1. Check Tasks Due Today (or Overdue)
            const dueTasks = tasks.filter(t => !t.completed && t.dueDate <= dateString)

            // 2. Check Classes Today
            const todayClasses = schedule.filter(s => s.day === dayName)

            // 3. Check Study Plan Today
            const studyPlanToday = subjects.filter(s =>
                s.dailyPlan && s.dailyPlan.some(dp => dp.day === dayName && dp.hours > 0)
            )

            // ── Dispatch Notifications ──

            // Browser Notification Logic
            const sendSystemNotification = (title: string, body: string) => {
                if ("Notification" in window && Notification.permission === "granted") {
                    new Notification(title, { body, icon: "/icon.png" }) // Update icon path if needed
                }
            }

            // Summary Message
            if (dueTasks.length > 0 || todayClasses.length > 0 || studyPlanToday.length > 0) {

                // Detailed Browser Notification
                if (dueTasks.length > 0) {
                    sendSystemNotification(
                        "Tareas Pendientes",
                        `Tienes ${dueTasks.length} tarea(s) para hoy. ¡No lo olvides!`
                    )
                }

                if (todayClasses.length > 0) {
                    // Find next class
                    const nowTime = today.getHours() + ":" + today.getMinutes().toString().padStart(2, '0')
                    const nextClass = todayClasses
                        .sort((a, b) => a.startTime.localeCompare(b.startTime))
                        .find(c => c.startTime > nowTime) || todayClasses[0]

                    sendSystemNotification(
                        "Clases de Hoy",
                        `Tienes ${todayClasses.length} clases hoy. ${nextClass ? `Proxima: ${nextClass.subject} a las ${nextClass.startTime}` : ''}`
                    )
                }

                // In-App Toast Summary
                toast.message(`Resumen del dia: ${dayName}`, {
                    description: (
                        <div className="flex flex-col gap-1 mt-2">
                            {dueTasks.length > 0 && (
                                <p className="text-sm">📝 <b>{dueTasks.length}</b> tareas por vencer.</p>
                            )}
                            {todayClasses.length > 0 && (
                                <p className="text-sm">📚 <b>{todayClasses.length}</b> clases programadas.</p>
                            )}
                            {studyPlanToday.length > 0 && (
                                <p className="text-sm">🧠 <b>{studyPlanToday.length}</b> materias para estudiar hoy.</p>
                            )}
                        </div>
                    ),
                    duration: 6000,
                })
            }
        }

        checkDailyNotifications()
    }, [tasks, schedule, subjects, tasksLoading, scheduleLoading, subjectsLoading])
}
