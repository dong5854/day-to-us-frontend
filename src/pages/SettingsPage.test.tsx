import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Layout } from '@/shared/components/Layout'
import { SettingsPage } from './SettingsPage'

vi.mock('@/features/syncSetting/components/SyncSettingCard', () => ({ SyncSettingCard: () => null }))
vi.mock('@/features/notification/components/NotificationSettingCard', () => ({ NotificationSettingCard: () => null }))

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})

it('로그아웃 버튼을 누르면 인증 토큰을 지우고 앱을 다시 열어 로그인 상태를 초기화한다', () => {
  localStorage.setItem('accessToken', 'test-token')
  localStorage.setItem('unrelated-preference', 'keep')
  const replace = vi.spyOn(window.location, 'replace').mockImplementation(() => {})
  render(<MemoryRouter><SettingsPage space={null} members={[]} defaultView="calendar" onDefaultViewChange={vi.fn()} /></MemoryRouter>)

  fireEvent.click(screen.getByRole('button', { name: '로그아웃' }))

  expect(localStorage.getItem('accessToken')).toBeNull()
  expect(localStorage.getItem('unrelated-preference')).toBe('keep')
  expect(replace).toHaveBeenCalledWith('/')
})

vi.mock('@/features/syncSetting/hooks/useSyncSetting', () => ({ useSyncSetting: () => ({ syncSetting: { syncEnabled: true } }) }))

it('공간 상세에서만 초대 코드를 표시하고 목록으로 돌아와 시작 화면을 선택한다', () => {
  const change = vi.fn()
  const space = { id: 's', name: '우리 공간', inviteCode: 'invite123' }
  render(<MemoryRouter initialEntries={['/settings']}><Layout space={space} hasSpace>
    <Routes><Route path="/settings/:section?" element={<SettingsPage space={space} members={[]} defaultView="calendar" onDefaultViewChange={change}/>}/></Routes>
  </Layout></MemoryRouter>)
  expect(screen.queryByText(space.inviteCode)).toBeNull()
  expect(screen.getByText('동기화 켜짐')).toBeTruthy()
  const main = screen.getByRole('main')
  main.scrollTop = 160
  fireEvent.scroll(main)
  fireEvent.click(screen.getByText(space.name))
  expect(screen.getByText(space.inviteCode)).toBeTruthy()
  expect(main.scrollTop).toBe(0)
  const start = () => fireEvent.touchStart(main, { touches: [{ clientX: 40, clientY: 120 }] })
  const end = () => fireEvent.touchEnd(main, { changedTouches: [{ clientX: 180, clientY: 125 }] })
  start()
  fireEvent.touchCancel(main)
  end()
  start()
  fireEvent.touchMove(main, { touches: [{ clientX: 45, clientY: 220 }] })
  end()
  expect(screen.getByText(space.inviteCode)).toBeTruthy()
  start()
  end()
  expect(main.scrollTop).toBe(160)
  fireEvent.click(screen.getByText('앱 시작 화면'))
  fireEvent.click(screen.getByText('목록'))
  expect(change).toHaveBeenCalledWith('list')
  expect(screen.queryByRole('dialog')).toBeNull()
})
