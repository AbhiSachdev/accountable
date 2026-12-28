import { useState, type FormEvent } from 'react'
import { STATUSES } from '../lib/stages'
import type { Contact, Ref, Status } from '../lib/types'
import Field, { FormActions } from './Field'
import styles from './Form.module.css'

export type ContactValues = Pick<Contact, 'name' | 'email' | 'phone' | 'job_title' | 'organization_id' | 'status'>

type Props = {
  organizations: Ref[]
  initial: Partial<Contact>
  onSave: (values: ContactValues) => void
  onCancel: () => void
  saving?: boolean
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function ContactForm({ organizations, initial, onSave, onCancel, saving }: Props) {
  const [name, setName] = useState(initial.name ?? '')
  const [email, setEmail] = useState(initial.email ?? '')
  const [phone, setPhone] = useState(initial.phone ?? '')
  const [jobTitle, setJobTitle] = useState(initial.job_title ?? '')
  const [organizationId, setOrganizationId] = useState(initial.organization_id ? String(initial.organization_id) : '')
  const [status, setStatus] = useState<Status>(initial.status ?? 'lead')
  const [errors, setErrors] = useState<Record<string, string>>({})

  function submit(event: FormEvent) {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (!name.trim()) found.name = 'Enter a name'
    if (email.trim() && !EMAIL.test(email.trim())) found.email = 'Enter an email like name@example.com'
    setErrors(found)
    if (Object.keys(found).length) return
    onSave({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      job_title: jobTitle.trim(),
      organization_id: organizationId ? Number(organizationId) : null,
      status,
    })
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name}>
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
      <Field label="Job title">
        {(id) => <input id={id} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(id, describedBy) => (
          <input
            id={id}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Phone">
        {(id) => <input id={id} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
      </Field>
      <Field label="Organization">
        {(id) => (
          <select id={id} value={organizationId} onChange={(e) => setOrganizationId(e.target.value)}>
            <option value="">No organization</option>
            {[...organizations]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <Field label="Status">
        {(id) => (
          <select id={id} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            {STATUSES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  )
}
