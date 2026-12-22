// Penulis .xlsx kecil tanpa library (ZIP "stored" + XML SpreadsheetML).
// Cukup untuk laporan: beberapa sheet, teks, angka, format mata uang, lebar kolom.
// Sel angka ditulis sebagai angka (bukan teks) supaya bisa di-SUM() di Excel/WPS.

const enc = new TextEncoder()
const XML = s => enc.encode(s)

const esc = v =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

// Gaya sel yang tersedia (indeks dipakai di atribut s="..."): lihat styles.xml.
export const GAYA = {
  biasa: 0,
  uang: 1,
  judul: 2,
  kepala: 3,
  sel: 4,
  totalUang: 5,
  persen: 6,
  total: 7,
}

const KOLOM = i => String.fromCharCode(65 + i)
const rujukan = (baris, kolom) => KOLOM(kolom) + (baris + 1)

// Satu sel: teks (inlineStr, tanpa sharedStrings) atau angka.
function selXml(c, baris, kolom) {
  if (c === null || c === undefined || c === '') return ''
  const ref = rujukan(baris, kolom)
  const isi = typeof c === 'object' ? c.v : c
  const s = typeof c === 'object' && c.s !== undefined ? c.s : GAYA.sel
  const atribut = `r="${ref}" s="${s}"`
  if (typeof isi === 'number' && Number.isFinite(isi)) {
    return `<c ${atribut}><v>${isi}</v></c>`
  }
  return `<c ${atribut} t="inlineStr"><is><t xml:space="preserve">${esc(isi)}</t></is></c>`
}

function sheetXml(sheet) {
  const baris = (sheet.baris || [])
    .map((isi, i) => {
      const sel = (isi || []).map((c, j) => selXml(c, i, j)).join('')
      return sel ? `<row r="${i + 1}">${sel}</row>` : ''
    })
    .join('')
  const kolom = (sheet.lebar || [])
    .map((w, i) => (w ? `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>` : ''))
    .join('')
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    (kolom ? `<cols>${kolom}</cols>` : '') +
    `<sheetData>${baris}</sheetData></worksheet>`
  )
}

const STYLES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="2">' +
  '<numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0"/>' +
  '<numFmt numFmtId="165" formatCode="0.0&quot;%&quot;"/>' +
  '</numFmts>' +
  '<fonts count="2">' +
  '<font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
  '</fonts>' +
  '<fills count="3">' +
  '<fill><patternFill patternType="none"/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill>' +
  '</fills>' +
  '<borders count="2">' +
  '<border><left/><right/><top/><bottom/><diagonal/></border>' +
  '<border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right>' +
  '<top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border>' +
  '</borders>' +
  // cellXfs: 0 biasa | 1 uang | 2 judul | 3 kepala tabel | 4 sel | 5 total uang | 6 persen | 7 total
  '<cellXfs count="8">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>' +
  '<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>' +
  '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>' +
  '</cellXfs></styleSheet>'

const SISIP = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'

function workbookXml(sheets) {
  const daftar = sheets
    .map((s, i) => `<sheet name="${esc(s.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('')
  return `${SISIP}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${daftar}</sheets></workbook>`
}

function workbookRels(sheets) {
  const rel = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join('')
  return `${SISIP}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rel}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`
}

function contentTypes(sheets) {
  const sah = sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('')
  return (
    `${SISIP}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    sah +
    '</Types>'
  )
}

const RELS_AKAR =
  `${SISIP}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
  '</Relationships>'

// ---- ZIP (metode "stored", tanpa kompresi) ----
const TABEL_CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = TABEL_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function zip(berkas) {
  const lokal = []
  const tengah = []
  let posisi = 0
  for (const { nama, data } of berkas) {
    const namaBuf = XML(nama)
    const crc = crc32(data)
    const kepala = new DataView(new ArrayBuffer(30))
    kepala.setUint32(0, 0x04034b50, true)
    kepala.setUint16(4, 20, true) // versi
    kepala.setUint16(6, 0x0800, true) // nama UTF-8
    kepala.setUint16(8, 0, true) // stored
    kepala.setUint16(10, 0, true) // jam 00:00
    kepala.setUint16(12, 0x2821, true) // 2000-01-01
    kepala.setUint32(14, crc, true)
    kepala.setUint32(18, data.length, true)
    kepala.setUint32(22, data.length, true)
    kepala.setUint16(26, namaBuf.length, true)
    kepala.setUint16(28, 0, true)
    lokal.push(new Uint8Array(kepala.buffer), namaBuf, data)

    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true)
    c.setUint16(4, 20, true)
    c.setUint16(6, 20, true)
    c.setUint16(8, 0x0800, true)
    c.setUint16(10, 0, true)
    c.setUint16(12, 0, true)
    c.setUint16(14, 0x2821, true)
    c.setUint32(16, crc, true)
    c.setUint32(20, data.length, true)
    c.setUint32(24, data.length, true)
    c.setUint16(28, namaBuf.length, true)
    c.setUint16(30, 0, true)
    c.setUint16(32, 0, true)
    c.setUint16(34, 0, true)
    c.setUint16(36, 0, true)
    c.setUint32(38, 0, true)
    c.setUint32(42, posisi, true)
    tengah.push(new Uint8Array(c.buffer), namaBuf)
    posisi += 30 + namaBuf.length + data.length
  }
  const ukuranTengah = tengah.reduce((s, b) => s + b.length, 0)
  const akhir = new DataView(new ArrayBuffer(22))
  akhir.setUint32(0, 0x06054b50, true)
  akhir.setUint16(8, berkas.length, true)
  akhir.setUint16(10, berkas.length, true)
  akhir.setUint32(12, ukuranTengah, true)
  akhir.setUint32(16, posisi, true)
  akhir.setUint16(20, 0, true)

  const bagian = [...lokal, ...tengah, new Uint8Array(akhir.buffer)]
  const total = bagian.reduce((s, b) => s + b.length, 0)
  const out = new Uint8Array(total)
  let i = 0
  for (const b of bagian) {
    out.set(b, i)
    i += b.length
  }
  return out
}

// sheets: [{ nama, lebar: [angka], baris: [[sel, ...], ...] }]
// sel: string | number | { v, s }
export function buatXlsx(sheets) {
  const berkas = [
    { nama: '[Content_Types].xml', data: XML(contentTypes(sheets)) },
    { nama: '_rels/.rels', data: XML(RELS_AKAR) },
    { nama: 'xl/workbook.xml', data: XML(workbookXml(sheets)) },
    { nama: 'xl/_rels/workbook.xml.rels', data: XML(workbookRels(sheets)) },
    { nama: 'xl/styles.xml', data: XML(STYLES_XML) },
    ...sheets.map((s, i) => ({ nama: `xl/worksheets/sheet${i + 1}.xml`, data: XML(sheetXml(s)) })),
  ]
  return zip(berkas)
}
