import { LoadingSpinner } from '@/shared/components/LoadingSpinner'
import { formatCurrency } from '@/shared/utils/format'
import { PensionConnections } from '@/features/savings/components/PensionConnections'
import { CalendarCategoryTabs, type CalendarFilter } from './calendar/CalendarCategoryTabs'
import { useState } from 'react'
import { CalendarMonthHeader } from './calendar/CalendarMonthHeader'
import type { CalendarView } from './calendar/CalendarViewTabs'
import { CalendarGridView } from './calendar/CalendarGridView'
import { buildDateStr } from '@/shared/utils/dateUtils'
import { useSwipe } from '@/shared/hooks/useSwipe'
import { useNavigate } from 'react-router-dom'
import { useSavings } from '@/features/savings/hooks/useSavings'
import { usePensionYear } from '@/features/savings/hooks/usePensionYear'
import { PensionTaxCard } from '@/features/savings/components/PensionTaxCard'
import { SavingsList, SavingsRecordRow } from '@/features/savings/components/SavingsList'
import { SavingsForm } from '@/features/savings/components/SavingsForm'
import { PENSION_YEAR } from '@/features/savings/utils/pension'
import type { SavingsSelection } from '@/features/savings/types/savings.types'
import { Modal } from '@/shared/components/Modal'
import { Select } from '@/shared/components/Select'

