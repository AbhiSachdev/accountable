import { useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query'
import type { ActivityValues } from '../components/ActivityForm'
import type { ContactValues } from '../forms/ContactForm'
import type { DealValues } from '../forms/DealForm'
import type { OrganizationValues } from '../forms/OrganizationForm'
import { api } from './api'
import type {
  Activity,
  ContactPage,
  ContactRow,
  Dashboard,
  DealPage,
  DealRow,
  OrganizationPage,
  OrganizationRow,
  Stage,
} from './types'

export function useOrganizations() {
  return useQuery({ queryKey: ['organizations'], queryFn: () => api.get<OrganizationRow[]>('/organizations') })
}

export function useOrganization(id?: number) {
  return useQuery({
    queryKey: ['organizations', id],
    queryFn: () => api.get<OrganizationPage>(`/organizations/${id}`),
    enabled: id != null,
  })
}

export function useContacts() {
  return useQuery({ queryKey: ['contacts'], queryFn: () => api.get<ContactRow[]>('/contacts') })
}

export function useContact(id?: number) {
  return useQuery({
    queryKey: ['contacts', id],
    queryFn: () => api.get<ContactPage>(`/contacts/${id}`),
    enabled: id != null,
  })
}

export function useDeals() {
  return useQuery({ queryKey: ['deals'], queryFn: () => api.get<DealRow[]>('/deals') })
}

export function useDeal(id?: number) {
  return useQuery({ queryKey: ['deals', id], queryFn: () => api.get<DealPage>(`/deals/${id}`), enabled: id != null })
}

// One change can show up in any list, figure or timeline, so every query is refreshed once a save ends,
// except the record that was just deleted. After a failed save this puts back what is really saved.
function refresh(client: QueryClient, gone?: QueryKey) {
  return client.invalidateQueries({
    predicate: (query) => !gone || !gone.every((part, i) => query.queryKey[i] === part),
  })
}

function useChange<V>(change: (values: V) => Promise<unknown>, gone?: (values: V) => QueryKey) {
  const client = useQueryClient()
  return useMutation({ mutationFn: change, onSettled: (_reply, _error, values) => refresh(client, gone?.(values)) })
}

type Edit<V> = V & { id: number }

export const useAddOrganization = () => useChange((v: OrganizationValues) => api.post('/organizations', v))
export const useEditOrganization = () =>
  useChange(({ id, ...v }: Edit<OrganizationValues>) => api.patch(`/organizations/${id}`, v))
export const useDeleteOrganization = () =>
  useChange(
    (id: number) => api.delete(`/organizations/${id}`),
    (id) => ['organizations', id],
  )

export const useAddContact = () => useChange((v: ContactValues) => api.post('/contacts', v))
export const useEditContact = () => useChange(({ id, ...v }: Edit<ContactValues>) => api.patch(`/contacts/${id}`, v))
export const useDeleteContact = () =>
  useChange(
    (id: number) => api.delete(`/contacts/${id}`),
    (id) => ['contacts', id],
  )

export const useAddDeal = () => useChange((v: DealValues) => api.post('/deals', v))
export const useEditDeal = () => useChange(({ id, ...v }: Edit<DealValues>) => api.patch(`/deals/${id}`, v))
export const useDeleteDeal = () =>
  useChange(
    (id: number) => api.delete(`/deals/${id}`),
    (id) => ['deals', id],
  )

export function useDashboard() {
  return useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/dashboard') })
}

export function useTimeline(kind: 'organizations' | 'contacts' | 'deals', id: number) {
  return useQuery({ queryKey: [kind, id, 'timeline'], queryFn: () => api.get<Activity[]>(`/${kind}/${id}/timeline`) })
}

type NewActivity = ActivityValues & ({ contact_id: number } | { deal_id: number })

export const useAddActivity = () => useChange((v: NewActivity) => api.post('/activities', v))
export const useEditActivity = () =>
  useChange(({ id, ...v }: Partial<ActivityValues> & { done?: boolean; id: number }) =>
    api.patch(`/activities/${id}`, v),
  )
export const useDeleteActivity = () => useChange((id: number) => api.delete(`/activities/${id}`))

export const useMoveDeal = () =>
  useChange(({ id, ...v }: { id: number; stage: Stage; index: number }) => api.post(`/deals/${id}/move`, v))
