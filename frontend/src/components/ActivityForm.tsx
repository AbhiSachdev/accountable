import { format } from 'date-fns'
import { useState, type FormEvent } from 'react'
import Field from '../forms/Field'
import formStyles from '../forms/Form.module.css'
import type { Activity } from '../lib/types'
import styles from './ActivityForm.module.css'

export type ActivityValues = {
  type: 'note' | 'call' | 'email'
  description: string
  occurred_at: string
  follow_up_date: string | null
}

type Props = {
  initial?: Activity
  submitLabel: string
  onSave: (values: ActivityValues) => void
  onCancel?: () => void
  saving?: boolean
}

const TYPES = [
  { key: 'note', label: 'Note' },
  { key: 'call', label: 'Call' },
  { key: 'email', label: 'Email' },
] as const

const stamp = (time: Date) => format(time, "yyyy-MM-dd'T'HH:mm:ss")

export default function ActivityForm({ initial, submitLabel, onSave, onCancel, saving }: Props) {
  // The field shows minutes. Left alone, the exact time is sent, so entries keep their order:
  // an edited activity keeps its own time, and a new one gets the moment it's saved.
  const [start] = useState(() => initial?.occurred_at ?? stamp(new Date()))
  const [values, setValues] = useState(() => ({
    type: initial && initial.type !== 'stage' ? initial.type : 'note',
    description: initial?.description ?? '',
    when: start.slice(0, 16),
    followUp: initial?.follow_up_date ?? '',
  }))
  const [error, setError] = useState('')
  const set = (change: Partial<typeof values>) => setValues((v) => ({ ...v, ...change }))

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!values.description.trim()) {
      setError('Enter a description')
      return
    }
    setError('')
    onSave({
      type: values.type,
      description: values.description.trim(),
      occurred_at: values.when !== start.slice(0, 16) ? values.when : (initial?.occurred_at ?? stamp(new Date())),
      follow_up_date: values.followUp || null,
    })
  }

  return (
    <form className={`${formStyles.form} ${styles.form}`} onSubmit={submit} noValidate>
      <div className={styles.types} role="radiogroup" aria-label="Type">
        {TYPES.map((t) => (
          <label key={t.key} className={styles.type}>
            <input
              type="radio"
              name="type"
              value={t.key}
              checked={values.type === t.key}
              onChange={() => set({ type: t.key })}
            />
            {t.label}
          </label>
        ))}
      </div>
      <Field label="Description" error={error} wide>
        {(id, describedBy) => (
          <textarea
            id={id}
            value={values.description}
            onChange={(e) => set({ description: e.target.value })}
            aria-invalid={!!error}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="When">
        {(id) => (
          <input
            id={id}
            type="datetime-local"
            required
            value={values.when}
            onChange={(e) => set({ when: e.target.value })}
          />
        )}
      </Field>
      <Field label="Follow-up date">
        {(id) => (
          <input id={id} type="date" value={values.followUp} onChange={(e) => set({ followUp: e.target.value })} />
        )}
      </Field>
      <div className={formStyles.actions}>
        {onCancel && (
          <button type="button" className="button quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="button" disabled={saving}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
