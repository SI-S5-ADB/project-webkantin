// Pesan galat Firebase Auth dalam bahasa Indonesia + pencatatan akun Google.
// Dipakai halaman Login dan main.jsx (jalur redirect).

export const pesanError = code => {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi salah'
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return 'Format email tidak valid'
    case 'auth/email-already-in-use':
      return 'Email sudah terdaftar. Silakan masuk atau pakai email lain'
    case 'auth/weak-password':
      return 'Kata sandi minimal 6 karakter'
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi'
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah'
    // Masuk dengan Google (GoogleAuthProvider + signInWithPopup)
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Jendela masuk Google ditutup. Coba lagi bila ingin memakai akun Google'
    case 'auth/popup-blocked':
      return 'Jendela masuk Google diblokir browser. Izinkan popup untuk situs ini, lalu coba lagi'
    case 'auth/operation-not-allowed':
      return 'Masuk dengan Google belum diaktifkan untuk aplikasi ini. Hubungi admin'
    case 'auth/unauthorized-domain':
      return 'Alamat situs ini belum diizinkan untuk masuk dengan Google. Hubungi admin'
    case 'auth/account-exists-with-different-credential':
      return 'Email ini sudah terdaftar dengan kata sandi. Masuk dengan email dan kata sandi, atau pakai "Lupa kata sandi"'
    default:
      return 'Gagal memproses. Coba lagi'
  }
}

// Pesan galat masuk Google: kasus email sudah terdaftar dengan metode lain
// menyertakan alamat emailnya supaya pengguna tahu harus masuk dengan apa.
export function pesanGalatGoogle(err) {
  if (err?.code === 'auth/account-exists-with-different-credential') {
    const email = err.customData?.email || ''
    return `Email ${email} sudah terdaftar dengan kata sandi. Silakan masuk dengan email dan kata sandi, atau pakai "Lupa kata sandi".`
  }
  return pesanError(err?.code)
}

// Catat akun Google di users/{uid} dengan role "menunggu". Dipakai jalur popup
// (Login) dan jalur redirect (getRedirectResult di main.jsx). Gagal menulis
// bukan masalah: usePeran di main.jsx membuat dokumennya saat aplikasi dimuat.
export async function catatPenggunaGoogle(u) {
  if (!u) return
  const nama = u.displayName || (u.email || '').split('@')[0]
  try {
    // stokService (dan Firestore) baru diambil saat benar-benar menulis,
    // supaya halaman login tidak memuat Firestore.
    const { daftarkanPengguna } = await import('../stokService')
    await daftarkanPengguna({ uid: u.uid, email: u.email || '', nama })
  } catch (err) {
    console.error('Gagal mencatat pengguna Google:', err)
  }
}
