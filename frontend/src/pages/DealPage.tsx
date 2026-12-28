import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import ConfirmDelete from '../components/ConfirmDelete'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import NotFound from '../components/NotFound'
import type { ApiError } from '../lib/api'
import PageHeader from '../components/PageHeader'
import { LateTag, StageTag } from '../components/Tag'
import TimelinePanel from '../components/TimelinePanel'
import DealForm from '../forms/DealForm'
import { dealDelete } from '../lib/deleteMessages'
import { date, money, todayIso } from '../lib/format'
import { useContacts, useDeal, useDeleteDeal, useEditDeal, useOrganizations } from '../lib/queries'
import { STAGES, expected, isLate } from '../lib/stages'
import type { Stage } from '../lib/types'
import { usePageTitle } from '../lib/usePageTitle'
import styles from './Record.module.css'
import { EditDelete } from './RecordParts'

function StageRow({ stage }: { stage: Stage }) {
  const current = STAGES.findIndex((s) => s.key === stage)
  return (
    <ol className={styles.stages} aria-label="Stages">
      {STAGES.map((s, i) => {
        const here = i === current
        const passed = stage !== 'lost' && i < current
        const style = here
          ? { background: s.color, color: s.on }
          : passed
            ? { background: s.tint, color: s.ink }
            : undefined
        return (
          <li key={s.key} className={styles.step} style={style} aria-current={here ? 'step' : undefined}>
            {s.label}
          </li>
        )
      })}
    </ol>
  )
}

export default function DealPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const show = useMessage()
  const today = todayIso()
  const { data, error } = useDeal(id)
  const organizations = useOrganizations()
  const contacts = useContacts()
  const edit = useEditDeal()
  const remove = useDeleteDeal()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  usePageTitle(data?.name ?? 'Deal')

  if ((error as ApiError | null)?.status === 404) return <NotFound what="deal" back="/deals" backLabel="deals" />
  if (!data) return null

  const close = () => setDialog(null)
  const late = isLate(data, today)

  return (
    <>
      <PageHeader
        title={data.name}
        line={data.organization.name}
        actions={<EditDelete onEdit={() => setDialog('edit')} onDelete={() => setDialog('delete')} />}
      />
      <StageRow stage={data.stage} />
      <div className={styles.grid}>
        <section className="panel" aria-label="Details">
          <h2 className="panel-title">Details</h2>
          <dl className={styles.details}>
            <dt>Stage</dt>
            <dd>
              <StageTag stage={data.stage} />
            </dd>
            <dt>Value</dt>
            <dd className="mono">{money(data.value)}</dd>
            <dt>Probability</dt>
            <dd className="mono">{data.probability}%</dd>
            <dt>Expected</dt>
            <dd className="mono">{money(expected(data))}</dd>
            <dt>Close date</dt>
            <dd>
              <span className={late ? styles.late : undefined}>{date(data.close_date)}</span> {late && <LateTag />}
            </dd>
            <dt>Organization</dt>
            <dd>
              <Link className="link" to={`/organizations/${data.organization.id}`}>
                {data.organization.name}
              </Link>
            </dd>
            <dt>Main contact</dt>
            <dd>
              {data.contact && (
                <Link className="link" to={`/contacts/${data.contact.id}`}>
                  {data.contact.name}
                </Link>
              )}
            </dd>
          </dl>
        </section>
        <TimelinePanel kind="deals" id={id} logOn={{ deal_id: id }} />
      </div>

      <FormDialog title="Edit deal" open={dialog === 'edit'} onClose={close}>
        <DealForm
          organizations={organizations.data ?? []}
          contacts={contacts.data ?? []}
          today={today}
          initial={data}
          saving={edit.isPending}
          onCancel={close}
          onSave={(values) =>
            edit.mutate(
              { id, ...values },
              { onSuccess: close, onError: () => show("Couldn't save the deal. Try again.") },
            )
          }
        />
      </FormDialog>
      {dialog === 'delete' && (
        <ConfirmDelete
          what="deal"
          message={dealDelete(data.name, data.activity_count)}
          busy={remove.isPending}
          onClose={close}
          onConfirm={() =>
            remove.mutate(id, {
              onSuccess: () => navigate('/deals'),
              onError: () => show("Couldn't delete the deal. Try again."),
            })
          }
        />
      )}
    </>
  )
}
