import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download } from 'lucide-react'
import { downloadBlob } from '../../lib/file'

export function QrGenerate() {
  const [text, setText] = useState('')
  const [fg, setFg] = useState('#1f2430')
  const [bg, setBg] = useState('#ffffff')
  const [size, setSize] = useState(512)
  const [dataUrl, setDataUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    if (!text.trim()) {
      setDataUrl('')
      return
    }
    QRCode.toDataURL(text, {
      width: size,
      margin: 2,
      color: { dark: fg, light: bg },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url)
          setError('')
        }
      })
      .catch(() => {
        if (!cancelled) setError('内容过长，无法生成二维码')
      })
    return () => {
      cancelled = true
    }
  }, [text, fg, bg, size])

  const handleDownload = () => {
    if (!dataUrl) return
    fetch(dataUrl)
      .then((res) => res.blob())
      .then((blob) => downloadBlob(blob, 'qrcode.png'))
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 输入内容</h2>
        <label className="label" htmlFor="qr-text">文字或链接</label>
        <textarea
          id="qr-text"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="输入要编码的文字，或粘贴一个网址…"
          className="input resize-none"
        />

        <div className="mt-5 grid grid-cols-3 gap-4">
          <div>
            <span className="label">前景色</span>
            <div className="flex items-center gap-2">
              <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-10 w-10 cursor-pointer rounded-lg border border-slate-200" />
              <span className="text-xs text-ink-500">图案</span>
            </div>
          </div>
          <div>
            <span className="label">背景色</span>
            <div className="flex items-center gap-2">
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-10 w-10 cursor-pointer rounded-lg border border-slate-200" />
              <span className="text-xs text-ink-500">底色</span>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="qr-size">尺寸</label>
            <select id="qr-size" value={size} onChange={(e) => setSize(Number(e.target.value))} className="input">
              <option value={256}>256</option>
              <option value={512}>512</option>
              <option value={1024}>1024</option>
            </select>
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 预览与下载</h2>
        <div className="card flex min-h-[320px] flex-col items-center justify-center p-6">
          {dataUrl ? (
            <>
              <img src={dataUrl} alt="生成的二维码" className="h-56 w-56 rounded-lg shadow-sm" />
              <button className="btn-primary mt-6" onClick={handleDownload}>
                <Download className="h-4 w-4" />
                下载 PNG
              </button>
            </>
          ) : (
            <p className="text-sm text-ink-500">输入内容后，二维码会显示在这里</p>
          )}
        </div>
      </div>
    </div>
  )
}
