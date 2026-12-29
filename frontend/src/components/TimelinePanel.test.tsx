import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { openApp } from '../test/render'
import { timeline } from '../test/samples'
import { failWith, replyWith, saves } from '../test/server'

const NOT_SAVED = "Couldn't save the activity. Try again."
const [call, stageEntry, note] = timeline

async function openTimeline(path: string) {
  openApp(path)
  const panel = within(await screen.findByRole('region', { name: 'Timeline' }))
  await panel.findByText(call.description)
  return panel
}

async function entry(description: string) {
  const text = await screen.findByText(description, { selector: 'li *' })
  return within(text.closest('li')!)
}

async function openDialog(button: 'Edit activity' | 'Delete activity', role: 'dialog' | 'alertdialog') {
  await userEvent.click((await entry(call.description)).getByRole('button', { name: button }))
  return within(await screen.findByRole(role))
}

const dialogCloses = (role: 'dialog' | 'alertdialog') =>
  waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument())

describe('logging an activity', () => {
  it('saves it on the contact, shows it, and clears the form for the next one', async () => {
    const panel = await openTimeline('/contacts/1')
    const logged = { ...call, id: 4, description: 'Agreed the rollout dates', follow_up_date: '2026-11-30' }
    replyWith('get', '/contacts/1/timeline', [logged, ...timeline])

    await userEvent.click(panel.getByRole('radio', { name: 'Call' }))
    await userEvent.type(panel.getByLabelText('Description'), 'Agreed the rollout dates')
    await userEvent.type(panel.getByLabelText('Follow-up date'), '2026-11-30')
    await userEvent.click(panel.getByRole('button', { name: 'Log activity' }))

    expect((await entry('Agreed the rollout dates')).getByText('Follow up Nov 30, 2026')).toBeInTheDocument()
    await waitFor(() => expect(panel.getByLabelText('Description')).toHaveValue(''))
    expect(panel.getByRole('radio', { name: 'Note' })).toBeChecked()
    expect(saves).toEqual([
      {
        method: 'POST',
        path: '/activities',
        body: {
          type: 'call',
          description: 'Agreed the rollout dates',
          occurred_at: '2026-11-23T10:30:00',
          follow_up_date: '2026-11-30',
          contact_id: 1,
        },
      },
    ])
  })

  it('saves it on the deal when logged from a deal', async () => {
    const panel = await openTimeline('/deals/2')
    await userEvent.type(panel.getByLabelText('Description'), 'Sent the quote')
    await userEvent.click(panel.getByRole('button', { name: 'Log activity' }))
    await waitFor(() => expect(panel.getByLabelText('Description')).toHaveValue(''))
    expect(saves).toEqual([
      {
        method: 'POST',
        path: '/activities',
        body: {
          type: 'note',
          description: 'Sent the quote',
          occurred_at: '2026-11-23T10:30:00',
          follow_up_date: null,
          deal_id: 2,
        },
      },
    ])
  })

  it('keeps what was typed when the save fails', async () => {
    failWith('post', '/activities')
    const panel = await openTimeline('/contacts/1')
    await userEvent.type(panel.getByLabelText('Description'), 'Left a voicemail')
    await userEvent.click(panel.getByRole('button', { name: 'Log activity' }))
    expect(await screen.findByText(NOT_SAVED)).toBeInTheDocument()
    expect(panel.getByLabelText('Description')).toHaveValue('Left a voicemail')
  })
})

describe('editing an activity', () => {
  it('opens on the type it already has, so a stray Space changes nothing', async () => {
    openApp('/contacts/1')
    const dialog = await openDialog('Edit activity', 'dialog')
    expect(dialog.getByRole('radio', { name: 'Call' })).toHaveFocus()
    await userEvent.keyboard(' ')
    expect(dialog.getByRole('radio', { name: 'Call' })).toBeChecked()
  })

  it('starts from what is saved, and saves the change', async () => {
    await openTimeline('/contacts/1')
    const dialog = await openDialog('Edit activity', 'dialog')
    expect(dialog.getByRole('radio', { name: 'Call' })).toBeChecked()
    expect(dialog.getByLabelText('Description')).toHaveValue(call.description)
    expect(dialog.getByLabelText('When')).toHaveValue('2026-11-22T09:00')
    expect(dialog.getByLabelText('Follow-up date')).toHaveValue('2026-11-25')

    replyWith('get', '/contacts/1/timeline', [{ ...call, description: 'Agreed the price' }, stageEntry, note])
    await userEvent.clear(dialog.getByLabelText('Description'))
    await userEvent.type(dialog.getByLabelText('Description'), 'Agreed the price')
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }))

    await dialogCloses('dialog')
    expect(screen.getByText('Agreed the price')).toBeInTheDocument()
    expect(screen.queryByText(call.description)).not.toBeInTheDocument()
    expect(saves).toEqual([
      {
        method: 'PATCH',
        path: '/activities/3',
        body: {
          type: 'call',
          description: 'Agreed the price',
          occurred_at: call.occurred_at,
          follow_up_date: '2026-11-25',
        },
      },
    ])
  })

  it.each(['Cancel', 'Close'])('saves nothing after %s', async (button) => {
    await openTimeline('/contacts/1')
    const dialog = await openDialog('Edit activity', 'dialog')
    await userEvent.type(dialog.getByLabelText('Description'), ' twice')
    await userEvent.click(dialog.getByRole('button', { name: button }))
    await dialogCloses('dialog')
    expect(screen.getByText(call.description)).toBeInTheDocument()
    expect(saves).toEqual([])
  })

  it('stays open with what was typed when the save fails', async () => {
    failWith('patch', '/activities/3')
    await openTimeline('/contacts/1')
    const dialog = await openDialog('Edit activity', 'dialog')
    await userEvent.type(dialog.getByLabelText('Description'), ' twice')
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText(NOT_SAVED)).toBeInTheDocument()
    expect(dialog.getByLabelText('Description')).toHaveValue('Talked through pricing twice')
  })
})

