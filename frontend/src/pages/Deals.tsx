import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import ConfirmDelete from '../components/ConfirmDelete'
import DataTable, { type Column } from '../components/DataTable'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import PageHeader from '../components/PageHeader'
import { LateTag, StageTag } from '../components/Tag'
import DealForm from '../forms/DealForm'
import { dealDelete } from '../lib/deleteMessages'
import { date, money, todayIso } from '../lib/format'
import {
  useAddDeal,
  useContacts,
  useDeal,
  useDeals,
  useDeleteDeal,
  useEditDeal,
  useOrganizations,
} from '../lib/queries'
import { STAGES, expected, isLate, stageOf } from '../lib/stages'
import type { DealRow } from '../lib/types'
import { usePageTitle } from '../lib/usePageTitle'
import styles from './Deals.module.css'

const stop = (event: { stopPropagation: () => void }) => event.stopPropagation()

function dealColumns(today: string): Column<DealRow>[] {
  return [
    { id: 'name', header: 'Name', value: (d) => d.name },
    {
      id: 'organization',
      header: 'Organization',
      value: (d) => d.organization_name,
      cell: (d) => (
        <Link className="link" to={`/organizations/${d.organization_id}`} onClick={stop}>
          {d.organization_name}
        </Link>
      ),
    },
    {
      id: 'contact',
      header: 'Main contact',
      value: (d) => d.contact_name ?? '',
      cell: (d) =>
        d.contact_id && (
          <Link className="link" to={`/contacts/${d.contact_id}`} onClick={stop}>
            {d.contact_name}
          </Link>
        ),
    },
    {
      id: 'stage',
      header: 'Stage',
      value: (d) => stageOf(d.stage).label,
      sortValue: (d) => STAGES.findIndex((s) => s.key === d.stage),
      cell: (d) => <StageTag stage={d.stage} />,
    },
    { id: 'value', header: 'Value', value: (d) => d.value, cell: (d) => money(d.value), align: 'right', search: false },
    {
      id: 'probability',
      header: 'Probability',
      value: (d) => d.probability,
      cell: (d) => `${d.probability}%`,
      align: 'right',
      search: false,
    },
    {
      id: 'expected',
      header: 'Expected',
      value: expected,
      cell: (d) => money(expected(d)),
      align: 'right',
      search: false,
    },
    {
      id: 'close_date',
      header: 'Close date',
      value: (d) => d.close_date,
      search: false,
      cell: (d) =>
        isLate(d, today) ? (
          <span className={styles.late}>
            {date(d.close_date)} <LateTag />
          </span>
        ) : (
          date(d.close_date)
        ),
    },
  ]
}

export default function Deals() {
  usePageTitle('Deals')
  const navigate = useNavigate()
  const show = useMessage()
  const today = todayIso()
  const { data } = useDeals()
  const organizations = useOrganizations()
  const contacts = useContacts()
  const [columns] = useState(() => dealColumns(today))
  const [editing, setEditing] = useState<DealRow | 'new' | null>(null)
  const [deleting, setDeleting] = useState<DealRow | null>(null)
  const details = useDeal(deleting?.id)
  const add = useAddDeal()
  const edit = useEditDeal()
  const remove = useDeleteDeal()

  const close = () => setEditing(null)
  const failed = () => show("Couldn't save the deal. Try again.")

  return (
    <>
      <PageHeader
        title="Deals"
        line={data && `${data.length} deals`}
        actions={
          <button type="button" className="button" onClick={() => setEditing('new')}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
            Add deal
          </button>
        }
      />
      {data && (
        <DataTable
          label="Deals"
          rows={data}
          columns={columns}
          rowName={(d) => d.name}
          rowHref={(d) => `/deals/${d.id}`}
          onOpen={(d) => navigate(`/deals/${d.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          onAdd={() => setEditing('new')}
          emptyText="No deals yet."
          addLabel="Add deal"
        />
      )}
      <FormDialog title={editing === 'new' ? 'Add deal' : 'Edit deal'} open={editing !== null} onClose={close}>
        {editing && (
          <DealForm
            organizations={organizations.data ?? []}
            contacts={contacts.data ?? []}
            today={today}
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
          what="deal"
          message={details.data && dealDelete(deleting.name, details.data.activity_count)}
          busy={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => setDeleting(null),
              onError: () => show("Couldn't delete the deal. Try again."),
            })
          }
        />
      )}
    </>
  )
}
