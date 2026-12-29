import type {
  Activity,
  ContactPage,
  ContactRow,
  Dashboard,
  DealPage,
  DealRow,
  OrganizationPage,
  OrganizationRow,
} from '../lib/types'

// The day every test runs on.
export const TODAY = '2026-11-23'

const northwind = { id: 1, name: 'Northwind Logistics' }
const harbor = { id: 2, name: 'Harbor Health' }
const dana = { id: 1, name: 'Dana Reyes' }
const sam = { id: 2, name: 'Sam Whitaker' }

export const organizations: OrganizationRow[] = [
  {
    ...northwind,
    website: 'northwind.example',
    industry: 'Logistics',
    notes: 'Runs 80 trucks.',
    contact_count: 2,
    open_deal_count: 2,
    open_value: 86000,
  },
  {
    ...harbor,
    website: '',
    industry: 'Healthcare',
    notes: '',
    contact_count: 0,
    open_deal_count: 1,
    open_value: 38500,
  },
]

export const contacts: ContactRow[] = [
  {
    ...dana,
    email: 'dana@northwind.example',
    phone: '(212) 555-0101',
    job_title: 'Operations Director',
    organization_id: 1,
    organization_name: northwind.name,
    status: 'customer',
  },
  {
    ...sam,
    email: 'sam@northwind.example',
    phone: '(212) 555-0102',
    job_title: 'Fleet Manager',
    organization_id: 1,
    organization_name: northwind.name,
    status: 'qualified',
  },
  {
    id: 3,
    name: 'Grace Liu',
    email: '',
    phone: '',
    job_title: '',
    organization_id: null,
    organization_name: null,
    status: 'lead',
  },
]

function deal(
  values: Pick<DealRow, 'id' | 'name' | 'stage' | 'value' | 'probability' | 'close_date' | 'position'>,
  organization: { id: number; name: string },
  contact: { id: number; name: string } | null,
): DealRow {
  return {
    ...values,
    organization_id: organization.id,
    organization_name: organization.name,
    contact_id: contact?.id ?? null,
    contact_name: contact?.name ?? null,
  }
}

// "Inventory sync" is late: it is open and its close date has passed.
export const deals: DealRow[] = [
  deal(
    {
      id: 1,
      name: 'Fleet rollout',
      stage: 'new',
      value: 64000,
      probability: 10,
      close_date: '2027-01-15',
      position: 0,
    },
    northwind,
    dana,
  ),
  deal(
    {
      id: 2,
      name: 'Inventory sync',
      stage: 'qualified',
      value: 22000,
      probability: 25,
      close_date: '2026-11-10',
      position: 0,
    },
    northwind,
    sam,
  ),
  deal(
    {
      id: 3,
      name: 'Portal setup',
      stage: 'qualified',
      value: 38500,
      probability: 40,
      close_date: '2026-12-18',
      position: 1,
    },
    harbor,
    null,
  ),
  deal(
    {
      id: 4,
      name: 'Route planner',
      stage: 'won',
      value: 50000,
      probability: 100,
      close_date: '2026-10-05',
      position: 0,
    },
    northwind,
    dana,
  ),
  deal(
    { id: 5, name: 'Old renewal', stage: 'lost', value: 9000, probability: 0, close_date: '2026-09-14', position: 0 },
    harbor,
    null,
  ),
]

export const timeline: Activity[] = [
  {
    id: 3,
    type: 'call',
    description: 'Talked through pricing',
    occurred_at: '2026-11-22T09:00:00',
    follow_up_date: '2026-11-25',
    done: false,
    contact: dana,
    deal: null,
  },
  {
    id: 2,
    type: 'stage',
    description: 'Moved from New to Qualified',
    occurred_at: '2026-11-20T09:00:00',
    follow_up_date: null,
    done: false,
    contact: null,
    deal: { id: 2, name: 'Inventory sync' },
  },
  {
    id: 1,
    type: 'note',
    description: 'Prefers email',
    occurred_at: '2026-11-01T09:00:00',
    follow_up_date: null,
    done: false,
    contact: dana,
    deal: null,
  },
]

const months = ['2025-12', ...Array.from({ length: 11 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`)]

export const dashboard: Dashboard = {
  open: { count: 3, value: 124500, expected: 27300 },
  by_stage: [
    { stage: 'new', count: 1, value: 64000, expected: 6400 },
    { stage: 'qualified', count: 2, value: 60500, expected: 20900 },
    { stage: 'proposal', count: 0, value: 0, expected: 0 },
    { stage: 'negotiation', count: 0, value: 0, expected: 0 },
  ],
  won: { count: 1, value: 50000 },
  win_rate: { won: 1, lost: 1, rate: 50 },
  months: months.map((month) => ({
    month,
    revenue: month === '2026-10' ? 50000 : 0,
    count: month === '2026-10' ? 1 : 0,
  })),
  funnel: [
    { stage: 'new', count: 3, value: 124500 },
    { stage: 'qualified', count: 2, value: 60500 },
    { stage: 'proposal', count: 0, value: 0 },
    { stage: 'negotiation', count: 0, value: 0 },
    { stage: 'won', count: 1, value: 50000 },
  ],
  follow_ups: {
    overdue: [{ ...timeline[2], id: 11, description: 'Send the contract', follow_up_date: '2026-11-20' }],
    upcoming: [timeline[0]],
  },
  recent: timeline,
}

export function organizationPage(id: number): OrganizationPage | undefined {
  const organization = organizations.find((o) => o.id === id)
  if (!organization) return undefined
  const its = {
    contacts: contacts.filter((c) => c.organization_id === id),
    deals: deals.filter((d) => d.organization_id === id),
  }
  return { ...organization, ...its, counts: { contacts: its.contacts.length, deals: its.deals.length } }
}

export function contactPage(id: number): ContactPage | undefined {
  const contact = contacts.find((c) => c.id === id)
  if (!contact) return undefined
  const theirs = deals.filter((d) => d.contact_id === id)
  return {
    ...contact,
    organization: organizations.find((o) => o.id === contact.organization_id) ?? null,
    deals: theirs,
    counts: { activities: timeline.length, deals: theirs.length },
  }
}

export function dealPage(id: number): DealPage | undefined {
  const found = deals.find((d) => d.id === id)
  if (!found) return undefined
  return {
    ...found,
    organization: organizations.find((o) => o.id === found.organization_id)!,
    contact: contacts.find((c) => c.id === found.contact_id) ?? null,
    activity_count: timeline.length,
  }
}
