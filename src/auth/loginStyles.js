// Gaya inline halaman masuk/daftar/lupa (dipindah apa adanya dari Login.jsx).
export const s = {
  input: { width: '100%', padding: '11px 12px', border: '1px solid var(--line)', borderRadius: 10, fontSize: 15, boxSizing: 'border-box' },
  passwordWrapper: { position: 'relative', display: 'flex', alignItems: 'center', width: '100%' },
  passwordInput: { width: '100%', padding: '11px 40px 11px 12px', border: '1px solid var(--line)', borderRadius: 10, fontSize: 15, boxSizing: 'border-box' },
  eyeButton: {
    position: 'absolute', right: 10, background: 'none', border: 'none', cursor: 'pointer',
    padding: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)',
  },
  button: { padding: 12, border: 0, borderRadius: 10, background: 'var(--merah)', color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer' },
  error: { color: 'var(--peringatan)', fontSize: 14, margin: 0 },
  info: { color: 'var(--green)', fontSize: 14, margin: 0 },
  pemisah: { display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 12 },
  garis: { flex: 1, height: 1, background: 'var(--line)' },
  google: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 11,
    border: '1px solid var(--line)', borderRadius: 10, background: '#fff', color: 'var(--ink)',
    fontSize: 15, fontWeight: 600, cursor: 'pointer',
  },
  linkRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13 },
  link: { background: 'none', border: 0, padding: '10px 2px', minHeight: 44, display: 'inline-flex', alignItems: 'center', color: 'var(--merah-tua)', fontSize: 13, fontWeight: 600, cursor: 'pointer', textAlign: 'left' },
}
