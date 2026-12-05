import { PersonalTokenCard } from "@/features/apiToken/components/PersonalTokenCard"
import { useState, type FC, type ReactNode } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { DialogLayer } from '@/shared/components/DialogLayer'
import { useSyncSetting } from '@/features/syncSetting/hooks/useSyncSetting'
import { Users, Tags, ChevronRight, PanelsTopLeft, Bell, CalendarDays, KeyRound, LogOut, X, type LucideIcon } from 'lucide-react'
import { Toast } from '@/shared/components/Toast'
import { useToast } from '@/shared/hooks/useToast'
import { SyncSettingCard } from '@/features/syncSetting/components/SyncSettingCard'
import { NotificationSettingCard } from '@/features/notification/components/NotificationSettingCard'
import type { SharedSpaceResponse, UserResponse } from '@/features/space/types/space.types'

import { CalendarViewTabs, type CalendarView } from './calendar/CalendarViewTabs'

interface Props {
  defaultView: CalendarView
  onDefaultViewChange: (view: CalendarView) => void
  space: SharedSpaceResponse | null
  members: UserResponse[]
  onOpenCategories?: () => void
}

function SyncStatus() {
  const { syncSetting, error } = useSyncSetting(false)
  if (error) return '확인 필요'
  if (!syncSetting) return <span className="block h-3 w-14 rounded bg-gray-100 motion-safe:animate-pulse"/>
  return syncSetting.syncEnabled ? '동기화 켜짐' : '동기화 꺼짐'
}

function Row({ icon: Icon, label, value, onClick }: { icon: LucideIcon; label: string; value?: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-gray-50">
    <Icon size={20} className="shrink-0 text-indigo-600"/>
    <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
    <span className="text-sm text-gray-500">{value}</span>
    <ChevronRight size={18} className="text-gray-400"/>
  </button>
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <section>
    <h2 className="mb-2 px-3 text-sm font-semibold text-gray-600">{title}</h2>
    <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white">{children}</div>
  </section>
}

export const SettingsPage: FC<Props> = ({ space, members, onOpenCategories, defaultView, onDefaultViewChange }) => {
  const { toast, showToast, hideToast } = useToast()

  const { section } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const open = (page: string) => navigate('/settings/' + page, { state: { settingsOrigin: location.state?.settingsOrigin ?? '/settings' } })
  const [editingView, setEditingView] = useState(false)

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    window.location.replace('/')
  }

  const handleCopyCode = async () => {
    if (!space?.inviteCode) return
    try {
      await navigator.clipboard.writeText(space.inviteCode)
      showToast('초대 코드가 복사되었습니다!', 'success')
    } catch {
      showToast('복사에 실패했습니다. 직접 선택해서 복사해주세요.', 'error')
    }
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {section === 'space' && space ? <>
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4">공간 정보</h3>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600 block mb-1">공간 이름</label>
              <div className="text-base text-gray-900">{space?.name}</div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600 block mb-1">초대 코드</label>
              <div className="flex items-center gap-2">
                <code className="bg-gray-100 px-3 py-2 rounded text-sm font-mono text-[#4F46E5] flex-1">
                  {space?.inviteCode}
                </code>
                <button
                  onClick={handleCopyCode}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded text-sm font-medium text-gray-700 transition-colors"
                >
                  복사
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#4F46E5]" /> 함께하는 멤버
          </h3>

          <div className="space-y-3">
            {members?.map((member) => (
              <div key={member.email} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 rounded-full gradient-bg flex items-center justify-center text-white font-bold shrink-0">
                  {member.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-gray-900">{member.name}</div>
                  <div className="text-xs text-gray-500 truncate">{member.email}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </> : section === 'sync' ? <SyncSettingCard/>
        : section === 'notifications' ? <NotificationSettingCard/>
        : section === 'tokens' && space ? <PersonalTokenCard key={space.id} spaceId={space.id} spaceName={space.name}/>
        : <div className="space-y-5 px-2 py-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {space && <div className="rounded-2xl border border-gray-100 bg-white">
            <Row icon={Users} label={space.name} value={`멤버 ${members.length}명`} onClick={() => open('space')}/>
          </div>}
          <Group title="일반">
            <Row icon={PanelsTopLeft} label="앱 시작 화면" value={defaultView === 'calendar' ? '달력' : '목록'} onClick={() => setEditingView(true)}/>
            <Row icon={Bell} label="알림 설정" onClick={() => open('notifications')}/>
          </Group>
          {onOpenCategories && <Group title="가계부">
            <Row icon={Tags} label="카테고리·예산 관리" onClick={onOpenCategories}/>
          </Group>}
          <Group title="외부 연동">
            <Row icon={CalendarDays} label="Google 캘린더" value={<SyncStatus/>} onClick={() => open('sync')}/>
            {space && <Row icon={KeyRound} label="API 토큰 관리" onClick={() => open('tokens')}/>}
          </Group>
          <Group title="계정">
            <button type="button" onClick={handleLogout} className="flex min-h-14 w-full items-center gap-3 px-4 text-gray-700"><LogOut size={20}/>로그아웃</button>
          </Group>
          <footer className="text-center text-xs text-gray-500">앱 버전 {import.meta.env.VITE_APP_VERSION || '개발 버전'}</footer>
          {editingView && <DialogLayer label="앱 시작 화면" dismissOnBackdrop onDismiss={() => setEditingView(false)}>
            <div className="fixed inset-x-0 bottom-0 rounded-t-2xl bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:static md:w-96 md:rounded-2xl md:pb-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">앱 시작 화면</h2>
                <button type="button" aria-label="닫기" className="grid size-11 place-items-center" onClick={() => setEditingView(false)}><X size={20}/></button>
              </div>
              <p className="mb-4 text-sm text-gray-600">이 기기에서 앱을 열 때 표시할 화면을 선택하세요.</p>
              <CalendarViewTabs value={defaultView} onChange={view => {
                setEditingView(false)
                try {
                  onDefaultViewChange(view)
                } catch {
                  showToast('기본 보기를 저장하지 못했어요. 브라우저 저장 설정을 확인해 주세요.', 'error')
                }
              }}/>
            </div>
          </DialogLayer>}
        </div>}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  )
}
