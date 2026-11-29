# Sky Strike 2.0: monetisation spec

Principles: cosmetics only, no pay-to-win, no paid loot boxes, prices server-side.

## Currencies

- **Credits (coins):** earned from missions, battles, objectives and achievements. Stored in the local save.
- **Event medals:** earned in tournament events (3 for a win, 1 for taking part). Used for event cosmetics.
- **Premium entitlements:** verified purchases. They're never a client-side balance.

## Initial catalogue (test prices)

| SKU | Item | Price |
| --- | --- | --- |
| `phoenix_elite_skin` | Phoenix Elite flame trail | ₹99 |
| `afterburner_collection` | Afterburner blue plasma trail | ₹49 |
| `ace_supporter_pack` | Supporter pack (catalogue row; content to be defined) | ₹199 |

## Purchase flow (web)

1. Client calls `create-order`; the server reads the price from `product_catalog`.
2. Razorpay Checkout opens.
3. Client calls `verify-payment` (signature plus captured check), and the entitlement is granted.
4. The `razorpay-webhook` confirms or revokes the entitlement.

## Sponsored editions and tournaments (early revenue)

| Package | Includes | Suggested price |
| --- | --- | --- |
| Campus Starter | Branded event link (name, logo, colour, rules, end date), result-screen check-in at the desk | ₹2,000 to ₹5,000 per event |
| Campus Pro | Plus a hosted leaderboard, score validation and medals | ₹5,000 to ₹15,000 |
| Championship | Plus brackets, certificates and sponsor placements | Quoted per event |

Cash prizes and entry fees are out of scope until a legal and payment compliance review.

## Running costs

At beta scale, Supabase free tier, PostHog free tier and Vercel Hobby cost about ₹0 a month. Razorpay charges about 2% per transaction.

Fixed costs before a store launch:

| Item | Cost |
| --- | --- |
| Google Play developer account | US$25 one-time (about ₹2,100) |
| Steam Direct fee | US$100 per app (about ₹8,400) |

That fits inside the ₹5,000 to ₹15,000 budget.
