import { useEffect, useState } from 'react'
import { listPushDevices, testPush } from '../api/push.js'
import { getErrorMessage } from '../api/client.js'
import { currentSubscription, disablePush, enablePush, readPushState } from '../utils/push.js'

async function loadPush(withDevices) {
  const state = await readPushState().catch(() => 'unsupported')
  if (!withDevices) return { state, devices: null }
  const subscription = await currentSubscription().catch(() => null)
  const devices = await listPushDevices(subscription?.endpoint).catch(() => null)
  return { state, devices }
}

// Bật / tắt / gửi thử thông báo đơn mới trên máy đang dùng; withDevices: kèm danh sách các máy đang nhận.
export default function usePush({ withDevices = false } = {}) {
  const [{ state, devices }, setInfo] = useState({ state: 'loading', devices: null })
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null) // { tone: 'ok' | 'error', text }

  useEffect(() => {
    let ignore = false
    loadPush(withDevices).then((next) => {
      if (!ignore) setInfo(next)
    })
    return () => {
      ignore = true
    }
  }, [withDevices, version])

  async function run(action, success) {
    setBusy(true)
    setNotice(null)
    try {
      const text = await action()
      if (text ?? success) setNotice({ tone: 'ok', text: text ?? success })
    } catch (failure) {
      setNotice({ tone: 'error', text: getErrorMessage(failure) })
    } finally {
      setBusy(false)
      setVersion((value) => value + 1)
    }
  }

  const enable = () =>
    run(async () => {
      const result = await enablePush()
      if (result === 'denied') return null
      if (result !== 'on') throw new Error('Bạn chưa bấm Cho phép. Bấm Bật thông báo lần nữa rồi chọn Cho phép.')
      return 'Đã bật. Từ giờ có đơn mới máy này sẽ báo.'
    })

  const disable = () => run(disablePush, 'Đã tắt thông báo trên máy này.')

  const test = () =>
    run(async () => {
      const subscription = await currentSubscription()
      if (!subscription) throw new Error('Máy này chưa bật thông báo.')
      await testPush(subscription.endpoint)
      return 'Đã gửi thử, vài giây nữa máy sẽ hiện thông báo.'
    })

  return { state, devices, busy, notice, enable, disable, test }
}
