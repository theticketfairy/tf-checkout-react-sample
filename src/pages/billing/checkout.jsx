import React from 'react'
import LegacyRouteNotice from '../../components/LegacyRouteNotice'

export default function Checkout() {
  return <LegacyRouteNotice title="Checkout page moved">
    <p>Payment will be available in the embedded checkout once the new flow is ready. This sample cannot yet resume a cart created by the old 1.x page.</p>
  </LegacyRouteNotice>
}
