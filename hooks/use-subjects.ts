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
    serverTimestamp
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"

export interface VideoResource {
    id: string
    title: string
    url: string
    scheduledDay: string
    duration: number
    watched: boolean
}

export interface StudyTopic {
    id: string
    name: string
    completed: boolean
}

export interface DailyPlan {
    day: string
    hours: number
}

export interface Subject {
    id: string
    name: string
    color: string
    topics: StudyTopic[]
    videos: VideoResource[]
    goal: string
    expanded: boolean
    dailyPlan: DailyPlan[]
}

export function useSubjects() {
    const { user } = useAuth()
    const [subjects, setSubjects] = useState<Subject[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) {
            setSubjects([])
            setLoading(false)
            return
        }

        const q = query(collection(db, "users", user.uid, "subjects"))

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const newSubjects = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            })) as Subject[]
            setSubjects(newSubjects)
            setLoading(false)
        }, (error) => {
            console.error("Error fetching subjects:", error)
            toast.error("Error al cargar las materias")
            setLoading(false)
        })

        return () => unsubscribe()
    }, [user])

    const addSubject = async (subject: Omit<Subject, "id">) => {
        if (!user) return
        try {
            await addDoc(collection(db, "users", user.uid, "subjects"), {
                ...subject,
                createdAt: serverTimestamp(),
            })
            toast.success("Materia agregada")
        } catch (error) {
            console.error("Error adding subject:", error)
            toast.error("Error al agregar la materia")
        }
    }

    const updateSubject = async (id: string, data: Partial<Subject>) => {
        if (!user) return
        try {
            await updateDoc(doc(db, "users", user.uid, "subjects", id), data)
        } catch (error) {
            console.error("Error updating subject:", error)
            toast.error("Error al actualizar la materia")
        }
    }

    const deleteSubject = async (id: string) => {
        if (!user) return
        try {
            await deleteDoc(doc(db, "users", user.uid, "subjects", id))
            toast.success("Materia eliminada")
        } catch (error) {
            console.error("Error deleting subject:", error)
            toast.error("Error al eliminar la materia")
        }
    }

    return { subjects, loading, addSubject, updateSubject, deleteSubject }
}
