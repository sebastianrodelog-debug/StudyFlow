"use client"

import { useState, useEffect } from "react"
import {
    collection,
    query,
    onSnapshot,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    serverTimestamp,
    orderBy
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"

export interface Task {
    id: string
    title: string
    subject: string
    dueDate: string
    priority: "alta" | "media" | "baja"
    completed: boolean
    createdAt?: any
}

export function useTasks() {
    const { user } = useAuth()
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) {
            setTasks([])
            setLoading(false)
            return
        }

        const q = query(
            collection(db, "users", user.uid, "tasks"),
            orderBy("createdAt", "desc")
        )

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const newTasks = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            })) as Task[]
            setTasks(newTasks)
            setLoading(false)
        }, (error) => {
            console.error("Error fetching tasks:", error)
            toast.error("Error al cargar las tareas")
            setLoading(false)
        })

        return () => unsubscribe()
    }, [user])

    const addTask = async (task: Omit<Task, "id" | "createdAt" | "completed">) => {
        if (!user) return
        try {
            await addDoc(collection(db, "users", user.uid, "tasks"), {
                ...task,
                completed: false,
                createdAt: serverTimestamp(),
            })
            toast.success("Tarea agregada")
        } catch (error) {
            console.error("Error adding task:", error)
            toast.error("Error al agregar la tarea")
        }
    }

    const toggleTask = async (id: string, completed: boolean) => {
        if (!user) return
        try {
            await updateDoc(doc(db, "users", user.uid, "tasks", id), {
                completed: !completed,
            })
        } catch (error) {
            console.error("Error toggling task:", error)
            toast.error("Error al actualizar la tarea")
        }
    }

    const deleteTask = async (id: string) => {
        if (!user) return
        try {
            await deleteDoc(doc(db, "users", user.uid, "tasks", id))
            toast.success("Tarea eliminada")
        } catch (error) {
            console.error("Error deleting task:", error)
            toast.error("Error al eliminar la tarea")
        }
    }

    return { tasks, loading, addTask, toggleTask, deleteTask }
}
