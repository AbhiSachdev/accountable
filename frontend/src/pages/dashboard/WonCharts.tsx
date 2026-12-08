import { format, parseISO } from 'date-fns'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceDot, Tooltip, XAxis, YAxis } from 'recharts'
import { count, money, moneyShort } from '../../lib/format'
import type { Dashboard } from '../../lib/types'
import styles from './dashboard.module.css'

type Month = Dashboard['months'][number]

const monthName = (month: string) => format(parseISO(`${month}-01`), 'MMMM yyyy')
const monthShort = (month: string) => format(parseISO(`${month}-01`), 'MMM')
const tick = { fontSize: 11, fontFamily: 'var(--font-mono)', fill: 'var(--muted)' }

function tip(figure: (m: Month) => string) {
  return function Tip({ active, payload }: { active?: boolean; payload?: readonly { payload?: Month }[] }) {
    const m = payload?.[0]?.payload
    if (!active || !m) return null
    return (
      <div className={styles.tip}>
        <p>{monthName(m.month)}</p>
        <p className="mono">{figure(m)}</p>
      </div>
    )
  }
}

const RevenueTip = tip((m) => `${money(m.revenue)} won`)
const CountTip = tip((m) => `${count(m.count, 'deal')} won`)

export default function WonCharts({ months }: { months: Month[] }) {
  const revenue = months.reduce((sum, m) => sum + m.revenue, 0)
  const won = months.reduce((sum, m) => sum + m.count, 0)
  const peak = months.reduce((a, b) => (b.revenue > a.revenue ? b : a))
  const last = months[months.length - 1]

  return (
    <section className={`panel ${styles.year}`} aria-labelledby="year-title">
      <header className={styles.head}>
        <h2 id="year-title" className="panel-title">
          The last 12 months
        </h2>
        <p className={styles.note}>Deals count in the month they closed</p>
      </header>

      <div className={styles.chartHead}>
        <h3>Revenue won</h3>
        <p className={styles.note}>{money(revenue)} in total</p>
      </div>
      <div data-testid="revenue-chart">
        <AreaChart responsive style={{ width: '100%', height: 210 }} data={months} margin={{ top: 22, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--sea)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--sea)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" tickFormatter={monthShort} tick={tick} tickLine={false} axisLine={false} interval={0} />
          <YAxis tickFormatter={(v: number) => (v === 0 ? '$0' : moneyShort(v))} tick={tick} tickLine={false} axisLine={false} width={46} />
          <Tooltip content={RevenueTip} cursor={{ stroke: 'var(--mist)' }} />
          <Area type="linear" dataKey="revenue" stroke="var(--sea)" strokeWidth={2} fill="url(#revenue-fill)" activeDot={{ r: 4, fill: 'var(--sea)', stroke: 'none' }} />
          {peak.revenue > 0 && (
            <ReferenceDot
              x={peak.month}
              y={peak.revenue}
              r={4}
              fill="var(--sea)"
              stroke="none"
              label={{ value: moneyShort(peak.revenue), position: 'top', offset: 9, fill: 'var(--midnight)', fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
            />
          )}
          <ReferenceDot x={last.month} y={last.revenue} r={4} fill="var(--sea)" stroke="none" />
        </AreaChart>
      </div>

      <div className={styles.chartHead}>
        <h3>Deals won</h3>
        <p className={styles.note}>{won} in total</p>
      </div>
      <div data-testid="deals-chart">
        <BarChart responsive style={{ width: '100%', height: 150 }} data={months} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" tickFormatter={monthShort} tick={tick} tickLine={false} axisLine={false} interval={0} />
          <YAxis allowDecimals={false} tick={tick} tickLine={false} axisLine={false} width={46} />
          <Tooltip content={CountTip} cursor={{ fill: 'var(--hover)' }} />
          <Bar dataKey="count" fill="var(--marigold)" radius={[3, 3, 0, 0]} maxBarSize={22} />
        </BarChart>
      </div>

      <table className="visually-hidden">
        <caption>Revenue and deals won by month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Revenue won</th>
            <th scope="col">Deals won</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <th scope="row">{monthName(m.month)}</th>
              <td>{money(m.revenue)}</td>
              <td>{m.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
