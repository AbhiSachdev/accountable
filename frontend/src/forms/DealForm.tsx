import { addDays, format, parseISO } from 'date-fns'
import { useState, type FormEvent } from 'react'
import { STAGES, usualProbability } from '../lib/stages'
import type { Deal, Ref, Stage } from '../lib/types'
import Field, { FormActions } from './Field'
import styles from './Form.module.css'

export type DealValues = Pick<
  Deal,
  'name' | 'organization_id' | 'contact_id' | 'stage' | 'value' | 'probability' | 'close_date'
>
type ContactOption = Ref & { organization_id: number | null }

type Props = {
  organizations: Ref[]
  contacts: ContactOption[]
  today: string
  initial: Partial<Deal>
  onSave: (values: DealValues) => void
  onCancel: () => void
  saving?: boolean
}

const closes = (stage: Stage) => stage === 'won' || stage === 'lost'
const byName = (a: Ref, b: Ref) => a.name.localeCompare(b.name)

export default function DealForm({ organizations, contacts, today, initial, onSave, onCancel, saving }: Props) {
  const startStage = initial.stage ?? 'new'
  const [name, setName] = useState(initial.name ?? '')
  const [organizationId, setOrganizationId] = useState(initial.organization_id ? String(initial.organization_id) : '')
  const [contactId, setContactId] = useState(initial.contact_id ? String(initial.contact_id) : '')
  const [stage, setStage] = useState<Stage>(startStage)
  const [value, setValue] = useState(initial.value != null ? String(initial.value) : '')
  const [probability, setProbability] = useState(String(initial.probability ?? usualProbability(startStage)))
  const [closeDate, setCloseDate] = useState(
    initial.close_date ?? (closes(startStage) ? today : format(addDays(parseISO(today), 30), 'yyyy-MM-dd')),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const orgId = Number(organizationId)
  const theirs = contacts.filter((c) => orgId && c.organization_id === orgId).sort(byName)
  const others = contacts.filter((c) => !(orgId && c.organization_id === orgId)).sort(byName)

  function pickStage(next: Stage) {
    setStage(next)
    setProbability(String(usualProbability(next)))
    if (closes(next)) setCloseDate(today)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (!name.trim()) found.name = 'Enter a name'
    if (!organizationId) found.organization = 'Choose an organization'
    if (value === '' || Number(value) < 0 || !Number.isInteger(Number(value)))
      found.value = 'Enter a whole number of dollars'
    const chance = Number(probability)
    if (probability === '' || !Number.isInteger(chance) || chance < 0 || chance > 100)
      found.probability = 'Enter a number from 0 to 100'
    if (!closeDate) found.closeDate = 'Choose a close date'
    setErrors(found)
    if (Object.keys(found).length) return
    onSave({
      name: name.trim(),
      organization_id: orgId,
      contact_id: contactId ? Number(contactId) : null,
      stage,
      value: Number(value),
      probability: chance,
      close_date: closeDate,
    })
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name} wide>
        {(id, describedBy) => (
          <input
            id={id}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Organization" error={errors.organization}>
        {(id, describedBy) => (
          <select
            id={id}
            value={organizationId}
            onChange={(e) => setOrganizationId(e.target.value)}
            aria-invalid={!!errors.organization}
            aria-describedby={describedBy}
          >
            <option value="">Select an organization</option>
            {[...organizations].sort(byName).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Main contact">
        {(id) => (
          <select id={id} value={contactId} onChange={(e) => setContactId(e.target.value)}>
            {[...theirs, ...others].map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="">No main contact</option>
          </select>
        )}
      </Field>
      <Field label="Stage">
        {(id) => (
          <select id={id} value={stage} onChange={(e) => pickStage(e.target.value as Stage)}>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Value ($)" error={errors.value}>
        {(id, describedBy) => (
          <input
            id={id}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={!!errors.value}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Probability (%)" error={errors.probability}>
        {(id, describedBy) => (
          <input
            id={id}
            type="number"
            min={0}
            max={100}
            step={1}
            value={probability}
            onChange={(e) => setProbability(e.target.value)}
            aria-invalid={!!errors.probability}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Close date" error={errors.closeDate}>
        {(id, describedBy) => (
          <input
            id={id}
            type="date"
            value={closeDate}
            onChange={(e) => setCloseDate(e.target.value)}
            aria-invalid={!!errors.closeDate}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  )
}
