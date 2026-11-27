import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import App from '../../App'
import type { Commitment } from '../../api/types'
import { homeRoutes } from '../../test/fixtures'
import { jsonResponse, queryWrapper, stubApi } from '../../test/query'

const luz: Commitment = {
  id: 'luz',
  name: 'Luz',
  amount: '500.00',
  expected_on: '2026-12-05',
  paid_by_movement_id: null,
}
const agua: Commitment = {
  id: 'agua',
  name: 'Agua',
  amount: '300.00',
  expected_on: null,
  paid_by_movement_id: 'pago-agua',
}

const savingsRoutes = {
  ...homeRoutes,
  '/api/v1/preferences': { mode: 'savings', rounding_multiple: 10 },
  '/api/v1/commitments': [luz, agua],
}

function renderApp() {
  render(<App />, { wrapper: queryWrapper() })
}

function requestsTo(mock: ReturnType<typeof stubApi>['mock'], method: string, path: string) {
  return mock.mock.calls
    .map(([request]) => request)
    .filter((request) => request.method === method && new URL(request.url).pathname === path)
}

async function section() {
  return screen.findByRole('region', { name: 'Apartados' })
}

describe('Commitments', () => {
  it("isn't shown in simple mode", async () => {
    stubApi({ ...homeRoutes, '/api/v1/commitments': [luz] })
    renderApp()

    await screen.findByRole('region', { name: 'Cuentas' })
    expect(screen.queryByRole('region', { name: 'Apartados' })).not.toBeInTheDocument()
  })

  it('lists pending ones with their date, and folds the paid ones', async () => {
    stubApi(savingsRoutes)
    renderApp()

    const list = await section()
    expect(await within(list).findByRole('button', { name: /Luz.*Para el 5 dic/ })).toBeVisible()
    expect(within(list).getByText('Pagados (1)')).toBeInTheDocument()
    expect(within(list).queryByRole('button', { name: 'Pagar Agua' })).not.toBeInTheDocument()
  })

  it('creates one with Enter through the fields', async () => {
    const { mock } = stubApi({
      ...savingsRoutes,
      'POST /api/v1/commitments': jsonResponse(luz, 201),
    })
    renderApp()

    await userEvent.click(
      await within(await section()).findByRole('button', { name: 'Nuevo apartado' }),
    )
    const panel = screen.getByRole('dialog')
    // Name gets the focus; Enter walks to the date and saves there
    await userEvent.keyboard('Internet{Enter}450{Enter}{Enter}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(panel).not.toBeInTheDocument()
    const [post] = requestsTo(mock, 'POST', '/api/v1/commitments')
    expect(await post.json()).toEqual({ name: 'Internet', amount: '450', expected_on: null })
  })

  it('edits a pending one, sending only what changed', async () => {
    const { mock } = stubApi({ ...savingsRoutes, 'PATCH /api/v1/commitments/luz': luz })
    renderApp()

    await userEvent.click(await within(await section()).findByRole('button', { name: /^Luz/ }))
    const amount = within(screen.getByRole('dialog')).getByLabelText('Monto')
    expect(amount).toHaveValue('500.00')
    await userEvent.clear(amount)
    await userEvent.type(amount, '520{Control>}{Enter}{/Control}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    const [patch] = requestsTo(mock, 'PATCH', '/api/v1/commitments/luz')
    expect(await patch.json()).toEqual({ amount: '520' })
  })

  it('deletes at once and undoes from the notice', async () => {
    const api = stubApi({
      ...savingsRoutes,
      'DELETE /api/v1/commitments/luz': () => {
        api.routes['/api/v1/commitments'] = [agua]
        return Promise.resolve(new Response(null, { status: 204 }))
      },
      'POST /api/v1/commitments/luz/restore': () => {
        api.routes['/api/v1/commitments'] = [luz, agua]
        return Promise.resolve(jsonResponse(luz))
      },
    })
    renderApp()

    const list = await section()
    await userEvent.click(await within(list).findByRole('button', { name: /^Luz/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Borrar apartado' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(within(list).queryByRole('button', { name: /^Luz/ })).not.toBeInTheDocument()
    const notice = screen.getByRole('status')
    expect(notice).toHaveTextContent('Apartado borrado')
    await waitFor(() => {
      expect(within(notice).getByRole('button', { name: 'Deshacer' })).toBeEnabled()
    })
    await userEvent.click(within(notice).getByRole('button', { name: 'Deshacer' }))

    expect(await within(list).findByRole('button', { name: /^Luz/ })).toBeInTheDocument()
    expect(requestsTo(api.mock, 'POST', '/api/v1/commitments/luz/restore')).toHaveLength(1)
  })

  it('opens a paid one read-only', async () => {
    stubApi(savingsRoutes)
    renderApp()

    const list = await section()
    await userEvent.click(await within(list).findByText('Pagados (1)'))
    await userEvent.click(within(list).getByRole('button', { name: /^Agua/ }))

    const panel = screen.getByRole('dialog', { name: 'Apartado pagado' })
    expect(within(panel).getByText(/borra antes su pago/)).toBeInTheDocument()
    expect(within(panel).queryByRole('textbox')).not.toBeInTheDocument()
    expect(within(panel).queryByRole('button', { name: 'Borrar apartado' })).not.toBeInTheDocument()
  })

  it('pays one from the capture, with the commitment chosen and the amount focused', async () => {
    stubApi(savingsRoutes)
    renderApp()

    await userEvent.click(await within(await section()).findByRole('button', { name: 'Pagar Luz' }))

    const panel = screen.getByRole('dialog', { name: 'Nuevo movimiento' })
    expect(within(panel).getByRole('tab', { name: 'Gasto' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(within(panel).getByLabelText('Monto')).toHaveFocus()
    expect(within(panel).getByLabelText('Monto')).toHaveValue('')
    expect(within(panel).getByLabelText('Paga un apartado')).toHaveValue('luz')
    expect(within(panel).getByLabelText('Descripción')).toHaveValue('Luz')
  })
})
