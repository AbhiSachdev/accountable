import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { useQueryClient } from '@tanstack/react-query'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import FormDialog from '../components/FormDialog'
import { useMessage } from '../components/Messages'
import DealForm from '../forms/DealForm'
import { boardFigures, moveCard, toColumns } from '../lib/board'
import { todayIso } from '../lib/format'
import { useAddDeal, useContacts, useDeals, useMoveDeal, useOrganizations } from '../lib/queries'
import { STAGES, isOpen, stageOf } from '../lib/stages'
import type { DealRow, Stage } from '../lib/types'
import { usePageTitle } from '../lib/usePageTitle'
import BoardHeader from './pipeline/BoardHeader'
import styles from './pipeline/board.module.css'
import Column from './pipeline/Column'
import { CardBody } from './pipeline/DealCard'

type Ids = Record<Stage, number[]>

const KEYS = STAGES.map((s) => s.key)
const isStage = (id: UniqueIdentifier): id is Stage => KEYS.includes(id as Stage)

function idsOf(columns: Record<Stage, DealRow[]>): Ids {
  return Object.fromEntries(KEYS.map((stage) => [stage, columns[stage].map((d) => d.id)])) as Ids
}

function stageHolding(id: UniqueIdentifier, ids: Ids): Stage | undefined {
  return isStage(id) ? id : KEYS.find((stage) => ids[stage].includes(id as number))
}

