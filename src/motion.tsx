import { useEffect, useRef, useState, type ReactNode } from 'react'

export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  return <div ref={ref} data-in={seen} style={{ transitionDelay: delay + 'ms' }} className={'reveal ' + className}>{children}</div>
}

export function useTitle(title: string) {
  useEffect(() => { document.title = title + ' · BENCH' }, [title])
}