describe('deleting an activity', () => {
  it('asks first, then deletes it', async () => {
    await openTimeline('/contacts/1')
    const dialog = await openDialog('Delete activity', 'alertdialog')
    expect(dialog.getByText('Delete this activity?')).toBeInTheDocument()
    expect(saves).toEqual([])

    replyWith('get', '/contacts/1/timeline', [stageEntry, note])
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
    await dialogCloses('alertdialog')
    expect(screen.queryByText(call.description)).not.toBeInTheDocument()
    expect(saves).toEqual([{ method: 'DELETE', path: '/activities/3' }])
  })

  it('deletes nothing when canceled', async () => {
    await openTimeline('/contacts/1')
    const dialog = await openDialog('Delete activity', 'alertdialog')
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    await dialogCloses('alertdialog')
    expect(screen.getByText(call.description)).toBeInTheDocument()
    expect(saves).toEqual([])
  })

  it('says so when it fails', async () => {
    failWith('delete', '/activities/3')
    await openTimeline('/contacts/1')
    const dialog = await openDialog('Delete activity', 'alertdialog')
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText("Couldn't delete the activity. Try again.")).toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText(call.description)).toBeInTheDocument()
  })
})

describe('ticking a follow-up', () => {
  it('marks it done, and unticking marks it not done', async () => {
    await openTimeline('/contacts/1')
    const tick = (await entry(call.description)).getByRole('checkbox', { name: 'Mark done' })
    expect(tick).not.toBeChecked()

    replyWith('get', '/contacts/1/timeline', [{ ...call, done: true }, stageEntry, note])
    await userEvent.click(tick)
    await waitFor(() => expect(tick).toBeChecked())

    replyWith('get', '/contacts/1/timeline', timeline)
    await userEvent.click(tick)
    await waitFor(() => expect(tick).not.toBeChecked())

    expect(saves).toEqual([
      { method: 'PATCH', path: '/activities/3', body: { done: true } },
      { method: 'PATCH', path: '/activities/3', body: { done: false } },
    ])
  })

  it('stays unticked and says so when the save fails', async () => {
    failWith('patch', '/activities/3')
    await openTimeline('/contacts/1')
    const tick = (await entry(call.description)).getByRole('checkbox', { name: 'Mark done' })
    await userEvent.click(tick)
    expect(await screen.findByText(NOT_SAVED)).toBeInTheDocument()
    expect(tick).not.toBeChecked()
  })
})

describe('what a timeline shows', () => {
  it('says when each follow-up is due', async () => {
    replyWith('get', '/contacts/1/timeline', [
      call,
      { ...note, id: 5, description: 'Send the contract', follow_up_date: '2026-11-20' },
      { ...note, id: 6, description: 'Confirm the date', follow_up_date: '2026-11-23' },
      { ...note, id: 7, description: 'Share the notes', follow_up_date: '2026-11-19', done: true },
    ])
    await openTimeline('/contacts/1')
    expect((await entry(call.description)).getByText('Follow up Nov 25, 2026')).toBeInTheDocument()
    expect((await entry('Send the contract')).getByText('Follow up Nov 20, 2026')).toBeInTheDocument()
    expect((await entry('Confirm the date')).getByText('Due today')).toBeInTheDocument()
    const done = await entry('Share the notes')
    expect(done.getByText('Follow up Nov 19, 2026')).toBeInTheDocument()
    expect(done.getByRole('checkbox', { name: 'Mark done' })).toBeChecked()
  })

  it('links each organization entry to its contact or deal, with no form to log one', async () => {
    const panel = await openTimeline('/organizations/1')
    expect((await entry(call.description)).getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute(
      'href',
      '/contacts/1',
    )
    expect((await entry(stageEntry.description)).getByRole('link', { name: 'Inventory sync' })).toHaveAttribute(
      'href',
      '/deals/2',
    )
    expect(panel.queryByRole('button', { name: 'Log activity' })).not.toBeInTheDocument()
  })

  it('says when nothing is logged yet', async () => {
    replyWith('get', '/deals/2/timeline', [])
    openApp('/deals/2')
    expect(await screen.findByText('Nothing logged yet.')).toBeInTheDocument()
  })
})
