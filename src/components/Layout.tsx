import { Link, useLocation } from 'react-router-dom'
import { Sparkles, Github, Heart } from 'lucide-react'

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-ink-900">
              Bili<span className="text-brand-500">Tools</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm font-medium">
            <Link
              to="/"
              className={`rounded-lg px-3 py-2 transition-colors ${isHome ? 'text-brand-600' : 'text-ink-500 hover:text-brand-600'}`}
            >
              工具箱
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-ink-500 transition-colors hover:text-brand-600"
            >
              <Github className="h-4 w-4" />
              <span className="hidden sm:inline">开源</span>
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-sm font-semibold text-ink-900">
              Bili<span className="text-brand-500">Tools</span>
            </p>
            <p className="mt-1 text-xs text-ink-500">常用工具，一站搞定 · 文件只在你的浏览器里处理</p>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-ink-500">
            Made with <Heart className="h-3.5 w-3.5 fill-brand-500 text-brand-500" /> for everyone
          </p>
        </div>
      </footer>
    </div>
  )
}
