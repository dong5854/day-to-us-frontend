import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PensionTaxCard } from './PensionTaxCard'
afterEach(() => { cleanup(); vi.useRealTimers() })
it('IRP만 한도를 채워도 완료하고 입력이 없으면 부족 경고를 만들지 않는다', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-11-20T00:00:00Z'))
  render(<PensionTaxCard/>)
  expect(screen.queryByText(/남았어요/)).toBeNull()
  fireEvent.click(screen.getByText('계산·공제 안내'))
  fireEvent.change(screen.getByLabelText('연금저축 확인 납입액 (원)'), { target: { value: '0' } })
  fireEvent.change(screen.getByLabelText('IRP·DC 본인 추가 납입액 (원)'), { target: { value: '9000000' } })
  expect(screen.getByText('올해 일반 공제 한도를 채웠어요')).toBeTruthy()
})
it('기간 종료 후 추가 납입을 유도하지 않고 신고 확인을 안내한다', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2027-01-01T00:00:00Z'))
  render(<PensionTaxCard/>)
  expect(screen.getByText(/납입 기간 종료/)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('연금저축 확인 납입액 (원)'), { target: { value: '0' } })
  fireEvent.change(screen.getByLabelText('IRP·DC 본인 추가 납입액 (원)'), { target: { value: '0' } })
  expect(screen.queryByLabelText(/마감 전 추가/)).toBeNull()
})
it('서버의 확인 납입액으로 집계하며 인출이 있으면 계산을 보류한다', () => {
  const { rerender } = render(<PensionTaxCard annual={{ pension: 6_000_000, retirement: 3_000_000, unconfirmed: 1, review: false }}/>)
  expect(screen.getByText('올해 일반 공제 한도를 채웠어요')).toBeTruthy()
  expect(screen.getByText(/확인이 필요한 기록 1건/)).toBeTruthy()
  rerender(<PensionTaxCard annual={{ pension: 6_000_000, retirement: 3_000_000, unconfirmed: 1, review: true }}/>)
  expect(screen.queryByText('올해 일반 공제 한도를 채웠어요')).toBeNull()
  expect(screen.getByText(/자동 공제 계산을 보류/)).toBeTruthy()
})

it('기본 화면은 계산과 안내를 하나의 접힌 메뉴로 묶는다', () => {
  const { container } = render(<PensionTaxCard/>)
  const outer = container.querySelector('section > details')
  expect(container.querySelectorAll('section > details')).toHaveLength(1)
  expect((outer as HTMLDetailsElement).open).toBe(false)
  expect(outer?.querySelector('summary')?.textContent).toContain('계산·공제 안내')
  fireEvent.click(screen.getByText('계산·공제 안내'))
  expect(screen.getByLabelText('연금저축 확인 납입액 (원)')).toBeTruthy()
})

it('미확인 납입은 계산에서 제외한 이유와 확인 방법을 표시한다', () => {
  render(<PensionTaxCard annual={{ pension: 0, retirement: 0, unconfirmed: 1, review: false }}/>)
  expect(screen.getByText(/한도까지.*9,000,000/)).toBeTruthy()
  expect(screen.getByText('본인 납입 확인을 마친 기록 기준입니다.')).toBeTruthy()
  expect(screen.getByText(/확인이 필요한 기록 1건은 공제 계산에서 제외/)).toBeTruthy()
})
