"use client"

import { useState, useEffect } from "react"
import {
    collection,
    query,
    onSnapshot,
    addDoc,
    deleteDoc,
    doc,
    serverTimestamp
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"

export interface ScheduleEntry {
    id: string
    subject: string
    day: string
    startTime: string
    endTime: string
    room: string
    color: string
}

export function useSchedule() {
    const { user } = useAuth()
    const [entries, setEntries] = useState<ScheduleEntry[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) {
            setEntries([])
            setLoading(false)
            return
        }

        const q = query(collection(db, "users", user.uid, "schedule"))

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const newEntries = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            })) as ScheduleEntry[]
            setEntries(newEntries)
            setLoading(false)
        }, (error) => {
            console.error("Error fetching schedule:", error)
            toast.error("Error al cargar el horario")
            setLoading(false)
        })

        return () => unsubscribe()
    }, [user])

    const addEntry = async (entry: Omit<ScheduleEntry, "id">) => {
        if (!user) return
        try {
            await addDoc(collection(db, "users", user.uid, "schedule"), {
                ...entry,
                createdAt: serverTimestamp(),
            })
            toast.success("Clase agregada")
        } catch (error) {
            console.error("Error adding schedule entry:", error)
            toast.error("Error al agregar la clase")
        }
    }

    const deleteEntry = async (id: string) => {
        if (!user) return
        try {
            await deleteDoc(doc(db, "users", user.uid, "schedule", id))
            toast.success("Clase eliminada")
        } catch (error) {
            console.error("Error deleting schedule entry:", error)
            toast.error("Error al eliminar la clase")
        }
    }

    return { entries, loading, addEntry, deleteEntry }
}
