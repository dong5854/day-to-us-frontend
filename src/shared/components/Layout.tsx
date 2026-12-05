import { useLayoutEffect, useRef, useState, type FC, type ReactNode } from 'react'
import { Settings, ArrowLeft } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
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
  const scrollPositions = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const main = mainRef.current
    if (!main) return
    const positions = scrollPositions.current
    main.scrollTop = positions.get(location.pathname) ?? 0
    return () => { positions.set(location.pathname, main.scrollTop) }
  }, [location.pathname])

  const settingsDetail = location.pathname.startsWith('/settings/') && location.pathname !== '/settings/'
  const isSettingsPage = location.pathname === '/settings' || location.pathname.startsWith('/settings/')
  const isDetailPage = location.pathname === '/categories'

  return (
    <div className="h-dvh flex flex-col bg-gray-50 overflow-hidden">
      <header 
        className={`bg-[#4F46E5] text-white shadow-md sticky top-0 z-50 shrink-0 ${isDetailPage ? 'py-2' : 'py-6'}`}
        style={{ paddingTop: `max(${isDetailPage ? '0.5rem' : '1.5rem'}, env(safe-area-inset-top))` }}
      >
        {isDetailPage ? <div ref={setHeaderTarget} className="container mx-auto px-2 md:px-4 min-h-11" /> : <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isSettingsPage && hasSpace && (
                <button
                  aria-label={settingsDetail ? '설정 목록으로' : '홈으로'}
                  onClick={() => settingsDetail && location.state?.fromSettings ? navigate(-1) : navigate(settingsDetail ? '/settings' : '/', { replace: true })}
                  className="mr-1 p-2 rounded-full hover:bg-white/20 transition-colors"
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
                onClick={() => navigate('/settings')}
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
        className="flex-1 overflow-y-auto container mx-auto px-2 md:px-4 py-2 md:py-8"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      ><LayoutSlotsContext.Provider value={{ headerTarget, contentRef: mainRef }}>{children}</LayoutSlotsContext.Provider></main>
    </div>
  )
}
