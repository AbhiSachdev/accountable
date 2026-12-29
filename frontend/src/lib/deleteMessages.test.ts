import { describe, expect, it } from 'vitest'
import { activityDelete, contactDelete, dealDelete, organizationDelete } from './deleteMessages'

describe('delete messages', () => {
  it('refuses an organization that has deals', () => {
    expect(organizationDelete('Northwind Logistics', { contacts: 4, deals: 3 })).toEqual({
      allowed: false,
      text: "Northwind Logistics has 3 deals, so it can't be deleted. Delete or move its deals first.",
    })
    expect(organizationDelete('Acme', { contacts: 0, deals: 1 }).text).toBe(
      "Acme has 1 deal, so it can't be deleted. Delete or move its deals first.",
    )
  })

  it('says an organization without deals keeps its contacts', () => {
    expect(organizationDelete('Northwind Logistics', { contacts: 4, deals: 0 })).toEqual({
      allowed: true,
      text: 'Delete Northwind Logistics? Its 4 contacts will be kept, with no organization.',
    })
    expect(organizationDelete('Acme', { contacts: 1, deals: 0 }).text).toBe(
      'Delete Acme? Its 1 contact will be kept, with no organization.',
    )
    expect(organizationDelete('Acme', { contacts: 0, deals: 0 }).text).toBe('Delete Acme?')
  })

  it('says what goes with a contact', () => {
    expect(contactDelete('Dana Reyes', { activities: 5, deals: 2 }).text).toBe(
      'Delete Dana Reyes? This also deletes 5 activities. 2 deals will be kept, with no main contact.',
    )
    expect(contactDelete('Dana Reyes', { activities: 1, deals: 1 }).text).toBe(
      'Delete Dana Reyes? This also deletes 1 activity. 1 deal will be kept, with no main contact.',
    )
    expect(contactDelete('Dana Reyes', { activities: 0, deals: 0 }).text).toBe('Delete Dana Reyes?')
  })

  it('says what goes with a deal', () => {
    expect(dealDelete('Fleet tracking rollout', 6).text).toBe(
      'Delete Fleet tracking rollout? This also deletes 6 activities.',
    )
    expect(dealDelete('Fleet tracking rollout', 1).text).toBe(
      'Delete Fleet tracking rollout? This also deletes 1 activity.',
    )
  })

  it('asks before deleting an activity', () => {
    expect(activityDelete().text).toBe('Delete this activity?')
  })
})