interface Props {
  spaceId: string
  onOpenCategory?: (filter: CalendarFilter) => void
  currentDate?: Date
  onDateChange?: (date: Date) => void
  activeView?: CalendarView
  onViewChange?: (view: CalendarView) => void
}
export function PensionPage({ spaceId, onOpenCategory, currentDate, onDateChange }: Props) {
  const navigate = useNavigate()
  const [localDate, setLocalDate] = useState(() => new Date())
  const date = currentDate ?? localDate
  const setDate = (value: Date) => { setLocalDate(value); onDateChange?.(value) }
  const [view, setView] = useState<CalendarView>('list')
  const [selectedDay, setSelectedDay] = useState('')
  const [owner, setOwner] = useState('')
  const [selection, setSelection] = useState<SavingsSelection | null>(null)
  const year = date.getFullYear()
  const savings = useSavings(spaceId, year, date.getMonth() + 1, 'pension')
  const annual = usePensionYear(spaceId, year, savings.data)
  const selectedOwner = owner || savings.members[0]?.email || ''
  const accounts = annual.accounts.filter(account => account.ownerEmail === selectedOwner)
  const totals = {
    pension: accounts.filter(a => a.kind === 'PENSION_SAVINGS').reduce((sum, a) => sum + a.confirmedDeposits, 0),
    retirement: accounts.filter(a => a.kind !== 'PENSION_SAVINGS').reduce((sum, a) => sum + a.confirmedDeposits, 0),
    unconfirmed: accounts.reduce((sum, a) => sum + a.unconfirmedCount, 0),
    review: accounts.some(a => a.hasWithdrawals),
  }
  const ownerControl = savings.members.length > 0 && <div className="flex items-center justify-end min-w-0"><label htmlFor="pension-owner" className="sr-only">절세 현황</label><Select id="pension-owner" size="sm" className="w-40 max-w-full" value={selectedOwner} onChange={setOwner} options={savings.members.map(m => ({ value: m.email, label: savings.members.some(other => other.email !== m.email && other.name.split(' (')[0] === m.name.split(' (')[0]) ? m.name : m.name.split(' (')[0] }))}/></div>
  const changeMonth = (offset: number) => setDate(new Date(year, date.getMonth() + offset, 1))
  const swipeHandlers = useSwipe({ onSwipeLeft: () => changeMonth(1), onSwipeRight: () => changeMonth(-1) })
  const monthHeader = <CalendarMonthHeader year={year} month={date.getMonth()} view={view} onViewChange={setView}
      onPrevMonth={() => changeMonth(-1)} onNextMonth={() => changeMonth(1)} onToday={() => setDate(new Date())} />
  return <div className="flex flex-col min-h-full pb-[calc(2rem+env(safe-area-inset-bottom))]">
    <div className="mb-4 space-y-3">

    <CalendarCategoryTabs selected="pension" onSelect={category => {
      if (category === 'pension') return
      if (onOpenCategory) onOpenCategory(category)
      else navigate('/')
    }}/>
    </div>
    {view === 'calendar' && monthHeader}
    {view === 'calendar' ? <div {...swipeHandlers} className="flex-1 flex flex-col touch-pan-y">
      {savings.error && <p role="alert" className="text-sm text-red-600">{savings.error} <button onClick={() => void savings.refetch()} className="underline">다시 시도</button></p>}
      <CalendarGridView currentDate={date} year={year} month={date.getMonth()}
        daysInMonth={new Date(year, date.getMonth() + 1, 0).getDate()} startingDayOfWeek={new Date(year, date.getMonth(), 1).getDay()}
        filterType="savings" savingsLabel="연금" savingsRecords={savings.data?.records ?? []} entries={[]} schedules={[]} eventBars={[]}
        onDateClick={(y, m, d) => setSelectedDay(buildDateStr(y, m, d))} onEditEntry={() => {}} onEditSchedule={() => {}}/>
    </div> : <SavingsList pension recordHeader={monthHeader} accountHeader={<PensionConnections key={spaceId} spaceId={spaceId} savings={savings} onAddAccount={() => setSelection({ type: 'plan' })}/>} savings={savings} onSelect={setSelection}>

    {savings.data && savings.data.plans.length > 0 && <>
    <section className="rounded-2xl bg-white p-5">
      <h2 className="text-sm text-gray-600">우리 연금 합계</h2>
      <strong className="mt-1 block text-3xl tracking-tight">{formatCurrency(savings.data.balance)}</strong>
      <p className="mt-2 text-xs text-gray-500">{savings.data.balanceDate}까지 등록한 기록 기준 · 실제 평가액과 다를 수 있어요</p>
    </section>
    {(annual.loading || annual.refreshing) && <LoadingSpinner label="연간 납입 내역을 확인하고 있어요."/>}
    {annual.error && <p role="alert" className="text-red-700">{annual.error} <button className="underline" onClick={() => void savings.refetch()}>다시 시도</button></p>}
    {!annual.loading && !annual.error && year === PENSION_YEAR && <PensionTaxCard ownerControl={ownerControl} key={`${spaceId}:${selectedOwner}:${year}`} annual={accounts.length ? totals : undefined}/>}
    {year !== PENSION_YEAR && <p className="text-sm text-gray-600">{year}년 납입 기록입니다. 절세 계산은 세법을 확인한 {PENSION_YEAR}년에 제공됩니다.</p>}
    </>}
    </SavingsList>}
    <Modal label={selectedDay + " 연금 내역"} isOpen={!!selectedDay} onClose={() => setSelectedDay('')}>
      <div className="p-5 space-y-3">
        <h2 className="pr-8 text-lg font-semibold">{selectedDay} 연금 내역</h2>
        {(savings.data?.records ?? []).filter(record => record.date === selectedDay).map(record => <SavingsRecordRow key={record.id} record={record} onClick={() => {
          const plan = savings.data?.plans.find(p => p.id === record.planId)
          if (!plan) return
          setSelectedDay(''); setSelection(record.planned ? { type: 'plan', plan } : { type: 'record', plan, record })
        }}/>) }
        {!savings.data?.records.some(record => record.date === selectedDay) && <p className="text-sm text-gray-500">납입·인출 내역이 없습니다.</p>}
        <button type="button" className="min-h-11 w-full rounded-lg bg-indigo-50 text-indigo-700" onClick={() => { setSelectedDay(''); setView('list') }}>연금 계좌와 절세 현황 보기</button>
      </div>
    </Modal>
    <Modal label="연금 계좌·기록" formLayout isOpen={selection !== null} onClose={() => setSelection(null)}>
      {selection && <SavingsForm pension selection={selection} savings={savings} onClose={() => setSelection(null)}/>}
    </Modal>
  </div>
}
