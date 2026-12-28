import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import ConfirmDelete from '../components/ConfirmDelete'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import NotFound from '../components/NotFound'
import type { ApiError } from '../lib/api'
import PageHeader from '../components/PageHeader'
import { StageTag, StatusTag } from '../components/Tag'
import TimelinePanel from '../components/TimelinePanel'
import ContactForm from '../forms/ContactForm'
import { contactDelete } from '../lib/deleteMessages'
import { date, money } from '../lib/format'
import { useContact, useDeleteContact, useEditContact, useOrganizations } from '../lib/queries'
import { usePageTitle } from '../lib/usePageTitle'
import styles from './Record.module.css'
import { EditDelete } from './RecordParts'

export default function ContactPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const show = useMessage()
  const { data, error } = useContact(id)
  const organizations = useOrganizations()
  const edit = useEditContact()
  const remove = useDeleteContact()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  usePageTitle(data?.name ?? 'Contact')

  if ((error as ApiError | null)?.status === 404)
    return <NotFound what="contact" back="/contacts" backLabel="contacts" />
  if (!data) return null

  const close = () => setDialog(null)
  const line = [data.job_title, data.organization?.name].filter(Boolean).join(' at ')

  return (
    <>
      <PageHeader
        title={data.name}
        line={line}
        actions={<EditDelete onEdit={() => setDialog('edit')} onDelete={() => setDialog('delete')} />}
      />
      <div className={styles.grid}>
        <div className={styles.side}>
          <section className="panel" aria-label="Details">
            <h2 className="panel-title">Details</h2>
            <dl className={styles.details}>
              <dt>Job title</dt>
              <dd>{data.job_title}</dd>
              <dt>Status</dt>
              <dd>
                <StatusTag status={data.status} />
              </dd>
              <dt>Email</dt>
              <dd>
                {data.email && (
                  <a className="link" href={`mailto:${data.email}`}>
                    {data.email.split('@')[0]}
                    <wbr />@{data.email.split('@').slice(1).join('@')}
                  </a>
                )}
              </dd>
              <dt>Phone</dt>
              <dd>
                {data.phone && (
                  <a className="link" href={`tel:${data.phone}`}>
                    {data.phone}
                  </a>
                )}
              </dd>
              <dt>Organization</dt>
              <dd>
                {data.organization && (
                  <Link className="link" to={`/organizations/${data.organization.id}`}>
                    {data.organization.name}
                  </Link>
                )}
              </dd>
            </dl>
          </section>
          <section className="panel" aria-label="Deals">
            <h2 className="panel-title">Deals</h2>
            {data.deals.length === 0 && <p className={styles.none}>Not the main contact on any deal.</p>}
            <ul className={styles.items}>
              {data.deals.map((d) => (
                <li key={d.id} className={styles.item}>
                  <Link className={styles.itemName} to={`/deals/${d.id}`}>
                    {d.name}
                  </Link>
                  <StageTag stage={d.stage} />
                  <span className="mono">{money(d.value)}</span>
                  <span className={styles.itemMeta}>{date(d.close_date)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <TimelinePanel kind="contacts" id={id} showOn="deals" logOn={{ contact_id: id }} />
      </div>

      <FormDialog title="Edit contact" open={dialog === 'edit'} onClose={close}>
        <ContactForm
          organizations={organizations.data ?? []}
          initial={data}
          saving={edit.isPending}
          onCancel={close}
          onSave={(values) =>
            edit.mutate(
              { id, ...values },
              { onSuccess: close, onError: () => show("Couldn't save the contact. Try again.") },
            )
          }
        />
      </FormDialog>
      {dialog === 'delete' && (
        <ConfirmDelete
          what="contact"
          message={contactDelete(data.name, data.counts)}
          busy={remove.isPending}
          onClose={close}
          onConfirm={() =>
            remove.mutate(id, {
              onSuccess: () => navigate('/contacts'),
              onError: () => show("Couldn't delete the contact. Try again."),
            })
          }
        />
      )}
    </>
  )
}
