import { format, formatDistanceStrict, parseISO } from 'date-fns'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export function money(value: number): string {
  return dollars.format(value)
}

export function moneyShort(value: number): string {
  if (value >= 1_000_000) return `$${+(value / 1_000_000).toFixed(1)}M`
  if (value >= 100_000) return `$${Math.round(value / 1000)}K`
  if (value >= 1000) return `$${+(value / 1000).toFixed(1)}K`
  return money(value)
}

export function date(value: string): string {
  return format(parseISO(value), 'MMM d, yyyy')
}

export function dateTime(value: string): string {
  return format(parseISO(value), 'MMM d, yyyy, h:mm a')
}

export function ago(value: string, now = new Date()): string {
  return formatDistanceStrict(parseISO(value), now, { addSuffix: true, roundingMethod: 'floor' })
}

export function websiteUrl(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}

export function todayIso(now = new Date()): string {
  return format(now, 'yyyy-MM-dd')
}

export function shortDate(value: string): string {
  return format(parseISO(value), 'MMM d')
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/)
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0][0]).toUpperCase()
}

export function count(n: number, word: string, plural = `${word}s`): string {
  return `${n} ${n === 1 ? word : plural}`
}
