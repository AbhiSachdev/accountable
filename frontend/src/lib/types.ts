export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type Status = 'lead' | 'qualified' | 'customer'
export type ActivityType = 'note' | 'call' | 'email' | 'stage'
export type Ref = { id: number; name: string }

export type Organization = { id: number; name: string; website: string; industry: string; notes: string }
export type OrganizationRow = Organization & { contact_count: number; open_deal_count: number; open_value: number }

export type Contact = {
  id: number
  name: string
  email: string
  phone: string
  job_title: string
  organization_id: number | null
  status: Status
}
export type ContactRow = Contact & { organization_name: string | null }

export type Deal = {
  id: number
  name: string
  organization_id: number
  contact_id: number | null
  stage: Stage
  value: number
  probability: number
  close_date: string
  position: number
}
export type DealRow = Deal & { organization_name: string; contact_name: string | null }

export type OrganizationPage = Organization & {
  contacts: Contact[]
  deals: (Deal & { contact_name: string | null })[]
  counts: { contacts: number; deals: number }
}
export type ContactPage = Contact & {
  organization: Ref | null
  deals: (Deal & { organization_name: string })[]
  counts: { activities: number; deals: number }
}
export type DealPage = Deal & { organization: Ref; contact: Ref | null; activity_count: number }

export type Activity = {
  id: number
  type: ActivityType
  description: string
  occurred_at: string
  follow_up_date: string | null
  done: boolean
  contact: Ref | null
  deal: Ref | null
}

export type StageFigures = { stage: Stage; count: number; value: number; expected: number }
export type Dashboard = {
  open: { count: number; value: number; expected: number }
  by_stage: StageFigures[]
  won: { count: number; value: number }
  win_rate: { won: number; lost: number; rate: number | null }
  months: { month: string; revenue: number; count: number }[]
  funnel: { stage: Stage; count: number; value: number }[]
  follow_ups: { overdue: Activity[]; upcoming: Activity[] }
  recent: Activity[]
}
