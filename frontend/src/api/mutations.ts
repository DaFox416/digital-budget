import { useMutation, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query'

import { todayInMexico } from '../lib/dates'
import { api, unwrap } from './client'
import { queryKeys, type MovementFilters } from './queries'
import type {
  Commitment,
  CommitmentCreate,
  CommitmentUpdate,
  InstallmentPlanCreate,
  Movement,
  MovementCreate,
  MovementUpdate,
  TransferCreate,
} from './types'

/** Ids of rows shown before the API confirms them; the list marks them as "saving". */
export const PENDING_PREFIX = 'pending-'

export function isPendingId(id: string): boolean {
  return id.startsWith(PENDING_PREFIX)
}

let pendingCount = 0

// Only tells pending rows apart in the cache and is never sent to the API, so a counter is
// enough. Not crypto.randomUUID(): browsers only offer it on HTTPS or localhost, and the
// phone opens the app by its LAN address over plain HTTP
function pendingId(): string {
  pendingCount += 1
  return `${PENDING_PREFIX}${String(Date.now())}-${String(pendingCount)}`
}

// Only a sign in front of the typed amount: no arithmetic on money
function negative(amount: string | number): string {
  return `-${String(amount)}`
}

function pendingMovement(fields: Partial<Movement> & Pick<Movement, 'account_id'>): Movement {
  return {
    id: pendingId(),
    type: 'expense',
    real_amount: '0.00',
    accounting_amount: '0.00',
    occurred_on: todayInMexico(),
    description: '',
    category_id: null,
    transfer_group_id: null,
    commitment_id: null,
    installment_plan_id: null,
    created_at: new Date().toISOString(),
    ...fields,
  }
}

type Snapshot = [QueryKey, Movement[] | undefined][]

/**
 * Optimistic update: the new rows show in the movement lists right away, before the API
 * answers. Returns what the lists held, to put it back if saving fails.
 */
async function showPending(client: QueryClient, rows: Movement[]): Promise<Snapshot> {
  // A refetch landing now would overwrite the pending rows
  await client.cancelQueries({ queryKey: ['movements'] })
  const snapshot = client.getQueriesData<Movement[]>({ queryKey: ['movements'] })
  for (const [key, list] of snapshot) {
    if (!list) continue
    const filters = key[1] as MovementFilters | undefined
    // A list filtered by account only gets the rows of that account
    const matching = rows.filter(
      (row) => filters?.account_id === undefined || row.account_id === filters.account_id,
    )
    client.setQueryData<Movement[]>(key, [...matching, ...list])
  }
  return snapshot
}

function restore(client: QueryClient, snapshot: Snapshot | undefined): void {
  for (const [key, list] of snapshot ?? []) client.setQueryData(key, list)
}

/**
 * Saved or not, ask the API again: the real rows replace the pending ones, and balances and
 * the seven figures come from the backend (no money math in the frontend).
 */
function refreshAfterSaving(client: QueryClient): Promise<unknown> {
  return Promise.all(
    [
      // ['movements'] matches every filtered list: ['movements', { limit: 50 }], ...
      ['movements'],
      queryKeys.accounts,
      queryKeys.summary,
      queryKeys.commitments,
      // Every card's statement and MSI plans
      ['cards'],
      // "available" changed, so do the warnings and suggestions
      ['movement-preview'],
    ].map((queryKey) => client.invalidateQueries({ queryKey })),
  )
}

export function useCreateMovement() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: MovementCreate) => unwrap(api.POST('/api/v1/movements', { body })),
    onMutate: (body) =>
      showPending(client, [
        pendingMovement({
          account_id: body.account_id,
          type: body.type,
          real_amount: body.type === 'expense' ? negative(body.amount) : String(body.amount),
          occurred_on: body.occurred_on ?? todayInMexico(),
          description: body.description,
          category_id: body.category_id ?? null,
        }),
      ]),
    onError: (_error, _body, snapshot) => {
      restore(client, snapshot)
    },
    onSettled: () => refreshAfterSaving(client),
  })
}

export interface TransferVariables {
  body: TransferCreate
  // Known from the tab; the API decides it again from the destination account
  type: 'transfer' | 'card_payment'
}

export function useCreateTransfer() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ body }: TransferVariables) => unwrap(api.POST('/api/v1/transfers', { body })),
    onMutate: ({ body, type }) => {
      const group = pendingId()
      const leg = {
        type,
        occurred_on: body.occurred_on ?? todayInMexico(),
        transfer_group_id: group,
      }
      return showPending(client, [
        pendingMovement({
          ...leg,
          account_id: body.source_account_id,
          real_amount: negative(body.amount),
          description: body.description,
        }),
        pendingMovement({
          ...leg,
          account_id: body.destination_account_id,
          real_amount: String(body.amount),
        }),
      ])
    },
    onError: (_error, _variables, snapshot) => {
      restore(client, snapshot)
    },
    onSettled: () => refreshAfterSaving(client),
  })
}

