import { useEffect, useState } from 'react'

// Long enough to notice it and reach the button on a phone
export const UNDO_MS = 8000

interface UndoNoticeProps {
  // What was deleted: "Movimiento borrado"
  label: string
  // The delete is still on its way: undoing now would find nothing to restore
  deleting: boolean
  // The delete failed (the row is back in the list)
  deleteError: Error | null
  // Restores it: null once undone, or why it couldn't be (one step per line)
  onUndo: () => Promise<string | null>
  onClose: () => void
}

/** "<label> · Deshacer", for a few seconds after a delete. Errors stay until closed. */
export function UndoNotice({ label, deleting, deleteError, onUndo, onClose }: UndoNoticeProps) {
  const [undoing, setUndoing] = useState(false)
  const [undoError, setUndoError] = useState<string | null>(null)
  // The steps to fix a refused undo take a while to read
  const stays = undoing || undoError !== null || deleteError !== null

  useEffect(() => {
    if (stays) return
    const timer = setTimeout(onClose, UNDO_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [stays, onClose])

  async function undo() {
    setUndoing(true)
    const refused = await onUndo()
    setUndoing(false)
    if (refused === null) onClose()
    else setUndoError(refused)
  }

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 rounded-xl bg-slate-900 p-3 text-sm text-white shadow-lg sm:right-auto sm:bottom-4 sm:w-96"
    >
      {deleteError ? (
        <p>No se pudo borrar: {deleteError.message}</p>
      ) : undoError ? (
        <div className="space-y-2" role="alert">
          {undoError.split('\n').map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p>{label}</p>
          <button
            type="button"
            onClick={() => void undo()}
            disabled={deleting || undoing}
            className="rounded-lg px-3 py-1.5 font-semibold text-sky-300 hover:bg-white/10 disabled:opacity-60"
          >
            {undoing ? 'Deshaciendo…' : 'Deshacer'}
          </button>
        </div>
      )}
      {stays && !undoing && (
        <button
          type="button"
          onClick={onClose}
          className="mt-2 rounded-lg px-3 py-1.5 text-slate-300 ring-1 ring-white/20 hover:bg-white/10"
        >
          Cerrar
        </button>
      )}
    </div>
  )
}
