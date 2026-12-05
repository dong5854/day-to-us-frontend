import { useState, useEffect, useCallback } from 'react'
import { syncSettingApi } from '../api/syncSettingApi'
import type {
  SyncSettingRequest,
  SyncSettingResponse,
  GoogleCalendarListEntry,
} from '../types/syncSetting.types'

export const useSyncSetting = (includeCalendars = true) => {
  const [syncSetting, setSyncSetting] = useState<SyncSettingResponse | null>(null)
  const [calendars, setCalendars] = useState<GoogleCalendarListEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [calendarsLoading, setCalendarsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSyncSetting = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await syncSettingApi.get()
      setSyncSetting(data)
    } catch (err) {
      setError('동기화 설정을 불러오는데 실패했습니다.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchGoogleCalendars = useCallback(async () => {
    try {
      setCalendarsLoading(true)
      const data = await syncSettingApi.getGoogleCalendars()
      if (!Array.isArray(data)) {
        throw new Error('캘린더 데이터가 올바른 배열 형식이 아닙니다.')
      }
      setCalendars(data)
    } catch (err) {
      console.error('Google 캘린더 목록을 불러오는데 실패했습니다.', err)
      setError('Google 캘린더 목록을 불러오는데 실패했습니다.')
    } finally {
      setCalendarsLoading(false)
    }
  }, [])

  const updateSyncSetting = useCallback(async (data: SyncSettingRequest) => {
    try {
      setError(null)
      const updated = await syncSettingApi.update(data)
      setSyncSetting(updated)
      return updated
    } catch (err) {
      setError('동기화 설정 변경에 실패했습니다.')
      throw err
    }
  }, [])

  const syncNow = useCallback(async () => {
    try {
      setError(null)
      await syncSettingApi.syncNow()
    } catch (err) {
      setError('동기화 실행에 실패했습니다.')
      throw err
    }
  }, [])

  useEffect(() => {
    fetchSyncSetting()
    if (includeCalendars) fetchGoogleCalendars()
  }, [fetchSyncSetting, fetchGoogleCalendars, includeCalendars])

  return {
    syncSetting,
    calendars,
    loading,
    calendarsLoading,
    error,
    fetchSyncSetting,
    fetchGoogleCalendars,
    updateSyncSetting,
    syncNow,
  }
}
