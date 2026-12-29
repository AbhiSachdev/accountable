import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import ConfirmDelete from '../components/ConfirmDelete'
import DataTable, { type Column } from '../components/DataTable'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import PageHeader from '../components/PageHeader'
import OrganizationForm, { industriesOf } from '../forms/OrganizationForm'
import { organizationDelete } from '../lib/deleteMessages'
import { money, websiteUrl } from '../lib/format'
import {
  useAddOrganization,
  useDeleteOrganization,
  useEditOrganization,
  useOrganization,
  useOrganizations,
} from '../lib/queries'
import type { OrganizationRow } from '../lib/types'
import { usePageTitle } from '../lib/usePageTitle'

const stop = (event: { stopPropagation: () => void }) => event.stopPropagation()

const columns: Column<OrganizationRow>[] = [
  { id: 'name', header: 'Name', value: (o) => o.name },
  { id: 'industry', header: 'Industry', value: (o) => o.industry },
  {
    id: 'website',
    header: 'Website',
    value: (o) => o.website,
    cell: (o) =>
      o.website && (
        <a className="link" href={websiteUrl(o.website)} target="_blank" rel="noreferrer" onClick={stop}>
          {o.website}
        </a>
      ),
  },
  { id: 'contacts', header: 'Contacts', value: (o) => o.contact_count, align: 'right', search: false },
  { id: 'open_deals', header: 'Open deals', value: (o) => o.open_deal_count, align: 'right', search: false },
  {
    id: 'open_value',
    header: 'Open value',
    value: (o) => o.open_value,
    cell: (o) => money(o.open_value),
    align: 'right',
    search: false,
  },
]

export default function Organizations() {
  usePageTitle('Organizations')
  const navigate = useNavigate()
  const show = useMessage()
  const { data } = useOrganizations()
  const [editing, setEditing] = useState<OrganizationRow | 'new' | null>(null)
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null)
  const details = useOrganization(deleting?.id)
  const add = useAddOrganization()
  const edit = useEditOrganization()
  const remove = useDeleteOrganization()
  const industries = useMemo(() => industriesOf(data), [data])

  const close = () => setEditing(null)
  const failed = () => show("Couldn't save the organization. Try again.")

  return (
    <>
      <PageHeader
        title="Organizations"
        line={data && `${data.length} organizations`}
        actions={
          <button type="button" className="button" onClick={() => setEditing('new')}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
            Add organization
          </button>
        }
      />
      {data && (
        <DataTable
          label="Organizations"
          rows={data}
          columns={columns}
          rowName={(o) => o.name}
          rowHref={(o) => `/organizations/${o.id}`}
          onOpen={(o) => navigate(`/organizations/${o.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          onAdd={() => setEditing('new')}
          emptyText="No organizations yet."
          addLabel="Add organization"
        />
      )}
      <FormDialog
        title={editing === 'new' ? 'Add organization' : 'Edit organization'}
        open={editing !== null}
        onClose={close}
      >
        {editing && (
          <OrganizationForm
            industries={industries}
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
          what="organization"
          message={details.data && organizationDelete(deleting.name, details.data.counts)}
          busy={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => setDeleting(null),
              onError: () => show("Couldn't delete the organization. Try again."),
            })
          }
        />
      )}
    </>
  )
}
