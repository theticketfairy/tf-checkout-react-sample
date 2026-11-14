// This simulator must not become another way to start the held real checkout.
export function isRoutedFixtureLocation(location) {
  return location?.origin === 'http://127.0.0.1:4102' &&
    location.pathname?.replace(/\/+$/, '') === '/fixture/routed'
}

export function isFreshRoutedFixture(state) {
  return !!state && Object.keys(state).length === 5 && state.quantity === 0 &&
    state.orderCreated === false && state.completed === false &&
    state.orderAttempts === 0 && state.completions === 0
}
