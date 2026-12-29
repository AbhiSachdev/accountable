import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderInApp } from '../../test/render'
import { dashboard } from '../../test/samples'
import MoneyPanels from './MoneyPanels'

const tile = (title: string) => screen.getByRole('link', { name: new RegExp(`^${title}`) })

it('shows expected revenue over the open pipeline and its stages, and opens the pipeline', () => {
  renderInApp(<MoneyPanels {...dashboard} />)
  expect(tile('Expected revenue')).toHaveAttribute('href', '/pipeline')
  expect(tile('Expected revenue')).toHaveTextContent('$27,300')
  expect(tile('Expected revenue')).toHaveTextContent('From $124,500 in 3 open deals')
  const stages = within(tile('Expected revenue')).getAllByRole('listitem')
  expect(stages.map((stage) => stage.textContent)).toEqual([
    'New$64K',
    'Qualified$60.5K',
    'Proposal$0',
    'Negotiation$0',
  ])
})

it('shows revenue won and the win rate, and both open the deals', () => {
  renderInApp(<MoneyPanels {...dashboard} />)
  expect(tile('Revenue won')).toHaveAttribute('href', '/deals')
  expect(tile('Revenue won')).toHaveTextContent('$50K')
  expect(tile('Revenue won')).toHaveTextContent('1 deal, last 12 months')
  expect(tile('Win rate')).toHaveAttribute('href', '/deals')
  expect(tile('Win rate')).toHaveTextContent('50%')
  expect(tile('Win rate')).toHaveTextContent('1 won, 1 lost')
})

it('says "No deals closed yet" in place of a win rate', () => {
  renderInApp(<MoneyPanels {...dashboard} win_rate={{ won: 0, lost: 0, rate: null }} />)
  expect(tile('Win rate')).toHaveTextContent('No deals closed yet')
  expect(tile('Win rate')).not.toHaveTextContent('%')
})