export default function Pipeline() {
  usePageTitle('Pipeline')
  const client = useQueryClient()
  const show = useMessage()
  const today = todayIso()
  const { data } = useDeals()
  const organizations = useOrganizations()
  const contacts = useContacts()
  const add = useAddDeal()
  const save = useMoveDeal()
  const [adding, setAdding] = useState<Stage | null>(null)
  // While a card is dragged, the board shows this order; it is dropped into the saved data on release.
  const [dragged, setDragged] = useState<{ id: number; keyboard: boolean; ids: Ids } | null>(null)

  const deals = useMemo(() => data ?? [], [data])
  const columns = useMemo(() => toColumns(deals), [deals])
  const figures = useMemo(() => boardFigures(deals), [deals])
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals])
  const shown = dragged ? dragged.ids : idsOf(columns)
  const shownRef = useRef(shown)
  useLayoutEffect(() => {
    shownRef.current = shown
  })

  // Up and down move within the column. Left and right move to the same place in the next column.
  const coordinateGetter: KeyboardCoordinateGetter = (
    event,
    { active, context: { collisionRect, droppableRects } },
  ) => {
    if (!collisionRect || !event.code.startsWith('Arrow')) return undefined
    event.preventDefault()
    const ids = shownRef.current
    const stage = stageHolding(active, ids)!
    const index = ids[stage].indexOf(active as number)
    let target: UniqueIdentifier | undefined
    if (event.code === 'ArrowDown') target = ids[stage][index + 1]
    if (event.code === 'ArrowUp') target = ids[stage][index - 1]
    if (event.code === 'ArrowRight' || event.code === 'ArrowLeft') {
      const next = KEYS[KEYS.indexOf(stage) + (event.code === 'ArrowRight' ? 1 : -1)]
      if (next) target = ids[next][Math.min(index, ids[next].length - 1)] ?? next
    }
    const rect = target === undefined ? undefined : droppableRects.get(target)
    if (!rect) return undefined
    return { x: rect.left, y: event.code === 'ArrowDown' ? rect.top + rect.height - collisionRect.height : rect.top }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  // The card moves at once. If the save fails, that card goes back, even when the app can't be reached;
  // the refresh after every save then puts back the exact order.
  function drop(id: number, stage: Stage, index: number) {
    const original = byId.get(id)!
    void client.cancelQueries({ queryKey: ['deals'], exact: true })
    client.setQueryData<DealRow[]>(['deals'], (deals) => moveCard(deals!, id, stage, index, today))
    save.mutateAsync({ id, stage, index }).catch(() => {
      client.setQueryData<DealRow[]>(['deals'], (deals) => deals!.map((d) => (d.id === id ? original : d)))
      show("The move wasn't saved.")
    })
  }

  function onDragStart({ active, activatorEvent }: DragStartEvent) {
    setDragged({ id: active.id as number, keyboard: activatorEvent instanceof KeyboardEvent, ids: idsOf(columns) })
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return
    setDragged((current) => {
      if (!current) return current
      const from = stageHolding(active.id, current.ids)
      const to = stageHolding(over.id, current.ids)
      if (!from || !to || from === to) return current
      const target = current.ids[to]
      const overIndex = target.indexOf(over.id as number)
      const translated = active.rect.current.translated
      const below = translated && translated.top > over.rect.top + over.rect.height / 2
      const index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : target.length
      const ids = {
        ...current.ids,
        [from]: current.ids[from].filter((id) => id !== active.id),
        [to]: [...target.slice(0, index), active.id as number, ...target.slice(index)],
      }
      return { ...current, ids }
    })
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const ids = dragged!.ids
    setDragged(null)
    const id = active.id as number
    const stage = stageHolding(id, ids)!
    let index = ids[stage].indexOf(id)
    if (over && over.id !== id && !isStage(over.id) && stageHolding(over.id, ids) === stage)
      index = ids[stage].indexOf(over.id as number)
    const deal = byId.get(id)!
    if (stage !== deal.stage || index !== columns[stage].findIndex((d) => d.id === id)) drop(id, stage, index)
  }

  const name = (id: UniqueIdentifier) => byId.get(id as number)?.name ?? ''
  const column = (id: UniqueIdentifier) => stageOf(stageHolding(id, shownRef.current)!).label
  const accessibility = {
    screenReaderInstructions: {
      draggable:
        'To move a deal, press Space. Up and down arrows move it within a column, left and right arrows move it to the next column. Press Space to drop it, or Escape to cancel.',
    },
    announcements: {
      onDragStart: ({ active }: { active: { id: UniqueIdentifier } }) => `Picked up ${name(active.id)}.`,
      onDragOver: ({ active, over }: { active: { id: UniqueIdentifier }; over: { id: UniqueIdentifier } | null }) =>
        !over || over.id === active.id
          ? `${name(active.id)} is in ${column(active.id)}.`
          : isStage(over.id)
            ? `${name(active.id)} is over ${stageOf(over.id).label}.`
            : `${name(active.id)} is over ${name(over.id)} in ${column(over.id)}.`,
      onDragEnd: ({ active }: { active: { id: UniqueIdentifier } }) =>
        `Dropped ${name(active.id)} in ${column(active.id)}.`,
      onDragCancel: ({ active }: { active: { id: UniqueIdentifier } }) =>
        `Stopped moving ${name(active.id)}. It is back where it was.`,
    },
  }

  const active = dragged && byId.get(dragged.id)

  return (
    <div className={styles.page}>
      <BoardHeader
        open={figures.open}
        values={Object.fromEntries(KEYS.map((stage) => [stage, figures.columns[stage].value])) as Record<Stage, number>}
        onAdd={() => setAdding('new')}
      />
      {data && (
        <div className={styles.scroll}>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
            accessibility={accessibility}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDragEnd={onDragEnd}
            onDragCancel={() => setDragged(null)}
          >
            <div className={styles.board}>
              {KEYS.map((stage) => (
                <Column
                  key={stage}
                  stage={stage}
                  deals={shown[stage].map((id) => byId.get(id)!)}
                  figures={figures.columns[stage]}
                  today={today}
                  onAdd={setAdding}
                />
              ))}
            </div>
            <DragOverlay>
              {active && (
                <div
                  data-testid="dragged-card"
                  className={`${styles.card} ${styles.lifted} ${isOpen(active.stage) ? '' : styles.small}`}
                >
                  <CardBody deal={active} today={today} />
                  {dragged.keyboard && (
                    <p className={styles.hint}>Picked up. Use the arrow keys to move it, then Space to drop it.</p>
                  )}
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </div>
      )}
      <FormDialog title="Add deal" open={adding !== null} onClose={() => setAdding(null)}>
        {adding && (
          <DealForm
            organizations={organizations.data ?? []}
            contacts={contacts.data ?? []}
            today={today}
            initial={{ stage: adding }}
            saving={add.isPending}
            onCancel={() => setAdding(null)}
            onSave={(values) =>
              add.mutate(values, {
                onSuccess: () => setAdding(null),
                onError: () => show("Couldn't save the deal. Try again."),
              })
            }
          />
        )}
      </FormDialog>
    </div>
  )
}
