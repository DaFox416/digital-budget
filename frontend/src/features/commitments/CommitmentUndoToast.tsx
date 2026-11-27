import { useRestoreCommitment } from '../../api/mutations'
import { UndoNotice } from '../../ui/UndoNotice'

interface CommitmentUndoToastProps {
  id: string
  deleting: boolean
  deleteError: Error | null
  onClose: () => void
}

/** "Apartado borrado · Deshacer", for a few seconds after a delete. */
export function CommitmentUndoToast({
  id,
  deleting,
  deleteError,
  onClose,
}: CommitmentUndoToastProps) {
  const restore = useRestoreCommitment()

  async function undo(): Promise<string | null> {
    try {
      await restore.mutateAsync(id)
      return null
    } catch (caught) {
      return caught instanceof Error
        ? `No se pudo deshacer: ${caught.message}`
        : 'No se pudo deshacer. Revisa tu conexión.'
    }
  }

  return (
    <UndoNotice
      label="Apartado borrado"
      deleting={deleting}
      deleteError={deleteError}
      onUndo={undo}
      onClose={onClose}
    />
  )
}
