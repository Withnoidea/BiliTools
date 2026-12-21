import { useEffect, useState } from 'react'

interface BlobThumbProps {
  blob: Blob
  alt?: string
  className?: string
}

/** 把 File/Blob 渲染为图片缩略图，组件卸载时自动释放 objectURL */
export function BlobThumb({ blob, alt = '', className = '' }: BlobThumbProps) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [blob])

  if (!url) return <div className={className} />
  return <img src={url} alt={alt} className={className} />
}
