import { Link } from 'react-router'
import EmptyState from './EmptyState'

export default function NotFound({ what, back, backLabel }: { what: string; back: string; backLabel: string }) {
  return (
    <section className="panel">
      <EmptyState text={`This ${what} doesn't exist. It may have been deleted.`} />
      <p style={{ textAlign: 'center' }}>
        <Link className="link" to={back}>
          Back to {backLabel}
        </Link>
      </p>
    </section>
  )
}
