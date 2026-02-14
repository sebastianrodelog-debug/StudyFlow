"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import {
    onAuthStateChanged,
    User,
    GoogleAuthProvider,
    signInWithPopup,
    signOut as firebaseSignOut
} from "firebase/auth"
import { auth } from "@/lib/firebase"
import { useRouter } from "next/navigation"

interface AuthContextType {
    user: User | null
    loading: boolean
    signInWithGoogle: () => Promise<void>
    signInWithEmail: (email: string, password: string) => Promise<void>
    signUpWithEmail: (email: string, password: string, name: string, surname: string) => Promise<void>
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const router = useRouter()

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setUser(user)
            setLoading(false)
            // Optional: Redirect to login if not authenticated and not on a public page
            // But we will handle route protection separately or in middleware
        })

        return () => unsubscribe()
    }, [])

    const signInWithGoogle = async () => {
        const provider = new GoogleAuthProvider()
        try {
            await signInWithPopup(auth, provider)
            router.push("/")
        } catch (error) {
            console.error("Error signing in with Google", error)
            throw error
        }
    }

    const signInWithEmail = async (email: string, password: string) => {
        try {
            await import("firebase/auth").then(({ signInWithEmailAndPassword }) =>
                signInWithEmailAndPassword(auth, email, password)
            )
            router.push("/")
        } catch (error) {
            console.error("Error signing in with email", error)
            throw error
        }
    }

    const signUpWithEmail = async (email: string, password: string, name: string, surname: string) => {
        try {
            const { createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth")
            const userCredential = await createUserWithEmailAndPassword(auth, email, password)
            await updateProfile(userCredential.user, {
                displayName: `${name} ${surname}`.trim()
            })
            router.push("/")
        } catch (error) {
            console.error("Error signing up", error)
            throw error
        }
    }

    const signOut = async () => {
        try {
            await firebaseSignOut(auth)
            router.push("/login")
        } catch (error) {
            console.error("Error signing out", error)
        }
    }

    return (
        <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInWithEmail, signUpWithEmail, signOut }}>
            {!loading && children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}
