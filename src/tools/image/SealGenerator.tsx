import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { downloadBlob } from '../../lib/file'

type Shape = 'circle' | 'square'
type ColorKey = 'red' | 'blue' | 'black'

const COLORS: Record<ColorKey, string> = {
  red: '#d92b2b',
  blue: '#1f5faa',
  black: '#222222',
}

/** 沿圆弧排列文字（上半圈从左到右，下半圈从左到右） */
function drawArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  fontSize: number,
  startAngle: number,
  endAngle: number,
  flip: boolean,
) {
  const chars = [...text]
  const angleStep = (endAngle - startAngle) / Math.max(chars.length, 1)
  ctx.save()
  ctx.fillStyle = color
  ctx.font = `bold ${fontSize}px "Microsoft YaHei", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  chars.forEach((char, i) => {
    const angle = startAngle + angleStep * (i + 0.5)
    ctx.save()
    ctx.translate(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle))
    ctx.rotate(angle + (flip ? Math.PI : 0))
    ctx.fillText(char, 0, 0)
    ctx.restore()
  })
  ctx.restore()
}

/** 绘制五角星 */
function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.38
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const x = cx + radius * Math.cos(angle)
    const y = cy + radius * Math.sin(angle)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** 绘制印章到 canvas */
function renderSeal(
  canvas: HTMLCanvasElement,
  shape: Shape,
  mainText: string,
  subText: string,
  color: string,
  size: number,
  roughness: number,
) {
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, size, size)
  const cx = size / 2
  const cy = size / 2

  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = Math.max(3, size * 0.018)

  if (shape === 'circle') {
    // 外圈
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2)
    ctx.stroke()
    // 内圈细线
    ctx.lineWidth = Math.max(1, size * 0.006)
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2)
    ctx.stroke()

    // 中心五角星
    drawStar(ctx, cx, cy + size * 0.02, size * 0.13, color)

    // 上方环形主文字
    if (mainText.trim()) {
      drawArcText(
        ctx,
        mainText,
        cx,
        cy,
        size * 0.4,
        color,
        Math.max(14, size * 0.075),
        Math.PI * 1.15,
        Math.PI * 1.85,
        false,
      )
    }
    // 下方副文字
    if (subText.trim()) {
      drawArcText(
        ctx,
        subText,
        cx,
        cy,
        size * 0.4,
        color,
        Math.max(12, size * 0.058),
        Math.PI * 0.2,
        Math.PI * 0.8,
        true,
      )
    }
  } else {
    // 方形章：外框 + 内细框
    const pad = size * 0.08
    ctx.lineWidth = Math.max(4, size * 0.022)
    ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2)
    ctx.lineWidth = Math.max(1, size * 0.006)
    ctx.strokeRect(pad + size * 0.04, pad + size * 0.04, size - (pad + size * 0.04) * 2, size - (pad + size * 0.04) * 2)

    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (mainText.trim()) {
      ctx.font = `bold ${Math.max(20, size * 0.16)}px "Microsoft YaHei", sans-serif`
      const chars = [...mainText]
      const perLine = chars.length > 6 ? 2 : 1
      const lineH = size * 0.18
      const startY = cy - ((chars.length / perLine - 1) * lineH) / 2
      for (let i = 0; i < chars.length; i++) {
        const line = Math.floor(i / perLine)
        const col = i % perLine
        const offsetX = perLine === 2 ? (col === 0 ? -size * 0.13 : size * 0.13) : 0
        ctx.fillText(chars[i], cx + offsetX, startY + line * lineH)
      }
    }
    if (subText.trim()) {
      ctx.font = `bold ${Math.max(11, size * 0.065)}px "Microsoft YaHei", sans-serif`
      ctx.fillText(subText, cx, size * 0.83)
    }
  }

  // 做旧斑驳效果：随机擦除小点，模拟真实印章
  if (roughness > 0) {
    ctx.globalCompositeOperation = 'destination-out'
    const count = Math.floor(size * size * 0.002 * roughness)
    for (let i = 0; i < count; i++) {
      const x = Math.random() * size
      const y = Math.random() * size
      const r = Math.random() * size * 0.006 * roughness + 0.5
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
}

export function SealGenerator() {
  const [shape, setShape] = useState<Shape>('circle')
  const [mainText, setMainText] = useState('哔哩哔哩工具箱')
  const [subText, setSubText] = useState('专用章')
  const [colorKey, setColorKey] = useState<ColorKey>('red')
  const [size, setSize] = useState(512)
  const [roughness, setRoughness] = useState(0.5)
  const [dataUrl, setDataUrl] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const color = COLORS[colorKey]

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderSeal(canvas, shape, mainText, subText, color, size, roughness)
    setDataUrl(canvas.toDataURL('image/png'))
  }, [shape, mainText, subText, color, size, roughness])

  const handleDownload = () => {
    if (!dataUrl) return
    fetch(dataUrl)
      .then((res) => res.blob())
      .then((blob) => downloadBlob(blob, `印章-${shape === 'circle' ? '圆形' : '方形'}.png`))
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-ink-900">1. 设置印章内容</h2>

        <span className="label">印章形状</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShape('circle')}
            className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
              shape === 'circle'
                ? 'border-brand-400 bg-brand-50 text-brand-600'
                : 'border-slate-200 text-ink-700 hover:border-brand-300'
            }`}
          >
            ● 圆形公章
          </button>
          <button
            type="button"
            onClick={() => setShape('square')}
            className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
              shape === 'square'
                ? 'border-brand-400 bg-brand-50 text-brand-600'
                : 'border-slate-200 text-ink-700 hover:border-brand-300'
            }`}
          >
            ■ 方形私章
          </button>
        </div>

        <div className="mt-6">
          <label className="label" htmlFor="seal-main">{shape === 'circle' ? '环形文字' : '印章文字'}</label>
          <input
            id="seal-main"
            value={mainText}
            onChange={(e) => setMainText(e.target.value)}
            className="input"
            placeholder="输入公司名称或姓名"
          />
        </div>

        <div className="mt-4">
          <label className="label" htmlFor="seal-sub">{shape === 'circle' ? '下方文字' : '底部小字'}</label>
          <input
            id="seal-sub"
            value={subText}
            onChange={(e) => setSubText(e.target.value)}
            className="input"
            placeholder="如：专用章、合同专用"
          />
        </div>

        <div className="mt-6">
          <span className="label">印章颜色</span>
          <div className="flex gap-2">
            {(Object.keys(COLORS) as ColorKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setColorKey(key)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all ${
                  colorKey === key
                    ? 'border-brand-400 bg-brand-50 text-brand-600'
                    : 'border-slate-200 text-ink-700'
                }`}
              >
                <span className="h-4 w-4 rounded-full" style={{ background: COLORS[key] }} />
                {key === 'red' ? '红' : key === 'blue' ? '蓝' : '黑'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <label className="label" htmlFor="seal-size">图片尺寸：<span className="text-brand-600">{size} × {size}</span></label>
          <input
            id="seal-size"
            type="range"
            min="256"
            max="1024"
            step="64"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
        </div>

        <div className="mt-5">
          <label className="label" htmlFor="seal-rough">做旧质感：<span className="text-brand-600">{Math.round(roughness * 100)}%</span></label>
          <input
            id="seal-rough"
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={roughness}
            onChange={(e) => setRoughness(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <p className="mt-1 text-xs text-ink-500">数值越大越斑驳，调 0 为干净清晰</p>
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-ink-900">2. 实时预览与下载</h2>
        <div className="card flex flex-col items-center px-5 py-8">
          <div
            className="flex min-h-[300px] w-full items-center justify-center rounded-xl"
            style={{
              backgroundImage:
                'linear-gradient(45deg,#f1f5f9 25%,transparent 25%),linear-gradient(-45deg,#f1f5f9 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#f1f5f9 75%),linear-gradient(-45deg,transparent 75%,#f1f5f9 75%)',
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0,0 10px,10px -10px,-10px 0',
            }}
          >
            <canvas ref={canvasRef} className="max-h-[300px] max-w-full" />
          </div>
          <p className="mt-4 text-xs text-ink-500">透明背景 PNG，可直接用于文档、图片</p>
          <button className="btn-primary mt-5 w-full" disabled={!dataUrl} onClick={handleDownload}>
            <Download className="h-4 w-4" />
            下载印章
          </button>
        </div>
      </div>
    </div>
  )
}
