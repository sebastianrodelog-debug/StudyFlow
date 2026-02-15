"use client"

import { useState, useEffect } from "react"
import {
    collection,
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

export type NoteShape = "rectangle" | "circle" | "triangle" | "heart" | "star" | "diamond" | "hexagon"

export interface StickyNote {
    id: string
    content: string
    color: string
    x: number
    y: number
    width: number
    height: number
    zIndex: number
    shape: NoteShape
    // Text Styling
    bold?: boolean
    italic?: boolean
    fontSize?: "small" | "medium" | "large"
    fontFamily?: "sans" | "serif" | "mono"
}

export interface Connection {
    id: string
    fromId: string
    toId: string
    color: string
}

export interface DrawStroke {
    id: string
    points: { x: number; y: number }[]
    color: string
    width: number
}

export function useNotes() {
    const { user } = useAuth()
    const [notes, setNotes] = useState<StickyNote[]>([])
    const [connections, setConnections] = useState<Connection[]>([])
    const [strokes, setStrokes] = useState<DrawStroke[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) {
            setNotes([])
            setConnections([])
            setStrokes([])
            setLoading(false)
            return
        }

        // Subscribe to Notes
        const notesUnsub = onSnapshot(collection(db, "users", user.uid, "notes"), (snap) => {
            setNotes(snap.docs.map(d => ({ id: d.id, ...d.data() } as StickyNote)))
            setLoading(false)
        })

        // Subscribe to Connections
        const connUnsub = onSnapshot(collection(db, "users", user.uid, "connections"), (snap) => {
            setConnections(snap.docs.map(d => ({ id: d.id, ...d.data() } as Connection)))
        })

        // Subscribe to Strokes
        const strokesUnsub = onSnapshot(collection(db, "users", user.uid, "strokes"), (snap) => {
            setStrokes(snap.docs.map(d => ({ id: d.id, ...d.data() } as DrawStroke)))
        })

        return () => {
            notesUnsub()
            connUnsub()
            strokesUnsub()
        }
    }, [user])

    // --- Actions ---

    const addNote = async (note: Omit<StickyNote, "id">) => {
        if (!user) return
        try {
            await addDoc(collection(db, "users", user.uid, "notes"), note)
        } catch (e) { console.error(e) }
    }

    const updateNote = async (id: string, data: Partial<StickyNote>) => {
        if (!user) return
        try {
            await updateDoc(doc(db, "users", user.uid, "notes", id), data)
        } catch (e) { console.error(e) }
    }

    const deleteNote = async (id: string) => {
        if (!user) return
        try {
            await deleteDoc(doc(db, "users", user.uid, "notes", id))
            // Also delete related connections? 
            // Ideally yes, but for simplicity we rely on frontend filtering or separate cleanup
        } catch (e) { console.error(e) }
    }

    // Similar functions for Connections and Strokes could be added here
    // For brevity, we implement basic add/delete

    const addConnection = async (conn: Omit<Connection, "id">) => {
        if (!user) return
        await addDoc(collection(db, "users", user.uid, "connections"), conn)
    }

    const deleteConnection = async (id: string) => {
        if (!user) return
        await deleteDoc(doc(db, "users", user.uid, "connections", id))
    }

    const addStroke = async (stroke: Omit<DrawStroke, "id">) => {
        if (!user) return
        await addDoc(collection(db, "users", user.uid, "strokes"), stroke)
    }

    return {
        notes, connections, strokes, loading,
        addNote, updateNote, deleteNote,
        addConnection, deleteConnection,
        addStroke
    }
}
