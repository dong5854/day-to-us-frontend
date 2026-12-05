import { useLayoutEffect, useRef, useState, type FC, type ReactNode } from 'react'
import { Settings, ArrowLeft } from 'lucide-react'
import { useNavigate, useLocation, useNavigationType } from 'react-router-dom'
import type { SharedSpaceResponse } from '@/features/space/types/space.types'
import { LayoutSlotsContext } from './LayoutSlotsContext'

interface Props {
  children: ReactNode
  space: SharedSpaceResponse | null
  hasSpace: boolean
}

export const Layout: FC<Props> = ({ children, space, hasSpace }) => {
  const navigate = useNavigate()
  const location = useLocation()
  
  const mainRef = useRef<HTMLElement>(null)
  const [headerTarget, setHeaderTarget] = useState<HTMLDivElement | null>(null)
  const navigation = useNavigationType()
  const scrollPositions = useRef(new Map<string, number>())
  const previousPath = useRef(location.pathname)
  const start = useRef<{ x: number; y: number } | null>(null)
  const isSettingsPage = location.pathname === '/settings' || location.pathname.startsWith('/settings/')
  const settingsDetail = isSettingsPage && !!location.pathname.split('/')[2]
  const finishNavigation = useRef<(() => void) | null>(null)
  const back = () => {
    if (location.state?.settingsOrigin) navigate(-1)
    else navigate(settingsDetail ? '/settings' : '/', { replace: true })
  }

  const swipeBack = () => {
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      back()
      return
    }
    // History traversal is asynchronous. Capture the destination after React restores its scroll.
    const root = document.documentElement
    root.classList.add('settings-exit')
    const transition = document.startViewTransition(() => new Promise<void>(resolve => {
      // Release the snapshot even if history traversal is interrupted.
      const timeout = window.setTimeout(resolve, 500)
      finishNavigation.current = () => {
        window.clearTimeout(timeout)
        resolve()
      }
      back()
    }))
    void transition.finished.finally(() => root.classList.remove('settings-exit'))
  }

  useLayoutEffect(() => {
    const main = mainRef.current
    if (!main) return
    const previous = previousPath.current
    previousPath.current = location.pathname
    start.current = null
    if (previous === location.pathname) return
    main.scrollTop = scrollPositions.current.get(location.pathname) ?? 0
    finishNavigation.current?.()
    finishNavigation.current = null
    if (!isSettingsPage) return
    const depth = (path: string) => path.startsWith('/settings') ? path.split('/').filter(Boolean).length : 0
    const entering = navigation === 'PUSH' || (navigation === 'POP' && depth(location.pathname) > depth(previous))
    if (!entering) return
    const slide = 'motion-safe:animate-stack-in'
    // Restart the animation on consecutive pushes or pops without remounting the page.
    void main.offsetWidth
    main.classList.add(slide)
    return () => main.classList.remove(slide)
  }, [location.pathname, navigation, isSettingsPage])

  const isDetailPage = location.pathname === '/categories'

  return (
    <div className="h-dvh flex flex-col bg-gray-50 overflow-hidden"
      onTouchStart={event => {
        start.current = null
        if (!isSettingsPage || event.touches.length !== 1 || document.querySelector('dialog[open]')) return
        if ((event.target as Element).closest('input, textarea, select, [contenteditable], [role="slider"]')) return
        const touch = event.touches[0]
        start.current = { x: touch.clientX, y: touch.clientY }
      }}
      onTouchMove={event => {
        const origin = start.current
        if (!origin) return
        const touch = event.touches[0]
        const dy = Math.abs(touch.clientY - origin.y)
        if (event.touches.length !== 1 || (dy > 12 && dy > Math.abs(touch.clientX - origin.x))) start.current = null
      }}
      onTouchCancel={() => { start.current = null }}
      onTouchEnd={event => {
        const origin = start.current
        start.current = null
        if (!origin || event.defaultPrevented || document.querySelector('dialog[open]')) return
        const touch = event.changedTouches[0]
        const dx = touch.clientX - origin.x
        if (dx < 72 || dx <= 2 * Math.abs(touch.clientY - origin.y)) return
        // Native edge gestures already provide their own transition.
        if (origin.x < 24) back()
        else swipeBack()
      }}
    >
      <header 
        className={`bg-[#4F46E5] text-white shadow-md sticky top-0 z-50 shrink-0 ${isDetailPage ? 'py-2' : 'py-6'}`}
        style={{ paddingTop: `max(${isDetailPage ? '0.5rem' : '1.5rem'}, env(safe-area-inset-top))` }}
      >
        {isDetailPage ? <div ref={setHeaderTarget} className="container mx-auto px-2 md:px-4 min-h-11" /> : <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isSettingsPage && hasSpace && (
                <button
                  aria-label="이전 화면으로 돌아가기"
                  onClick={back}
                  className="sr-only focus:not-sr-only md:not-sr-only md:p-2 rounded-full hover:bg-white/20 transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
              )}
              <div>
                <h1 className="text-2xl md:text-3xl font-medium tracking-wide font-header">
                  {isSettingsPage ? '설정' : hasSpace && space ? space.name : '달력'}
                </h1>
              </div>
            </div>

            {/* Settings Button */}
            {!isSettingsPage && hasSpace && (
              <button
                onClick={() => navigate('/settings', { state: { settingsOrigin: location.pathname } })}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
                title="설정"
              >
                <Settings className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>}
      </header>

      <main ref={mainRef}
        onScroll={event => scrollPositions.current.set(location.pathname, event.currentTarget.scrollTop)}
        className="flex-1 overflow-y-auto container mx-auto px-2 md:px-4 py-2 md:py-8"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      ><LayoutSlotsContext.Provider value={{ headerTarget, contentRef: mainRef }}>{children}</LayoutSlotsContext.Provider></main>
    </div>
  )
}
