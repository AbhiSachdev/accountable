import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import ConfirmDelete from '../components/ConfirmDelete'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import NotFound from '../components/NotFound'
import type { ApiError } from '../lib/api'
import PageHeader from '../components/PageHeader'
import { LateTag, StageTag, StatusTag } from '../components/Tag'
import TimelinePanel from '../components/TimelinePanel'
import ContactForm from '../forms/ContactForm'
import DealForm from '../forms/DealForm'
import OrganizationForm, { industriesOf } from '../forms/OrganizationForm'
import { organizationDelete } from '../lib/deleteMessages'
import { date, money, todayIso, websiteUrl } from '../lib/format'
import {
  useAddContact,
  useAddDeal,
  useContacts,
  useDeleteOrganization,
  useEditOrganization,
  useOrganization,
  useOrganizations,
} from '../lib/queries'
import { isLate, isOpen } from '../lib/stages'
import { usePageTitle } from '../lib/usePageTitle'
import styles from './Record.module.css'
import { EditDelete, Figure } from './RecordParts'

type Dialog = 'edit' | 'delete' | 'contact' | 'deal' | null

export default function OrganizationPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const show = useMessage()
  const today = todayIso()
  const { data, error } = useOrganization(id)
  const organizations = useOrganizations()
  const contacts = useContacts()
  const edit = useEditOrganization()
  const remove = useDeleteOrganization()
  const addContact = useAddContact()
  const addDeal = useAddDeal()
  const [dialog, setDialog] = useState<Dialog>(null)
  usePageTitle(data?.name ?? 'Organization')

  if ((error as ApiError | null)?.status === 404)
    return <NotFound what="organization" back="/organizations" backLabel="organizations" />
  if (!data) return null

  const close = () => setDialog(null)
  const failed = (what: string) => () => show(`Couldn't save the ${what}. Try again.`)
  const openValue = data.deals.filter((d) => isOpen(d.stage)).reduce((sum, d) => sum + d.value, 0)
  const wonValue = data.deals.filter((d) => d.stage === 'won').reduce((sum, d) => sum + d.value, 0)

  return (
    <>
      <PageHeader
        title={data.name}
        line={data.industry}
        actions={<EditDelete onEdit={() => setDialog('edit')} onDelete={() => setDialog('delete')} />}
      />
      <div className={styles.grid}>
        <div className={styles.side}>
          <section className="panel" aria-label="Details">
            <h2 className="panel-title">Details</h2>
            <dl className={styles.details}>
              <dt>Industry</dt>
              <dd>{data.industry}</dd>
              <dt>Website</dt>
              <dd>
                {data.website && (
                  <a className="link" href={websiteUrl(data.website)} target="_blank" rel="noreferrer">
                    {data.website}
                  </a>
                )}
              </dd>
              <dt>Notes</dt>
              <dd className={styles.notes}>{data.notes}</dd>
            </dl>
            <div className={styles.figures}>
              <Figure label="Open pipeline" value={money(openValue)} />
              <Figure label="Revenue won" value={money(wonValue)} />
            </div>
          </section>
          <section className="panel" aria-label="Contacts">
            <div className={styles.panelHead}>
              <h2 className="panel-title">Contacts</h2>
              <button type="button" className="button small" onClick={() => setDialog('contact')}>
                <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
                Add contact
              </button>
            </div>
            {data.contacts.length === 0 && <p className={styles.none}>No contacts yet.</p>}
            <ul className={styles.items}>
              {data.contacts.map((c) => (
                <li key={c.id} className={styles.item}>
                  <Link className={styles.itemName} to={`/contacts/${c.id}`}>
                    {c.name}
                  </Link>
                  <span className={styles.itemMeta}>{c.job_title}</span>
                  <StatusTag status={c.status} />
                </li>
              ))}
            </ul>
          </section>
          <section className="panel" aria-label="Deals">
            <div className={styles.panelHead}>
              <h2 className="panel-title">Deals</h2>
              <button type="button" className="button small" onClick={() => setDialog('deal')}>
                <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
                Add deal
              </button>
            </div>
            {data.deals.length === 0 && <p className={styles.none}>No deals yet.</p>}
            <ul className={styles.items}>
              {data.deals.map((d) => (
                <li key={d.id} className={styles.item}>
                  <Link className={styles.itemName} to={`/deals/${d.id}`}>
                    {d.name}
                  </Link>
                  <StageTag stage={d.stage} />
                  <span className="mono">{money(d.value)}</span>
                  <span className={isLate(d, today) ? `${styles.itemMeta} ${styles.late}` : styles.itemMeta}>
                    {date(d.close_date)}
                  </span>
                  {isLate(d, today) && <LateTag />}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <TimelinePanel kind="organizations" id={id} showOn="all" />
      </div>

      <FormDialog title="Edit organization" open={dialog === 'edit'} onClose={close}>
        <OrganizationForm
          industries={industriesOf(organizations.data)}
          initial={data}
          saving={edit.isPending}
          onCancel={close}
          onSave={(values) => edit.mutate({ id, ...values }, { onSuccess: close, onError: failed('organization') })}
        />
      </FormDialog>
      <FormDialog title="Add contact" open={dialog === 'contact'} onClose={close}>
        <ContactForm
          organizations={organizations.data ?? []}
          initial={{ organization_id: id }}
          saving={addContact.isPending}
          onCancel={close}
          onSave={(values) => addContact.mutate(values, { onSuccess: close, onError: failed('contact') })}
        />
      </FormDialog>
      <FormDialog title="Add deal" open={dialog === 'deal'} onClose={close}>
        <DealForm
          organizations={organizations.data ?? []}
          contacts={contacts.data ?? []}
          today={today}
          initial={{ organization_id: id }}
          saving={addDeal.isPending}
          onCancel={close}
          onSave={(values) => addDeal.mutate(values, { onSuccess: close, onError: failed('deal') })}
        />
      </FormDialog>
      {dialog === 'delete' && (
        <ConfirmDelete
          what="organization"
          message={organizationDelete(data.name, data.counts)}
          busy={remove.isPending}
          onClose={close}
          onConfirm={() =>
            remove.mutate(id, {
              onSuccess: () => navigate('/organizations'),
              onError: () => show("Couldn't delete the organization. Try again."),
            })
          }
        />
      )}
    </>
  )
}
