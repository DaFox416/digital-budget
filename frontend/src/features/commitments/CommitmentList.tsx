import { useCommitments } from '../../api/queries'
import type { Commitment } from '../../api/types'
import { formatShortDate } from '../../lib/dates'
import { Money } from '../../ui/Money'
import { EmptyState, ErrorState, LoadingState } from '../../ui/Section'

interface CommitmentListProps {
  onNew: () => void
  // Tapping one opens it: to edit or delete if pending, read-only if paid
  onOpen: (commitment: Commitment) => void
  onPay: (commitment: Commitment) => void
}

/** Savings mode's planned expenses: pending first, paid ones folded below. */
export function CommitmentList({ onNew, onOpen, onPay }: CommitmentListProps) {
  const commitments = useCommitments()

  const newButton = (
    <button
      type="button"
      onClick={onNew}
      className="w-full rounded-xl px-4 py-2 text-sm font-medium text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50"
    >
      Nuevo apartado
    </button>
  )

  if (commitments.isPending) return <LoadingState />
  if (commitments.isError) {
    return <ErrorState error={commitments.error} onRetry={() => void commitments.refetch()} />
  }

  const pending = commitments.data.filter((item) => item.paid_by_movement_id === null)
  const paid = commitments.data.filter((item) => item.paid_by_movement_id !== null)

  return (
    <div className="space-y-3">
      {pending.length === 0 ? (
        <EmptyState>
          Sin apartados pendientes. Aparta lo que ya sabes que vas a pagar, como la luz.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          {pending.map((commitment) => (
            <li key={commitment.id} className="flex items-center gap-2 p-2">
              <CommitmentButton
                commitment={commitment}
                onOpen={() => {
                  onOpen(commitment)
                }}
              />
              <button
                type="button"
                onClick={() => {
                  onPay(commitment)
                }}
                aria-label={`Pagar ${commitment.name}`}
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Pagar
              </button>
            </li>
          ))}
        </ul>
      )}
      {newButton}
      {paid.length > 0 && (
        <details className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <summary className="cursor-pointer p-3 text-sm font-medium text-slate-600">
            Pagados ({paid.length})
          </summary>
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {paid.map((commitment) => (
              <li key={commitment.id} className="p-2">
                <CommitmentButton
                  commitment={commitment}
                  onOpen={() => {
                    onOpen(commitment)
                  }}
                />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function CommitmentButton({ commitment, onOpen }: { commitment: Commitment; onOpen: () => void }) {
  const isPaid = commitment.paid_by_movement_id !== null
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50"
    >
      <span className="min-w-0">
        <span className={`block truncate text-sm ${isPaid ? 'text-slate-500' : 'text-slate-900'}`}>
          {commitment.name}
        </span>
        <span className="block text-xs text-slate-400">
          {isPaid
            ? 'Pagado'
            : commitment.expected_on
              ? `Para el ${formatShortDate(commitment.expected_on)}`
              : 'Sin fecha'}
        </span>
      </span>
      <Money
        amount={commitment.amount}
        className={`text-sm ${isPaid ? 'text-slate-400' : 'text-slate-900'}`}
      />
    </button>
  )
}
