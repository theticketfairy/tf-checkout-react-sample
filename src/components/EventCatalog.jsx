import React, { useEffect, useRef, useState } from 'react'
import { projectCatalog } from '../utils/event-catalog.mjs'

/** Read the event's current public catalog without selecting or reserving tickets. */
export default function EventCatalog({ eventId, sdk, isTimeSlotEvent = false }) {
  const [state, setState] = useState({ kind: 'idle' })
  const generation = useRef(0)
  const reading = useRef(false)

  useEffect(() => {
    generation.current += 1
    reading.current = false
    setState({ kind: 'idle' })
    return () => { generation.current += 1 }
  }, [eventId, sdk])

  const load = async () => {
    if (reading.current) return
    reading.current = true
    const current = ++generation.current
    setState({ kind: 'loading' })
    try {
      const result = await sdk.ttf.events.ticketsWithMeta(eventId)
      const rows = projectCatalog(result?.tickets, sdk.decodeHtmlEntities)
      if (generation.current === current) setState({ kind: 'ready', rows })
    } catch {
      if (generation.current === current) setState({ kind: 'error' })
    } finally {
      if (generation.current === current) reading.current = false
    }
  }

  return <section aria-labelledby="catalog-heading" style={{ margin: '2rem 0' }}>
    <h2 id="catalog-heading">Ticket types</h2>
    <p>This is a read-only snapshot. Check the event listing for prices and current availability.</p>
    {isTimeSlotEvent && <p>This event uses sessions. Availability depends on the date and time selected.</p>}
    {state.kind === 'idle' && <button type="button" onClick={load}>View ticket types</button>}
    {state.kind === 'loading' && <p role="status">Loading ticket types...</p>}
    {state.kind === 'error' && <div role="alert">
      <p>The ticket types could not be loaded.</p>
      <button type="button" onClick={load}>Try again</button>
    </div>}
    {state.kind === 'ready' && (state.rows.length ? <ul>
      {state.rows.map((row) => <li key={row.key}>
        {row.group && <span>{row.group}: </span>}<strong>{row.name}</strong>
        {!isTimeSlotEvent && <span> — {row.status}</span>}
      </li>)}
    </ul> : <p>No ticket types were returned for this event.</p>)}
    {state.kind === 'ready' && <button type="button" onClick={load}>Refresh ticket types</button>}
  </section>
}
