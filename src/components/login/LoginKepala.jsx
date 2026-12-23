// Kepala form login: logo, nama aplikasi, judul mode, dan subjudul.
export default function LoginKepala({ judul, subjudul }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <img
        className="masuk-logo"
        src="/img/logo-biber.jpg"
        width="96"
        height="96"
        fetchPriority="high"
        alt="Logo Biber Food & Drink"
      />
      <h1 style={{ margin: '6px 0 0', fontSize: 17, fontWeight: 700, letterSpacing: '-.2px' }}>Biber Food & Drink</h1>
      <p style={{ margin: '4px 0 0', color: 'var(--muted)' }}>{judul}</p>
      {subjudul && <p style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: 13 }}>{subjudul}</p>}
    </div>
  )
}
