# Sky Strike 2.0: risk register

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Save editing grants paid items | High (trivial) | High | Premium ownership is server-only (`Inventory`, `entitlements` + RLS); tested in V1 |
| Fake payment callbacks | Medium | High | Server price, HMAC signature check, Razorpay "captured" lookup, idempotent `transactions` |
| Duplicate or out-of-order webhooks | Medium | Medium | Unique `provider_event_id`; entitlement upsert |
| Refunds and chargebacks | Low | Medium | `refund.processed` / `payment.dispute.lost` revoke the entitlement |
| Tournament cheating | Medium | High for prize events | Plausibility checks flag entries; no cash prizes without a legal review; host-authoritative online matches |
| Play / Steam policy violations | Medium | High | Platform-specific stores only; Razorpay is hidden off-web |
| Strict networks block P2P | Medium | Medium | Add a TURN server (Metered free tier or Cloudflare) |
| Low-end phone performance | Medium | Medium | Auto quality, perf guard, ULTRA only on strong desktops |
| Backend cost overrun | Low | Low | Supabase free tier, PostHog free tier, Vercel hobby: about ₹0/month at beta scale |
| Scope creep / breaking existing modes | Medium | High | Feature flags (backend, analytics off by default), 4 regression suites run every phase |
