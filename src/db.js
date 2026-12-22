import { getFirestore } from 'firebase/firestore'
import { app } from './firebase'

// Modul terpisah supaya Firestore hanya diunduh setelah aplikasi dipakai
// (halaman login tidak menyentuh './db').
export const db = app ? getFirestore(app) : null
