import { useRef, useState, type KeyboardEvent } from 'react'

import { useCreateCommitment, useUpdateCommitment } from '../../api/mutations'
import type { Commitment, CommitmentUpdate } from '../../api/types'
import { formatShortDate } from '../../lib/dates'
import { formatMoney, parseAmountInput } from '../../lib/money'
import { fieldBase, fieldClass, labelClass } from '../../ui/form'
import { SidePanel } from '../../ui/SidePanel'

// Same limit as the API
const NAME_MAX = 60

interface CommitmentPanelProps {
  // null creates a new one
  commitment: Commitment | null
  onClose: () => void
  // The panel closes and the parent deletes it, with the undo notice
  onDelete: (commitment: Commitment) => void
}

/** Create a commitment, edit or delete a pending one, or look at a paid one. */
export function CommitmentPanel({ commitment, onClose, onDelete }: CommitmentPanelProps) {
  const isPaid = commitment !== null && commitment.paid_by_movement_id !== null
  const title =
    commitment === null ? 'Nuevo apartado' : isPaid ? 'Apartado pagado' : 'Editar apartado'

  return (
    <SidePanel title={title} onClose={onClose}>
      {isPaid ? (
        <PaidDetail commitment={commitment} />
      ) : (
        <div className="space-y-4">
          <CommitmentForm commitment={commitment} onSaved={onClose} />
          {commitment !== null && (
            <button
              type="button"
              onClick={() => {
                onDelete(commitment)
              }}
              className="w-full rounded-lg px-4 py-2 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
            >
              Borrar apartado
            </button>
          )}
        </div>
      )}
    </SidePanel>
  )
}

/** A paid commitment can't change (409): its payment has to go first. */
function PaidDetail({ commitment }: { commitment: Commitment }) {
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200">
        <div className="col-span-2">
          <dt className="text-xs text-slate-500">Nombre</dt>
          <dd className="text-slate-900">{commitment.name}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Monto apartado</dt>
          <dd className="text-slate-900 tabular-nums">{formatMoney(commitment.amount)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Fecha esperada</dt>
          <dd className="text-slate-900">
            {commitment.expected_on ? formatShortDate(commitment.expected_on) : '—'}
          </dd>
        </div>
      </dl>
      <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">
        Ya está pagado. Para editarlo o borrarlo, borra antes su pago en Movimientos: el apartado
        vuelve a quedar pendiente.
      </p>
    </div>
  )
}

function CommitmentForm({
  commitment,
  onSaved,
}: {
  commitment: Commitment | null
  onSaved: () => void
}) {
  const create = useCreateCommitment()
  const update = useUpdateCommitment()
  const saving = create.isPending || update.isPending

  const original = {
    name: commitment?.name ?? '',
    amount: commitment?.amount ?? '',
    expectedOn: commitment?.expected_on ?? '',
  }
  const [name, setName] = useState(original.name)
  const [amountText, setAmountText] = useState(original.amount)
  const [expectedOn, setExpectedOn] = useState(original.expectedOn)
  const [error, setError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  async function save() {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Escribe un nombre.')
      return
    }
    const amount = parseAmountInput(amountText)
    if (amount === null) {
      setError('Escribe un monto mayor a 0, con hasta 2 decimales.')
      return
    }
    setError(null)
    try {
      if (commitment === null) {
        await create.mutateAsync({ name: trimmed, amount, expected_on: expectedOn || null })
      } else {
        // Only what changed: fields left out stay as they are
        const body: CommitmentUpdate = {}
        if (trimmed !== original.name) body.name = trimmed
        if (amount !== parseAmountInput(original.amount)) body.amount = amount
        if (expectedOn !== original.expectedOn) body.expected_on = expectedOn || null
        if (Object.keys(body).length > 0) await update.mutateAsync({ id: commitment.id, body })
      }
    } catch (caught) {
      // The panel stays open, so it can be fixed
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar.')
      return
    }
    onSaved()
  }

  // Enter goes to the next field and saves on the last one; Ctrl+Enter saves from anywhere
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLElement)) return
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault()
      void save()
      return
    }
    const target = event.target
    if (target.dataset.field === undefined) return
    event.preventDefault()
    const fields = [...(formRef.current?.querySelectorAll<HTMLElement>('[data-field]') ?? [])]
    const next = fields.at(fields.indexOf(target) + 1)
    if (next) next.focus()
    else void save()
  }

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      onKeyDown={handleKeyDown}
      className="space-y-4"
      noValidate
    >
      <label className={labelClass}>
        Nombre
        <input
          data-field="name"
          type="text"
          autoComplete="off"
          // A new one starts here; editing keeps the focus on the panel
          autoFocus={commitment === null}
          maxLength={NAME_MAX}
          placeholder="Luz"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
          }}
          className={fieldClass}
        />
      </label>

      <label className={labelClass}>
        Monto
        <input
          data-field="amount"
          // Text, not type="number": no float parsing
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={amountText}
          onChange={(event) => {
            setAmountText(event.target.value)
          }}
          className={`${fieldBase} text-lg tabular-nums`}
        />
      </label>

      <label className={labelClass}>
        Fecha esperada <span className="font-normal text-slate-400">(opcional)</span>
        <input
          data-field="expected-on"
          type="date"
          value={expectedOn}
          onChange={(event) => {
            setExpectedOn(event.target.value)
          }}
          className={fieldClass}
        />
      </label>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-sky-600 px-4 py-3 font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
      >
        {saving ? 'Guardando…' : commitment === null ? 'Guardar apartado' : 'Guardar cambios'}{' '}
        <kbd className="hidden text-xs opacity-75 sm:inline">Ctrl+Enter</kbd>
      </button>
    </form>
  )
}
