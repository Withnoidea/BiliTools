import { lazy, type ComponentType } from 'react'

/**
 * 工具 id → 组件 的懒加载映射。新增工具时在此注册。
 * 使用 lazy 让各工具按需加载，首页保持轻量。
 */
export const toolComponents: Record<string, ComponentType> = {
  'image-compress': lazy(() => import('./image/ImageCompress').then((m) => ({ default: m.ImageCompress }))),
  'image-format': lazy(() => import('./image/ImageFormat').then((m) => ({ default: m.ImageFormat }))),
  'image-to-pdf': lazy(() => import('./image/ImageToPdf').then((m) => ({ default: m.ImageToPdf }))),
  'heic-to-jpg': lazy(() => import('./image/HeicToJpg').then((m) => ({ default: m.HeicToJpg }))),
  'image-resize': lazy(() => import('./image/ImageResize').then((m) => ({ default: m.ImageResize }))),
  'id-photo': lazy(() => import('./image/IdPhoto').then((m) => ({ default: m.IdPhoto }))),
  'qr-generate': lazy(() => import('./qrcode/QrGenerate').then((m) => ({ default: m.QrGenerate }))),
  'qr-decode': lazy(() => import('./qrcode/QrDecode').then((m) => ({ default: m.QrDecode }))),
  'pdf-merge-split': lazy(() => import('./pdf/PdfMergeSplit').then((m) => ({ default: m.PdfMergeSplit }))),
  'pdf-compress': lazy(() => import('./pdf/PdfCompress').then((m) => ({ default: m.PdfCompress }))),
  ocr: lazy(() => import('./image/Ocr').then((m) => ({ default: m.Ocr }))),
  'seal-generator': lazy(() => import('./image/SealGenerator').then((m) => ({ default: m.SealGenerator }))),
}
