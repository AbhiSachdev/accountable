import { useId, useState, type FormEvent } from 'react'
import type { Organization } from '../lib/types'
import Field, { FormActions } from './Field'
import styles from './Form.module.css'

export type OrganizationValues = Pick<Organization, 'name' | 'website' | 'industry' | 'notes'>

export function industriesOf(organizations: { industry: string }[] = []) {
  return [...new Set(organizations.map((o) => o.industry).filter(Boolean))].sort()
}

type Props = {
  industries: string[]
  initial: Partial<Organization>
  onSave: (values: OrganizationValues) => void
  onCancel: () => void
  saving?: boolean
}

export default function OrganizationForm({ industries, initial, onSave, onCancel, saving }: Props) {
  const listId = useId()
  const [name, setName] = useState(initial.name ?? '')
  const [website, setWebsite] = useState(initial.website ?? '')
  const [industry, setIndustry] = useState(initial.industry ?? '')
  const [notes, setNotes] = useState(initial.notes ?? '')
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Enter a name')
      return
    }
    onSave({ name: name.trim(), website: website.trim(), industry: industry.trim(), notes: notes.trim() })
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field label="Name" error={error} wide>
        {(id, describedBy) => (
          <input
            id={id}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Website">
        {(id) => (
          <input id={id} value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="example.com" />
        )}
      </Field>
      <Field label="Industry">
        {(id) => (
          <>
            <input id={id} list={listId} value={industry} onChange={(e) => setIndustry(e.target.value)} />
            <datalist id={listId}>
              {industries.map((i) => (
                <option key={i} value={i} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <Field label="Notes" wide>
        {(id) => <textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}
      </Field>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  )
}