export function useCreateInstallmentPlan() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: InstallmentPlanCreate) =>
      unwrap(api.POST('/api/v1/installment-plans', { body })),
    onMutate: (body) =>
      showPending(client, [
        pendingMovement({
          account_id: body.account_id,
          real_amount: negative(body.total),
          occurred_on: body.purchased_on ?? todayInMexico(),
          description: body.description,
          category_id: body.category_id ?? null,
        }),
      ]),
    onError: (_error, _body, snapshot) => {
      restore(client, snapshot)
    },
    onSettled: () => refreshAfterSaving(client),
  })
}

export interface UpdateVariables {
  // Either leg of a transfer edits both
  id: string
  body: MovementUpdate
}

/** Not optimistic: the panel waits for the API, which recomputes the accounting amount. */
export function useUpdateMovement() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: UpdateVariables) =>
      unwrap(
        api.PATCH('/api/v1/movements/{movement_id}', {
          params: { path: { movement_id: id } },
          body,
        }),
      ),
    onSettled: () => refreshAfterSaving(client),
  })
}

/**
 * Optimistic: the row (both legs of a transfer) leaves the lists right away and comes back
 * if the API refuses.
 */
export function useDeleteMovement() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (movement: Movement) =>
      unwrap(
        api.DELETE('/api/v1/movements/{movement_id}', {
          params: { path: { movement_id: movement.id } },
        }),
      ),
    onMutate: async (movement) => {
      await client.cancelQueries({ queryKey: ['movements'] })
      const snapshot = client.getQueriesData<Movement[]>({ queryKey: ['movements'] })
      const group = movement.transfer_group_id
      for (const [key, list] of snapshot) {
        if (!list) continue
        client.setQueryData<Movement[]>(
          key,
          list.filter(
            (row) => row.id !== movement.id && (group === null || row.transfer_group_id !== group),
          ),
        )
      }
      return snapshot
    },
    onError: (_error, _movement, snapshot) => {
      restore(client, snapshot)
    },
    onSettled: () => refreshAfterSaving(client),
  })
}

/** Undo a delete. A 409 means it can't come back as is (credit limit, its commitment). */
export function useRestoreMovement() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST('/api/v1/movements/{movement_id}/restore', {
          params: { path: { movement_id: id } },
        }),
      ),
    onSettled: () => refreshAfterSaving(client),
  })
}

/** A commitment changes "available": the figures and the purchase warnings follow it. */
function refreshAfterCommitment(client: QueryClient): Promise<unknown> {
  return Promise.all(
    [queryKeys.commitments, queryKeys.summary, ['movement-preview']].map((queryKey) =>
      client.invalidateQueries({ queryKey }),
    ),
  )
}

export function useCreateCommitment() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: CommitmentCreate) => unwrap(api.POST('/api/v1/commitments', { body })),
    onSettled: () => refreshAfterCommitment(client),
  })
}

export function useUpdateCommitment() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CommitmentUpdate }) =>
      unwrap(
        api.PATCH('/api/v1/commitments/{commitment_id}', {
          params: { path: { commitment_id: id } },
          body,
        }),
      ),
    onSettled: () => refreshAfterCommitment(client),
  })
}

/** Optimistic, like deleting a movement: it leaves the list right away. Only pending ones. */
export function useDeleteCommitment() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE('/api/v1/commitments/{commitment_id}', {
          params: { path: { commitment_id: id } },
        }),
      ),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: queryKeys.commitments })
      const snapshot = client.getQueryData<Commitment[]>(queryKeys.commitments)
      if (snapshot) {
        client.setQueryData<Commitment[]>(
          queryKeys.commitments,
          snapshot.filter((item) => item.id !== id),
        )
      }
      return snapshot
    },
    onError: (_error, _id, snapshot) => {
      client.setQueryData(queryKeys.commitments, snapshot)
    },
    onSettled: () => refreshAfterCommitment(client),
  })
}

export function useRestoreCommitment() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST('/api/v1/commitments/{commitment_id}/restore', {
          params: { path: { commitment_id: id } },
        }),
      ),
    onSettled: () => refreshAfterCommitment(client),
  })
}

/** Releasing leftover changes "available": the figures and the purchase warnings follow it. */
function refreshAfterRelease(client: QueryClient): Promise<unknown> {
  return Promise.all(
    [queryKeys.summary, ['movement-preview']].map((queryKey) =>
      client.invalidateQueries({ queryKey }),
    ),
  )
}

/** Not optimistic: the API checks the amount against the leftover and the rounding. */
export function useReleaseLeftover() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (amount: string) =>
      unwrap(api.POST('/api/v1/leftover-releases', { body: { amount } })),
    onSettled: () => refreshAfterRelease(client),
  })
}

/** Always allowed: undoing only makes the leftover grow. */
export function useUndoLeftoverRelease() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE('/api/v1/leftover-releases/{release_id}', {
          params: { path: { release_id: id } },
        }),
      ),
    onSettled: () => refreshAfterRelease(client),
  })
}
