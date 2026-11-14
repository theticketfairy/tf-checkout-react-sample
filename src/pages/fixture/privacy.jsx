import React from 'react'

export default function FixturePrivacy() {
  return <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 720, margin: '2rem auto', padding: '0 1rem' }}>
    <h1>Fictional privacy notice</h1>
    <p>This local checkout is a simulation. Use only the fictional buyer shown in the sample.</p>
    <p>The fixture keeps its synthetic counters in memory and does not create a real order or a durable privacy record.</p>
    <p>Close this tab to return to the checkout.</p>
  </main>
}

export const Head = () => <title>Fictional privacy notice</title>
