import React from 'react'
import LegacyRouteNotice from '../../components/LegacyRouteNotice'

export default function BillingInfo() {
  return <LegacyRouteNotice title="Billing page moved">
    <p>Billing will be available in the embedded checkout once the new flow is ready. This sample cannot yet resume a cart created by the old 1.x page.</p>
  </LegacyRouteNotice>
}
