import { useState } from 'react'

import { useReleaseLeftover } from '../../api/mutations'
import { usePreferences, useSummary } from '../../api/queries'
import { formatMoney, parseAmountInput } from '../../lib/money'
import { fieldBase, labelClass } from '../../ui/form'
import { SidePanel } from '../../ui/SidePanel'

interface LeftoverPanelProps {
  onClose: () => void
  // The panel closes and the parent shows the undo notice for this release
  onReleased: (id: string) => void
}

/** Move leftover back to "available". Starts with the most that can be released. */
export function LeftoverPanel({ onClose, onReleased }: LeftoverPanelProps) {
  const summary = useSummary()
  const preferences = usePreferences()
  const release = useReleaseLeftover()
  const releasable = summary.data?.leftover_releasable ?? ''
  const [amountText, setAmountText] = useState(releasable)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    const amount = parseAmountInput(amountText)
    if (amount === null) {
      setError('Escribe un monto mayor a 0, con hasta 2 decimales.')
      return
    }
    // Maximum and multiple are checked by the API: no money math here
    setError(null)
    try {
      const released = await release.mutateAsync(amount)
      onReleased(released.id)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo liberar.')
    }
  }

  return (
    <SidePanel title="Liberar sobrante" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
        className="space-y-4"
        noValidate
      >
        <p className="text-sm text-slate-600">
          Pasa una parte del sobrante a tu disponible. Se libera en múltiplos de tu redondeo.
        </p>

        <label className={labelClass}>
          Monto
          <input
            // Text, not type="number": no float parsing
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            // Most of the time the whole amount goes: Enter is enough
            onFocus={(event) => {
              event.target.select()
            }}
            placeholder="0.00"
            value={amountText}
            onChange={(event) => {
              setAmountText(event.target.value)
            }}
            className={`${fieldBase} text-lg tabular-nums`}
          />
        </label>

        {releasable !== '' && preferences.data && (
          <p className="text-sm text-slate-500">
            Máximo {formatMoney(releasable)} · múltiplo de{' '}
            {formatMoney(String(preferences.data.rounding_multiple))}
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={release.isPending}
          className="w-full rounded-lg bg-sky-600 px-4 py-3 font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
        >
          {release.isPending ? 'Liberando…' : 'Liberar'}{' '}
          <kbd className="hidden text-xs opacity-75 sm:inline">Enter</kbd>
        </button>
      </form>
    </SidePanel>
  )
}
