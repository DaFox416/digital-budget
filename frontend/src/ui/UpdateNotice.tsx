import { useRegisterSW } from 'virtual:pwa-register/react'

/**
 * Registers the service worker and, when a new version of the app is ready, offers to load
 * it. Never reloads on its own: that could lose a capture halfway through.
 */
export function UpdateNotice() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <div
      role="status"
      // At the top: the undo notices and the + button live at the bottom
      className="fixed inset-x-4 top-[calc(1rem+env(safe-area-inset-top))] z-40 flex items-center justify-between gap-3 rounded-xl bg-slate-900 p-3 text-sm text-white shadow-lg sm:right-4 sm:left-auto sm:w-96"
    >
      <p>Hay una versión nueva</p>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => {
            setNeedRefresh(false)
          }}
          className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10"
        >
          Después
        </button>
        <button
          type="button"
          // Activates the new service worker and reloads the page
          onClick={() => void updateServiceWorker(true)}
          className="rounded-lg px-3 py-1.5 font-semibold text-sky-300 hover:bg-white/10"
        >
          Actualizar
        </button>
      </div>
    </div>
  )
}
