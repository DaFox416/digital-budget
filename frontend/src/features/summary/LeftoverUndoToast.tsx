import { useUndoLeftoverRelease } from '../../api/mutations'
import { UndoNotice } from '../../ui/UndoNotice'

interface LeftoverUndoToastProps {
  // The release to undo, from the POST's answer
  id: string
  onClose: () => void
}

/** "Sobrante liberado · Deshacer", for a few seconds after a release. */
export function LeftoverUndoToast({ id, onClose }: LeftoverUndoToastProps) {
  const undoRelease = useUndoLeftoverRelease()

  async function undo(): Promise<string | null> {
    try {
      await undoRelease.mutateAsync(id)
      return null
    } catch (caught) {
      return caught instanceof Error
        ? `No se pudo deshacer: ${caught.message}`
        : 'No se pudo deshacer. Revisa tu conexión.'
    }
  }

  // The release already finished when the notice shows: nothing is on its way
  return (
    <UndoNotice
      label="Sobrante liberado"
      deleting={false}
      deleteError={null}
      onUndo={undo}
      onClose={onClose}
    />
  )
}
