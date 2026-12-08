import { describe, expect, it } from 'vitest'
import { ago, date, dateTime, initials, money, moneyShort, shortDate, websiteUrl } from './format'

describe('money', () => {
  it('shows whole dollars with the currency and commas', () => {
    expect(money(12500)).toBe('$12,500')
    expect(money(0)).toBe('$0')
    expect(money(1250000)).toBe('$1,250,000')
  })
})

describe('moneyShort', () => {
  it('shortens large amounts for charts and column totals', () => {
    expect(moneyShort(85000)).toBe('$85K')
    expect(moneyShort(1200000)).toBe('$1.2M')
    expect(moneyShort(150000)).toBe('$150K')
    expect(moneyShort(8500)).toBe('$8.5K')
    expect(moneyShort(900)).toBe('$900')
  })
})

describe('dates', () => {
  it('reads like Mar 14, 2026', () => {
    expect(date('2026-03-14')).toBe('Mar 14, 2026')
    expect(dateTime('2026-03-14T15:05:00')).toBe('Mar 14, 2026, 3:05 PM')
  })

  it('says how long ago something happened', () => {
    const now = new Date(2026, 10, 23, 12, 0)
    expect(ago('2026-11-20T09:00:00', now)).toBe('3 days ago')
    expect(ago('2026-11-23T10:00:00', now)).toBe('2 hours ago')
  })
})

describe('websiteUrl', () => {
  it('adds https:// only when it is missing', () => {
    expect(websiteUrl('acme.com')).toBe('https://acme.com')
    expect(websiteUrl('http://acme.com')).toBe('http://acme.com')
    expect(websiteUrl('https://acme.com/about')).toBe('https://acme.com/about')
  })
})

describe('card text', () => {
  it('shortens a date to month and day', () => {
    expect(shortDate('2026-03-14')).toBe('Mar 14')
  })

  it('makes initials from a name', () => {
    expect(initials('Chloe Adams')).toBe('CA')
    expect(initials('Omar Al Haddad')).toBe('OH')
    expect(initials('Cher')).toBe('C')
  })
})
