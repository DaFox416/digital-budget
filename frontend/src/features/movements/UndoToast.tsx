import { ApiError } from '../../api/client'
import { useRestoreMovement } from '../../api/mutations'
import type { Movement } from '../../api/types'
import { UndoNotice } from '../../ui/UndoNotice'

interface UndoToastProps {
  movement: Movement
  deleting: boolean
  deleteError: Error | null
  onClose: () => void
}

/** "Movimiento borrado · Deshacer", for a few seconds after a delete. */
export function UndoToast({ movement, deleting, deleteError, onClose }: UndoToastProps) {
  const restore = useRestoreMovement()

  async function undo(): Promise<string | null> {
    try {
      await restore.mutateAsync(movement.id)
      return null
    } catch (caught) {
      return restoreMessage(caught, movement)
    }
  }

  return (
    <UndoNotice
      label="Movimiento borrado"
      deleting={deleting}
      deleteError={deleteError}
      onUndo={undo}
      onClose={onClose}
    />
  )
}

/**
 * Why the undo was refused, one step per line. The backend checks the commitment first, so a
 * 409 for a movement without one can only be the card's credit limit.
 */
function restoreMessage(caught: unknown, movement: Movement): string {
  if (!(caught instanceof ApiError)) return 'No se pudo deshacer. Revisa tu conexión.'
  if (caught.status !== 409 || movement.commitment_id !== null) {
    return `No se pudo deshacer: ${caught.message}`
  }
  // The amount comes formatted in the API's message ("by $1,234.00"); shown as is
  const excess = /\$[\d,]+\.\d{2}/.exec(caught.message)?.[0]
  return [
    `No se puede deshacer: esta compra ya no cabe en el crédito disponible de la tarjeta${
      excess ? ` (se pasa por ${excess})` : ''
    }.`,
    'Para corregirlo a mano:',
    '1. Borra las compras posteriores de esta tarjeta que no debieron aceptarse.',
    '2. Captura de nuevo esta compra.',
    '3. Captura de nuevo las compras que sí ocurrieron.',
  ].join('\n')
}
