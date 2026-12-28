import { count } from './format'
export type DeleteMessage = { allowed: boolean; text: string }

export function organizationDelete(name: string, counts: { contacts: number; deals: number }): DeleteMessage {
  if (counts.deals > 0) {
    return {
      allowed: false,
      text: `${name} has ${count(counts.deals, 'deal')}, so it can't be deleted. Delete or move its deals first.`,
    }
  }
  const kept =
    counts.contacts > 0 ? ` Its ${count(counts.contacts, 'contact')} will be kept, with no organization.` : ''
  return { allowed: true, text: `Delete ${name}?${kept}` }
}

export function contactDelete(name: string, counts: { activities: number; deals: number }): DeleteMessage {
  const gone = counts.activities > 0 ? ` This also deletes ${count(counts.activities, 'activity', 'activities')}.` : ''
  const kept = counts.deals > 0 ? ` ${count(counts.deals, 'deal')} will be kept, with no main contact.` : ''
  return { allowed: true, text: `Delete ${name}?${gone}${kept}` }
}

export function dealDelete(name: string, activities: number): DeleteMessage {
  const gone = activities > 0 ? ` This also deletes ${count(activities, 'activity', 'activities')}.` : ''
  return { allowed: true, text: `Delete ${name}?${gone}` }
}

export function activityDelete(): DeleteMessage {
  return { allowed: true, text: 'Delete this activity?' }
}
