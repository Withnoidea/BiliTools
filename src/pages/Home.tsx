import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ShieldCheck, Zap, Wallet, ArrowRight } from 'lucide-react'
import { categories, tools } from '../tools'
import { ToolIcon } from '../components/ToolIcon'
import type { ToolCategory } from '../types'

const features = [
  { icon: ShieldCheck, label: '本地处理', desc: '文件不上传服务器' },
  { icon: Zap, label: '即开即用', desc: '无需注册，秒开秒用' },
  { icon: Wallet, label: '完全免费', desc: '无广告，无隐藏收费' },
]

export function Home() {
  const [category, setCategory] = useState<ToolCategory | 'all'>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tools.filter((tool) => {
      const matchCategory = category === 'all' || tool.category === category
      const matchQuery =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.tags.some((tag) => tag.toLowerCase().includes(q))
      return matchCategory && matchQuery
    })
  }, [category, query])

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-brand-50/70 to-slate-50">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 text-center sm:py-20">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-4 py-1.5 text-sm font-medium text-brand-600 shadow-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
            常用工具，一站搞定
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-ink-900 sm:text-5xl">
            那些<span className="text-brand-500">不好搜</span>的工具
            <br className="hidden sm:block" />
            这里都有
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-500 sm:text-lg">
            图片压缩、格式转换、证件照、二维码……把常用的实用工具集中在一起，
            全部在浏览器本地完成，免费、干净、即开即用。
          </p>

          <div className="mx-auto mt-8 max-w-xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-300" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索工具，例如：压缩、证件照、PDF…"
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm shadow-card outline-none transition-all placeholder:text-ink-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {features.map((feature) => (
              <div key={feature.label} className="flex items-center gap-2 text-sm">
                <feature.icon className="h-5 w-5 text-brand-500" />
                <span className="font-semibold text-ink-900">{feature.label}</span>
                <span className="text-ink-500">· {feature.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 工具区 */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                category === cat.id
                  ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-600'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-900">
            {categories.find((c) => c.id === category)?.name}
            <span className="ml-2 text-sm font-normal text-ink-500">共 {filtered.length} 个工具</span>
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
            <Search className="h-10 w-10 text-ink-300" />
            <p className="mt-4 text-sm text-ink-500">没有找到相关工具，换个关键词试试</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((tool) => (
              <Link
                key={tool.id}
                to={`/tool/${tool.id}`}
                className="card group relative flex flex-col p-5 transition-all hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover"
              >
                {tool.badge && (
                  <span className="absolute right-4 top-4 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-600">
                    {tool.badge}
                  </span>
                )}
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${tool.accent} text-white shadow-sm`}>
                  <ToolIcon name={tool.icon} className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-ink-900">{tool.name}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-500">{tool.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {tool.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-ink-500">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <ArrowRight className="h-4 w-4 text-ink-300 transition-all group-hover:translate-x-1 group-hover:text-brand-500" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
