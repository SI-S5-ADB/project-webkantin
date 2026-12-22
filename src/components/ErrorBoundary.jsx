// Penangkap error render: satu halaman yang gagal tidak boleh membuat seluruh
// aplikasi jadi layar putih. `onPulih` dipakai untuk kembali ke halaman aman.
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { galat: null }

  static getDerivedStateFromError(galat) {
    return { galat }
  }

  componentDidCatch(galat, info) {
    console.error('Render gagal:', galat, info?.componentStack)
  }

  pulih = () => {
    this.setState({ galat: null })
    this.props.onPulih?.()
  }

  render() {
    const { galat } = this.state
    if (!galat) return this.props.children
    return (
      <div className="galat-render" role="alert">
        <h2>Halaman ini gagal dimuat</h2>
        <p>
          Data transaksi tetap aman. Coba lagi; kalau masih gagal, muat ulang aplikasi.
        </p>
        <code>{String(galat.message || galat)}</code>
        <div className="galat-aksi">
          <button type="button" className="primary" onClick={this.pulih}>
            Coba lagi
          </button>
          <button type="button" className="ghost" onClick={() => window.location.reload()}>
            Muat ulang
          </button>
        </div>
      </div>
    )
  }
}
