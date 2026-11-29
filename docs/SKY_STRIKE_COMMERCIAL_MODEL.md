# Sky Strike: commercial model (consumer game)

All revenue figures are hypotheses until beta data exists.

| Channel | Model | Player experience | Complexity | Restrictions | What validates it |
| --- | --- | --- | --- | --- | --- |
| Official website | Free; optional cosmetics, campaign expansion, supporter edition (Razorpay, server-verified; code done, not deployed) | No ads, best experience | Medium (backend) | Indian payment and GST compliance | Conversion of more than 1% of D7-retained players |
| CrazyGames / Poki | Free with the portal's own ad SDK: an interstitial only between missions or after a run, rewarded ads optional (for example, double coins) | Ads never during combat | Low to medium (SDK adapter) | Portal rules; external checkout usually prohibited | Portal acceptance, plus revenue per play |
| Android (Play) | Free plus Play Billing cosmetics and expansion; optional rewarded ads | Touch, offline | Medium (Capacitor plus a billing plugin) | Play Billing is required for digital goods | Installs, D1/D7 retention, conversion |
| Steam | Premium one-time price (suggested ₹199–₹349, US$4.99); later a DLC campaign and soundtrack | Controller, no ads | Medium (Electron plus Steamworks) | Steam commerce only; no browser ads | Wishlists before launch (aim for 2,000+) |

## Platform separation (status)

`Backend.platform` detects web, android and steam. Razorpay is enabled only on web with keys configured.

**Still to build:** a `portal` flag, set through a build-time `SKY_PLATFORM=crazygames`, that disables Razorpay and turns on the portal SDK adapter.

## Products defined

`src/data/catalog.js` (cosmetic trails) and `product_catalog` in the Supabase migration:

| SKU | Product |
| --- | --- |
| `phoenix_elite_skin` | Phoenix Elite trail |
| `afterburner_collection` | Afterburner trail |
| `ace_supporter_pack` | Supporter pack |

Ownership is server-only (tests V1/V1b).

**Removed:** the college/campus tournament packages and sponsor event links.
