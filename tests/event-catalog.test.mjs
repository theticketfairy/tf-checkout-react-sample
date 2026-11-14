import test from 'node:test'
import assert from 'node:assert/strict'
import { projectCatalog } from '../src/utils/event-catalog.mjs'

const decode = (value) => value.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>')

test('projects ticket names and sale states without interpreting text as markup', () => {
  const rows = projectCatalog([
    { name: 'Front &amp;amp; Friends', groupName: 'Tickets', salesStarted: true, maxQuantity: 4 },
    { name: 'Temporarily held', salesStarted: true, soldOut: false, maxQuantity: 0 },
    { name: 'Balcony', soldOut: true, salesStarted: true },
    { name: 'Early', salesStarted: false, salesEnded: false },
    { name: 'Past', salesStarted: true, salesEnded: true },
    { name: '&lt;script&gt;alert(1)&lt;/script&gt;', salesStarted: true },
    { name: '', id: '0' },
  ], decode)
  assert.deepEqual(rows.map(({ name, group, status }) => ({ name, group, status })), [
    { name: 'Front & Friends', group: 'Tickets', status: 'Sales period open; check availability' },
    { name: 'Temporarily held', group: '', status: 'Sales period open; check availability' },
    { name: 'Balcony', group: '', status: 'Sold out' },
    { name: 'Early', group: '', status: 'Sales have not started' },
    { name: 'Past', group: '', status: 'Sales ended' },
    { name: '<script>alert(1)</script>', group: '', status: 'Sales period open; check availability' },
  ])
})

test('fails closed for malformed catalog envelopes and skips unnamed rows', () => {
  assert.throws(() => projectCatalog(null, decode))
  assert.throws(() => projectCatalog([], null))
  assert.deepEqual(projectCatalog([null, {}, { name: '  ' }], decode), [])
})
