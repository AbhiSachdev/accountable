import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import ConfirmDelete from '../components/ConfirmDelete'
import DataTable, { type Column } from '../components/DataTable'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import PageHeader from '../components/PageHeader'
import { StatusTag } from '../components/Tag'
import ContactForm from '../forms/ContactForm'
import { contactDelete } from '../lib/deleteMessages'
import {
  useAddContact,
  useContact,
  useContacts,
  useDeleteContact,
  useEditContact,
  useOrganizations,
} from '../lib/queries'
import { STATUSES, statusOf } from '../lib/stages'
import type { ContactRow, Status } from '../lib/types'
import { usePageTitle } from '../lib/usePageTitle'
import styles from './Contacts.module.css'

const stop = (event: { stopPropagation: () => void }) => event.stopPropagation()

const columns: Column<ContactRow>[] = [
  { id: 'name', header: 'Name', value: (c) => c.name },
  { id: 'job_title', header: 'Job title', value: (c) => c.job_title },
  {
    id: 'organization',
    header: 'Organization',
    value: (c) => c.organization_name ?? '',
    cell: (c) =>
      c.organization_id && (
        <Link className="link" to={`/organizations/${c.organization_id}`} onClick={stop}>
          {c.organization_name}
        </Link>
      ),
  },
  {
    id: 'status',
    header: 'Status',
    value: (c) => statusOf(c.status).label,
    sortValue: (c) => STATUSES.findIndex((s) => s.key === c.status),
    cell: (c) => <StatusTag status={c.status} />,
  },
  {
    id: 'email',
    header: 'Email',
    value: (c) => c.email,
    cell: (c) =>
      c.email && (
        <a className="link" href={`mailto:${c.email}`} onClick={stop}>
          {c.email}
        </a>
      ),
  },
  {
    id: 'phone',
    header: 'Phone',
    value: (c) => c.phone,
    cell: (c) =>
      c.phone && (
        <a className="link" href={`tel:${c.phone}`} onClick={stop}>
          {c.phone}
        </a>
      ),
  },
]

export default function Contacts() {
  usePageTitle('Contacts')
  const navigate = useNavigate()
  const show = useMessage()
  const { data } = useContacts()
  const organizations = useOrganizations()
  const [status, setStatus] = useState<Status | null>(null)
  const [editing, setEditing] = useState<ContactRow | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ContactRow | null>(null)
  const details = useContact(deleting?.id)
  const add = useAddContact()
  const edit = useEditContact()
  const remove = useDeleteContact()
  const rows = useMemo(() => (status && data ? data.filter((c) => c.status === status) : data), [data, status])

  const close = () => setEditing(null)
  const failed = () => show("Couldn't save the contact. Try again.")

  const chips = data && (
    <div className={styles.chips} role="group" aria-label="Filter by status">
      {[{ key: null, label: 'All' }, ...STATUSES].map((s) => (
        <button
          key={s.label}
          type="button"
          className={styles.chip}
          aria-pressed={status === s.key}
          onClick={() => setStatus(s.key)}
        >
          {s.label}{' '}
          <span className={styles.count}>{s.key ? data.filter((c) => c.status === s.key).length : data.length}</span>
        </button>
      ))}
    </div>
  )

  return (
    <>
      <PageHeader
        title="Contacts"
        line={data && `${data.length} contacts`}
        actions={
          <button type="button" className="button" onClick={() => setEditing('new')}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
            Add contact
          </button>
        }
      />
      {rows && (
        <DataTable
          label="Contacts"
          rows={rows}
          columns={columns}
          rowName={(c) => c.name}
          rowHref={(c) => `/contacts/${c.id}`}
          onOpen={(c) => navigate(`/contacts/${c.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          onAdd={() => setEditing('new')}
          emptyText={status ? `No ${statusOf(status).label.toLowerCase()} contacts.` : 'No contacts yet.'}
          addLabel="Add contact"
          filters={chips}
        />
      )}
      <FormDialog title={editing === 'new' ? 'Add contact' : 'Edit contact'} open={editing !== null} onClose={close}>
        {editing && (
          <ContactForm
            organizations={organizations.data ?? []}
            initial={editing === 'new' ? {} : editing}
            saving={add.isPending || edit.isPending}
            onCancel={close}
            onSave={(values) =>
              editing === 'new'
                ? add.mutate(values, { onSuccess: close, onError: failed })
                : edit.mutate({ id: editing.id, ...values }, { onSuccess: close, onError: failed })
            }
          />
        )}
      </FormDialog>
      {deleting && (
        <ConfirmDelete
          what="contact"
          message={details.data && contactDelete(deleting.name, details.data.counts)}
          busy={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => setDeleting(null),
              onError: () => show("Couldn't delete the contact. Try again."),
            })
          }
        />
      )}
    </>
  )
}
