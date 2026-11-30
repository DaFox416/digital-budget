import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UpdateNotice } from './UpdateNotice'

const sw = vi.hoisted(() => ({
  needRefresh: false,
  setNeedRefresh: vi.fn(),
  updateServiceWorker: vi.fn(() => Promise.resolve()),
}))

// The real hook registers a service worker, which jsdom doesn't have
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [sw.needRefresh, sw.setNeedRefresh],
    offlineReady: [false, vi.fn()],
    updateServiceWorker: sw.updateServiceWorker,
  }),
}))

describe('UpdateNotice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows nothing while the app is up to date', () => {
    sw.needRefresh = false
    render(<UpdateNotice />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('loads the new version only when asked', async () => {
    sw.needRefresh = true
    render(<UpdateNotice />)

    expect(screen.getByRole('status')).toHaveTextContent('Hay una versión nueva')
    expect(sw.updateServiceWorker).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true)
  })
})
