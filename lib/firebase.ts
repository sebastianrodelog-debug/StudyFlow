import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
    apiKey: "AIzaSyDW9SgZSoaspL72xv_7tclU7ilCq8a0Mcc",
    authDomain: "manager-task-660ad.firebaseapp.com",
    projectId: "manager-task-660ad",
    storageBucket: "manager-task-660ad.firebasestorage.app",
    messagingSenderId: "550912841735",
    appId: "1:550912841735:web:832c932eda4740029cb2a2",
    measurementId: "G-ZYGNDR2MP3"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

let analytics;
if (typeof window !== "undefined") {
    isSupported().then((yes) => {
        if (yes) {
            analytics = getAnalytics(app);
        }
    });
}

export { app, auth, db, analytics };
