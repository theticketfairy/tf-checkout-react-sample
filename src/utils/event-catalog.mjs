// Project only public ticket names and sale flags. Empty names are omitted:
// older catalog responses can include non-display rows with no public name.
// React renders the decoded values as text, never as HTML.
export function projectCatalog(tickets, decode) {
  if (!Array.isArray(tickets) || typeof decode !== 'function') {
    throw new Error('Invalid ticket catalog')
  }
  const text = (value) => {
    if (typeof value !== 'string') return ''
    // Some imported content is encoded twice. Bound decoding to two passes.
    return decode(decode(value)).trim()
  }
  return tickets.flatMap((ticket, index) => {
    if (!ticket || typeof ticket !== 'object') return []
    const name = text(ticket.name)
    if (!name) return []
    // A sales window being open does not establish available inventory:
    // holds and other limits can leave maxQuantity at zero.
    let status = 'Sales period open; check availability'
    if (ticket.soldOut) status = 'Sold out'
    else if (ticket.salesEnded) status = 'Sales ended'
    else if (!ticket.salesStarted) status = 'Sales have not started'
    return [{ key: index, name, group: text(ticket.groupName), status }]
  })
}
