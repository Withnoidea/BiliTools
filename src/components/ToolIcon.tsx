import {
  Minimize2,
  FileImage,
  Images,
  Smartphone,
  Crop,
  IdCard,
  QrCode,
  ScanLine,
  Combine,
  ScanText,
  type LucideIcon,
} from 'lucide-react'

const iconMap: Record<string, LucideIcon> = {
  Minimize2,
  FileImage,
  Images,
  Smartphone,
  Crop,
  IdCard,
  QrCode,
  ScanLine,
  Combine,
  ScanText,
}

export function ToolIcon({ name, className }: { name: string; className?: string }) {
  const Icon = iconMap[name] ?? FileImage
  return <Icon className={className} />
}
