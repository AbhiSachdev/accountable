import { useState } from 'react'
import { activityDelete } from '../lib/deleteMessages'
import { todayIso } from '../lib/format'
import { useAddActivity, useDeleteActivity, useEditActivity, useTimeline } from '../lib/queries'
import type { Activity } from '../lib/types'
import ActivityForm from './ActivityForm'
import ConfirmDelete from './ConfirmDelete'
import FormDialog from './FormDialog'
import { useMessage } from './Messages'
import Timeline from './Timeline'
import styles from './TimelinePanel.module.css'

type Props = {
  kind: 'organizations' | 'contacts' | 'deals'
  id: number
  showOn?: 'deals' | 'all'
  logOn?: { contact_id: number } | { deal_id: number }
}

export default function TimelinePanel({ kind, id, showOn, logOn }: Props) {
  const show = useMessage()
  const { data } = useTimeline(kind, id)
  const add = useAddActivity()
  const edit = useEditActivity()
  const remove = useDeleteActivity()
  const [logged, setLogged] = useState(0)
  const [editing, setEditing] = useState<Activity | null>(null)
  const [deleting, setDeleting] = useState<Activity | null>(null)
  const failed = () => show("Couldn't save the activity. Try again.")

  return (
    <section className="panel" aria-label="Timeline">
      <h2 className="panel-title">Timeline</h2>
      {logOn && (
        <div className={styles.log}>
          <ActivityForm
            key={logged}
            submitLabel="Log activity"
            saving={add.isPending}
            onSave={(values) =>
              add.mutate({ ...values, ...logOn }, { onSuccess: () => setLogged((n) => n + 1), onError: failed })
            }
          />
        </div>
      )}
      {data && (
        <Timeline
          entries={data}
          today={todayIso()}
          showOn={showOn}
          onToggle={(entry) => edit.mutateAsync({ id: entry.id, done: !entry.done }).catch(failed)}
          onEdit={setEditing}
          onDelete={setDeleting}
        />
      )}
      <FormDialog title="Edit activity" open={editing !== null} onClose={() => setEditing(null)}>
        {editing && (
          <ActivityForm
            initial={editing}
            submitLabel="Save"
            saving={edit.isPending}
            onCancel={() => setEditing(null)}
            onSave={(values) =>
              edit.mutate({ id: editing.id, ...values }, { onSuccess: () => setEditing(null), onError: failed })
            }
          />
        )}
      </FormDialog>
      {deleting && (
        <ConfirmDelete
          what="activity"
          message={activityDelete()}
          busy={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => setDeleting(null),
              onError: () => show("Couldn't delete the activity. Try again."),
            })
          }
        />
      )}
    </section>
  )
}
