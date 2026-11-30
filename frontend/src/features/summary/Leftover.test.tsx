import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import App from '../../App'
import { homeRoutes, summary } from '../../test/fixtures'
import { jsonResponse, queryWrapper, stubApi } from '../../test/query'

const savingsRoutes = {
  ...homeRoutes,
  '/api/v1/preferences': { mode: 'savings', rounding_multiple: 10 },
}

const release = { id: 'release-1', amount: '140.00', released_on: '2026-11-30' }

function renderApp() {
  render(<App />, { wrapper: queryWrapper() })
}

function requestsTo(mock: ReturnType<typeof stubApi>['mock'], method: string, path: string) {
  return mock.mock.calls
    .map(([request]) => request)
    .filter((request) => request.method === method && new URL(request.url).pathname === path)
}

function detail() {
  return screen.findByLabelText('Detalle del disponible')
}

describe('Release leftover', () => {
  it("doesn't offer it when there's nothing to release", async () => {
    stubApi({
      ...savingsRoutes,
      '/api/v1/summary': { ...summary, leftover: '6.44', leftover_releasable: '0.00' },
    })
    renderApp()

    expect(await within(await detail()).findByText('Sobrante:')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Liberar' })).not.toBeInTheDocument()
  })

  it('starts with the most it can release and sends it with Enter', async () => {
    const { mock } = stubApi({
      ...savingsRoutes,
      'POST /api/v1/leftover-releases': jsonResponse(release, 201),
    })
    renderApp()

    await userEvent.click(await within(await detail()).findByRole('button', { name: 'Liberar' }))
    const panel = screen.getByRole('dialog', { name: 'Liberar sobrante' })
    expect(within(panel).getByLabelText('Monto')).toHaveValue('140.00')
    expect(within(panel).getByText('Máximo $140.00 · múltiplo de $10.00')).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    const [post] = requestsTo(mock, 'POST', '/api/v1/leftover-releases')
    expect(await post.json()).toEqual({ amount: '140.00' })
    expect(screen.getByRole('status')).toHaveTextContent('Sobrante liberado')
  })

  it("shows the API's reason and stays open", async () => {
    stubApi({
      ...savingsRoutes,
      'POST /api/v1/leftover-releases': jsonResponse(
        { detail: 'Amount must be a multiple of 10' },
        422,
      ),
    })
    renderApp()

    await userEvent.click(await within(await detail()).findByRole('button', { name: 'Liberar' }))
    const panel = screen.getByRole('dialog', { name: 'Liberar sobrante' })
    const amount = within(panel).getByLabelText('Monto')
    await userEvent.clear(amount)
    await userEvent.type(amount, '135{Enter}')

    expect(await within(panel).findByRole('alert')).toHaveTextContent('multiple of 10')
  })

  it('undoes it from the notice', async () => {
    const { mock } = stubApi({
      ...savingsRoutes,
      'POST /api/v1/leftover-releases': jsonResponse(release, 201),
      'DELETE /api/v1/leftover-releases/release-1': () =>
        Promise.resolve(new Response(null, { status: 204 })),
    })
    renderApp()

    await userEvent.click(await within(await detail()).findByRole('button', { name: 'Liberar' }))
    await userEvent.keyboard('{Enter}')
    await userEvent.click(await screen.findByRole('button', { name: 'Deshacer' }))

    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })
    expect(requestsTo(mock, 'DELETE', '/api/v1/leftover-releases/release-1')).toHaveLength(1)
  })
})
