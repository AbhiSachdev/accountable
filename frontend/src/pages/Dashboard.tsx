import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import PageHeader from '../components/PageHeader'
import ContactForm from '../forms/ContactForm'
import DealForm from '../forms/DealForm'
import { todayIso } from '../lib/format'
import { useAddContact, useAddDeal, useContacts, useDashboard, useEditActivity, useOrganizations } from '../lib/queries'
import { usePageTitle } from '../lib/usePageTitle'
import FollowUps from './dashboard/FollowUps'
import Funnel from './dashboard/Funnel'
import MoneyPanels from './dashboard/MoneyPanels'
import RecentActivity from './dashboard/RecentActivity'
import WonCharts from './dashboard/WonCharts'
import styles from './dashboard/dashboard.module.css'

function greeting(now: Date) {
  const hour = now.getHours()
  return hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.'
}

export default function Dashboard() {
  usePageTitle('Dashboard')
  const show = useMessage()
  const now = new Date()
  const today = todayIso(now)
  const { data } = useDashboard()
  const organizations = useOrganizations()
  const contacts = useContacts()
  const addContact = useAddContact()
  const addDeal = useAddDeal()
  const edit = useEditActivity()
  const [adding, setAdding] = useState<'contact' | 'deal' | null>(null)
  const close = () => setAdding(null)

  return (
    <>
      <PageHeader
        title={
          <span className={styles.greeting}>
            {greeting(now)} <span className={styles.date}>{format(now, 'EEEE, MMMM d')}</span>
          </span>
        }
        actions={
          <>
            <button type="button" className="button quiet" onClick={() => setAdding('contact')}>
              <Plus size={16} aria-hidden="true" />
              Add contact
            </button>
            <button type="button" className="button" onClick={() => setAdding('deal')}>
              <Plus size={16} aria-hidden="true" />
              Add deal
            </button>
          </>
        }
      />
      {data && (
        <div className={styles.grid}>
          <FollowUps
            overdue={data.follow_ups.overdue}
            upcoming={data.follow_ups.upcoming}
            today={today}
            onTick={(entry) =>
              edit.mutateAsync({ id: entry.id, done: true }).catch(() => show("Couldn't save the activity. Try again."))
            }
          />
          <MoneyPanels open={data.open} by_stage={data.by_stage} won={data.won} win_rate={data.win_rate} />
          <WonCharts months={data.months} />
          <Funnel steps={data.funnel} />
          <RecentActivity entries={data.recent} />
        </div>
      )}
      <FormDialog title="Add contact" open={adding === 'contact'} onClose={close}>
        {adding === 'contact' && (
          <ContactForm
            organizations={organizations.data ?? []}
            initial={{}}
            saving={addContact.isPending}
            onCancel={close}
            onSave={(values) =>
              addContact.mutate(values, {
                onSuccess: close,
                onError: () => show("Couldn't save the contact. Try again."),
              })
            }
          />
        )}
      </FormDialog>
      <FormDialog title="Add deal" open={adding === 'deal'} onClose={close}>
        {adding === 'deal' && (
          <DealForm
            organizations={organizations.data ?? []}
            contacts={contacts.data ?? []}
            today={today}
            initial={{}}
            saving={addDeal.isPending}
            onCancel={close}
            onSave={(values) =>
              addDeal.mutate(values, { onSuccess: close, onError: () => show("Couldn't save the deal. Try again.") })
            }
          />
        )}
      </FormDialog>
    </>
  )
}
