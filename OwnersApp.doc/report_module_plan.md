# Report Module — Implementation Plan

**API doc:** `OwnersApp.doc/report_module.md`
**Status:** **implemented** (2026-08-07). Lint and build clean; all seven tabs driven in a browser
against the API doc's exact payloads. Open questions Q59–Q66 are logged in
`backend_open_questions.md` §D2 and every workaround is commented at its point of use.
Deviations from this plan as written are recorded in §11.
**Depends on:** Finance (`src/app/finance`), Ledger & Snapshots (`src/app/ledger`), Payouts
(`src/app/payouts`), Bookings, Owners. This module *reads* what those modules write; it has **no
write endpoints at all**.

---

## 1. Scope

Seven read-only endpoints under `/admin/reports/`. Together they answer the questions the owner-facing
app will ask, from the admin side:

| # | Endpoint | One row is… | Answers |
|---|---|---|---|
| 1 | `GET /admin/reports/owner-earnings` | a booking | "What did this owner earn between two dates?" |
| 2 | `GET /admin/reports/yacht-performance` | a yacht | "Which of their yachts is carrying the business?" |
| 3 | `GET /admin/reports/booking-revenue` | a booking | "Break down the money on each booking." |
| 4 | `GET /admin/reports/fuel-cost` | a booking | "Fuel gallons and cost per booking." |
| 5 | `GET /admin/reports/monthly-summary` | a month | "One combined finance line per month." |
| 6 | `GET /admin/reports/kc-vs-kyc` | a booking source | "Charter vs membership — how does each perform?" |
| 7 | `GET /admin/reports/ledger` | a ledger entry | "Every adjustment, credit, debit and audit delta." |

Every one shares the same envelope:

```jsonc
{ "total": 2, "limit": 100, "offset": 0, "filters": { … }, "summary": { … }, "rows": [ … ] }
```

`total` counts rows **at that report's own grain** — bookings for 1/3/4, yachts for 2, months for 5,
sources for 6, entries for 7. Pagination copy must say "yachts" / "months" / "entries", never a
generic "records".

### Filter matrix (from each response's own `filters` echo)

| Report | owner_id | yacht_id | booking_source | booking_status | category | entry_type | status | dates |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| owner-earnings | ✅ | ✅ | ✅ | ✅ | — | — | — | ✅ |
| yacht-performance | ✅ | ✅ | ✅ | ✅ | — | — | — | ✅ |
| booking-revenue | ✅ | ✅ | ✅ | ✅ | — | — | — | ✅ |
| fuel-cost | ✅ | ✅ | ✅ | ❌ | — | — | — | ✅ |
| monthly-summary | ✅ | ✅ | ✅ | ❌ | — | — | — | ✅ |
| kc-vs-kyc | ✅ | ✅ | ❌ *(it is the grouping key)* | ✅ | — | — | — | ✅ |
| ledger | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |

Plus `limit`, `offset` and `format` on all seven.

---

## 2. What the sample payloads actually say

This section is the reason the plan is shaped the way it is. Every claim below was checked against the
numbers in `report_module.md`.

### 2.1 ✅ The confirmed payout identity reproduces `owner_net` exactly, from the row's own fields

For `TEST-RALLY-001`:

```
net_revenue = base_rate − discount_amount            2140.00 − 321.00            = 1819.00  ✅
owner_gross = net_revenue − processing_fee − staff_cost − incidentals
              1819.00 − 181.90 − 500 − 20.00                                     = 1117.10  ✅
owner_net   = owner_gross − kokomo_share + marina_commons_charge + fuel_cost
              1117.10 − 363.80 + 100 + 400                                       = 1253.30  ✅
```

This matches the identity confirmed by the backend on 2026-07-27 (marina and fuel are **reimbursements,
`+`**). It means a per-booking waterfall can be rendered with confidence — **and, more importantly, a
mismatch between the identity and the server's `owner_net` is a real signal worth surfacing rather than
hiding.** The rule from the Finance module still holds: *display the server's figures; never substitute
client arithmetic as truth.* The waterfall shows the server's line items and flags disagreement.

### 2.2 ⚠️ Reports 1 and 3 return byte-identical payloads

`owner-earnings` and `booking-revenue` have the **same 11 summary keys, the same 26 row keys, the same
filter set, and identical values** in the doc's own samples. They are one dataset with two names.

→ **One mapper, one table component, two tabs with different column emphasis and framing.** Not two
screens built twice. Raised as Q59.

### 2.3 ⚠️ Four of the seven reports return **no money totals in `summary`**

| Report | `summary` contains |
|---|---|
| owner-earnings / booking-revenue | 10 money totals + `total_bookings` |
| fuel-cost | `total_bookings`, `bookings_with_fuel_usage`, `total_gallons`, `total_fuel_cost` |
| **yacht-performance** | **only** `total_yachts`, `total_bookings` |
| **monthly-summary** | **only** `total_months`, `total_bookings` |
| **kc-vs-kyc** | **only** `total_bookings`, `sources_compared` |
| ledger | `total_entries`, `total_debit`, `total_credit`, `net` |

Those three tabs must either (a) sum their money client-side from the loaded rows and **label the tiles
"summed from the N rows on this page"**, or (b) borrow the owner-earnings summary for the same filter
set. The plan does (a) — honest and self-contained — and never prints an unlabelled total the server
didn't send.

### 2.4 ⚠️ The ledger report's `net` mixes real money with audit rows

Server summary: `total_debit 100.00`, `total_credit 40.00`, `net 60.00`. That arithmetic is correct
(`net = debit − credit`), but of the 7 rows **6 are `source: "system"` audit deltas** — the same £20
incidental recorded and re-recorded as the recompute engine moved it. Only **one** row is
`source: "admin"` real money: the `20.00` "Water incidentals" debit — which is already inside the
booking's `incidentals: "20.00"`.

So `net: 60.00` is not sixty dollars of anything. It is audit noise summed as if it were cash.

→ The ledger tab **splits the summary into two groups**: *Admin entries (money)* and *System audit
trail (provenance)*, and prints the server's `net` in a third, explicitly labelled tile
("server total across all rows, audit rows included"). The `source` distinction already exists in
`mapLedgerEntry`. Raised as Q63.

Note also: `total_ledger_total` is `"0"` on the earnings summary for the very same owner. Consistent
with the above — but it means `ledger_total` on a booking row is **not** the ledger report's `net`, and
the two must never be presented as the same number.

### 2.5 ⚠️ Corrupt source data is visible in the samples and will reach the screen

Booking `87999209161342307` has `start_at: 2027-08-29`, `end_at: 2026-08-31` — the start is **363 days
after** the end — producing `hours: "-8726.00"`.

Consequences the UI must handle rather than print:
- A negative duration renders as a **"Check dates" warning chip**, not "−8726.00 hrs".
- `monthly-summary` buckets by `start_at`, so this booking creates a **`2027-08` row** — a month two
  years out, sitting above the real data. The trend visual must not be scaled by it silently.
- `booking_status: "completed"` with every money field `"0"` is itself worth a chip ("completed, no
  finance recorded") — the API doc calls this out in its own prose for report 3.

### 2.6 ⚠️ `yacht-performance.total_expenses` is `"0"` for a yacht with $1,101.90 of costs

Rally Point's booking carries `processing_fee 181.90 + staff_cost 500 + incidentals 20 + fuel 400`, yet
the yacht row says `total_expenses: "0"`. Whatever that field aggregates, it is **not** the direct
costs on the booking.

→ It is rendered under its raw name with an explanatory tooltip and **never** as a column headed
"Expenses" next to Revenue, which would read as "this yacht cost nothing to run." Raised as Q61.

### 2.7 Money arrives at four different precisions in one payload

`"1253.3000"` (4dp), `"363.80"` (2dp), `"100"` (int), `"1819.00"`, and `0` as a bare number. Nothing
new — `toNumber()` + `formatMoney()` from `src/lib/money.js` already handle this, and every numeric
read goes through them. No inline `Number()` anywhere in this module.

### 2.8 `format=json` implies a server-side export exists

Every curl passes `format=json`. The parameter is pointless unless another value works. `csv` is the
obvious candidate but is undocumented (Q64). The plan ships **client-side CSV that always works**, and
promotes to the server's exporter behind a single flag once confirmed.

---

## 3. Information architecture

The user flow requested — *list the owners first, then dive in* — becomes the route shape:

```
/reports                              Owner picker  (GET /admin/owners/)
/reports/:ownerId                     → redirect to …/earnings
/reports/:ownerId/earnings            Report 1  — Owner Earnings
/reports/:ownerId/bookings            Report 3  — Booking Revenue
/reports/:ownerId/yachts              Report 2  — Yacht Performance
/reports/:ownerId/fuel                Report 4  — Fuel & Usage
/reports/:ownerId/monthly             Report 5  — Monthly Summary
/reports/:ownerId/sources             Report 6  — KC vs KYC
/reports/:ownerId/ledger              Report 7  — Ledger
```

Routed tabs, not local state — same reasoning as Finance and Ledger: deep-linkable, refresh-safe,
correct under the back button. `/reports` already exists in `src/lib/nav.js` pointing at
`ComingSoonPage`; this replaces it.

### The shared filter bar is the core UX idea

The seven reports take almost the same filters. Making the admin re-enter "July 1 → August 1, Rally
Point, KYC" on every tab would be the single worst thing this module could do.

So **filters live in the URL query string, are owned by the layout, and persist across every tab
switch.** Set the date range once on Earnings, click through to Fuel, KC-vs-KYC and Ledger — the window
follows.

```
/reports/9391085e…/monthly?start=2026-07-01&end=2026-08-01&yacht=2e41d18a…&source=KYC
```

A filter a given report does not accept is **rendered disabled with the reason visible**
("Fuel cost doesn't filter by booking status"), rather than silently dropped — the alternative is an
admin believing a filter applied when it didn't. The `filters` block echoed by every response is used
to **verify** this: if we sent `booking_source=KYC` and the echo says `null`, the tab shows the same
"applied to the loaded page only" notice the Payouts list already uses.

Date presets: This month · Last month · Last 90 days · YTD · Custom.

---

## 4. Screen by screen

### 4.1 `/reports` — Owner picker

Straight reuse of `listOwners()` (search + `page`/`limit`, already built). Card grid or table with
avatar, name, company, yacht count, **Earnings YTD**, payout pending, status → row click enters that
owner's reports. Recent owners kept in `localStorage`, mirroring `SnapshotSearchTab`'s recent-lookups
pattern.

Why a picker and not an org-wide dashboard: every documented curl scopes by `owner_id`, and the
requested flow is owner-first. The API layer still accepts `ownerId: undefined` from day one, so if
Q60 confirms it is optional, an "All owners" mode is a route addition, not a rewrite.

### 4.2 `ReportsOwnerLayout` — the shell

- Breadcrumb `Reports › {owner name}`, avatar, company, status badge.
- Header actions: **Open owner profile** · **Payouts** · **Recompute finance** (reuses
  `RecomputeDialog scope="owner"`) · **Export CSV**.
- The shared `ReportFilterBar`.
- `TabNav` with the seven tabs.
- `<Outlet/>`.

Owner identity comes from `getOwner(ownerId)` so the header is correct even when a report returns zero
rows (and the reports' own `owner_name` is therefore unavailable).

### 4.3 Earnings (1) & Booking Revenue (3) — one component, two framings

**Shared:** `BookingRowsTable` + `mapBookingReportRow`.

- **Earnings** leads with the *outcome*: 5 hero tiles — Owner net, Net revenue, Kokomo share, Fuel
  reimbursed, Bookings — then the table with money columns collapsed to `Net revenue → Owner net`.
- **Booking Revenue** leads with the *breakdown*: all 10 summary tiles, and the table exposes the full
  cost columns (base, discount, processing, staff, incidentals, marina, fuel, kokomo, ledger).

Row-level affordances (this is the "branch out from inside the details" requirement):

| Affordance | Goes to |
|---|---|
| **Breakdown** (primary) | opens `BookingBreakdownDrawer` — see below |
| Booking # | `/bookings/{source}/{booking_id}` |
| Yacht name | `/yachts/{yacht_id}` |
| Snapshot | `/ledger/snapshots/{booking_id}` |
| Ledger | `/ledger/entries?booking_id={id}` |
| ⚑ flag chip (when `requires_admin_flag`) | `/flags`, with `admin_message` in the chip's tooltip |

### 4.4 `BookingBreakdownDrawer` — the per-booking financial review

Reuses `Drawer.jsx`. A signed waterfall built **only from the fields the row already carries**:

```
  Base rate                                     $2,140.00
− Discount                                       −$321.00
  ────────────────────────────────────────────────────────
  Net revenue                                   $1,819.00   ← server
− Processing fee                                 −$181.90
− Staff cost                                     −$500.00
− Incidentals                                     −$20.00
  ────────────────────────────────────────────────────────
  Owner gross                                   $1,117.10   ← server
− Kokomo share (KYC)                             −$363.80
+ Marina commons        reimbursement            +$100.00
+ Fuel  (20.00 gal)     reimbursement            +$400.00
± Ledger total                                      $0.00
  ────────────────────────────────────────────────────────
  Owner net                                     $1,253.30   ← server
```

Three rules, inherited from the Finance module:
1. The three ruled subtotals are **the server's** `net_revenue` / `owner_gross` / `owner_net`.
2. The running sum is computed alongside, and **only surfaces when it disagrees** — as a warning band
   naming the gap. That is how a bad `ledger_total` or a stale snapshot gets caught.
3. Marina and fuel render with a leading `+` and the word *reimbursement*. Showing them as deductions
   misstates the payout.

Below the waterfall, a **"Ledger for this booking"** section fetched with
`listLedgerEntries({ bookingId })` — the *existing* endpoint, which the backend confirmed filters by
`booking_id` server-side (Q22). The reports/ledger endpoint has no `booking_id` filter, so this is the
only way to answer "the complete ledger for an individual booking" exactly rather than approximately.
Renders through the existing `LedgerEntryTable`, admin rows separated from system rows.

### 4.5 Yacht Performance (2)

Ranked `BarList` — one row per yacht, a CSS-width bar for the selected metric (Owner earnings ▾ / Net
revenue / Bookings / Fuel), value on the right, share-of-total underneath. Then the full table.

- Money tiles are summed from the rows and **labelled as such** (§2.3).
- `total_expenses` keeps its raw name + tooltip; never a bare "Expenses" column (§2.6).
- `average_net_revenue_per_booking` is passed through as sent, not recomputed.
- Yacht row → `/yachts/{id}`, plus **"Filter all reports to this yacht"** which writes `yacht` into the
  shared filter and keeps you on the tab.

### 4.6 Fuel & Usage (4)

The one report with an honest denominator built in: `bookings_with_fuel_usage` (1) vs `total_bookings`
(2). Tiles: Total gallons · Total fuel cost · Bookings with fuel *(1 of 2)* · Avg $/gallon **derived and
labelled derived**. Table: booking, source, yacht, start, status, gallons, cost. Zero-fuel rows are
dimmed, not hidden, with a "Hide zero-fuel bookings" toggle (client-side, no refetch — the ledger
module's voided-rows toggle pattern).

Cross-link: **Fuel pricing →** `/finance/fuel`, since $/gallon comes from there.

### 4.7 Monthly Summary (5)

`MonthlyTrend` — a hand-rolled inline-SVG column chart, five series switchable (net revenue, owner
earnings, kokomo share, fuel, bookings). Months sorted ascending for the chart regardless of API order
(the sample returns `2027-08` before `2026-08`). Out-of-range months (§2.5) are drawn in a muted
"suspect" style with a footnote rather than being allowed to set the y-axis alone.

Table below. **Clicking a month sets the shared date filter to that month and lands on Earnings** —
the drill-down from aggregate to bookings.

### 4.8 KC vs KYC (6)

Two comparison cards side by side (KC = charter, KYC = membership/points) plus a paired bar per metric,
and a delta column ("KYC is +$1,819.00 / +100% of net revenue"). Guarded for the case where a source
has zero bookings — division by zero is one line away here.

Clicking a source card sets `source` in the shared filter and lands on Earnings.

### 4.9 Ledger (7)

`mapLedgerEntry` and `LedgerEntryTable` are reused **verbatim** — the reports/ledger row shape is
field-for-field identical to `/admin/expense-ledger/entries`. No second mapper.

What's different here is the summary treatment (§2.4): three tile groups — *Admin entries*, *System
audit trail*, and the server's own `total_debit / total_credit / net` under an explicit label. Filters:
`category`, `entry_type`, `status` are real server filters on this endpoint (unlike the ledger module,
where `category` had to stay client-side); `booking_id` is **not**, so the booking narrowing is
client-side over the loaded page with a visible "Open in Ledger →" escape to
`/ledger/entries?booking_id=…` for the server-filtered view.

Rows carry `owner_id` but no `owner_name` → `useOwnerDirectory()`.

---

## 5. Files

**New — API & lib**

| File | Contents |
|---|---|
| `src/api/reports.js` | 7 fetchers, `mapReportEnvelope`, `mapBookingReportRow`, `mapYachtPerformanceRow`, `mapFuelRow`, `mapMonthRow`, `mapSourceRow`; ledger rows reuse `mapLedgerEntry` from `api/ledger.js` |
| `src/lib/csv.js` | `toCsv(rows, columns)`, `downloadFile(name, text, mime)` |
| `src/hooks/useReportFilters.js` | URL ⇄ filter object, `supports` map per report, `activeCount`, `clear()` |
| `src/hooks/useReportQuery.js` | thin `useAsync` wrapper adding `limit`/`offset` + the `filters`-echo verification |

**New — UI (`src/app/reports/`)**

```
ReportsOwnerPickerPage.jsx      ReportFilterBar.jsx        BookingBreakdownDrawer.jsx
ReportsOwnerLayout.jsx          ReportSummaryStrip.jsx     breakdown.js
ReportToolbar.jsx               ReportSection.jsx          BarList.jsx
MonthlyTrend.jsx                DataQualityChip.jsx        useReportExport.js
reportTabs.js                   dataQuality.js             months.js
recentOwners.js
tabs/BookingReportTab.jsx       tabs/BookingRowsTable.jsx
tabs/EarningsTab.jsx            tabs/BookingRevenueTab.jsx
tabs/YachtPerformanceTab.jsx    tabs/FuelCostTab.jsx       tabs/MonthlySummaryTab.jsx
tabs/SourceComparisonTab.jsx    tabs/ReportLedgerTab.jsx
```

`ReportPagination` ships as a named export of `ReportToolbar.jsx` rather than its own file — it is
the same concern at the other end of the same table. The four non-component modules
(`dataQuality.js`, `months.js`, `recentOwners.js`, `reportTabs.js`) exist because the repo enforces
`react-refresh/only-export-components`: a `.jsx` file may not export helpers alongside a component.

**Edited**

| File | Change |
|---|---|
| `src/api/endpoints.js` | new `reports: { … }` group, 7 paths |
| `src/App.jsx` | replace the `/reports` stub with the picker, layout + 7 child routes |
| `src/components/ui/Drawer.jsx` | `size` prop (`md` \| `lg`) — the waterfall needs more than 448px |
| `src/components/ui/Dropdown.jsx` | `describedBy` prop, so a disabled filter's reason is announced |
| `src/app/owners/OwnerDetailPage.jsx` | header action → **View reports** |
| `src/app/yachts/YachtDetailPage.jsx` | **Performance** → owner's yacht report, pre-filtered to this yacht |
| `src/app/payouts/PayoutDetailPage.jsx` | link → owner's Earnings for the batch's exact date range |
| `OwnersApp.doc/backend_open_questions.md` | new §D2 (Q59–Q66) + §G (the transposed-dates booking) |

No new npm dependency. Charts are hand-rolled CSS bars + inline SVG (~120 lines total) to match the
existing design language; a charting library would be ~10× the payload of the entire current
`dependencies` block for four small visuals.

---

## 6. Conventions this module inherits

- **snake_case in, camelCase out**; one mapper per response shape; money only through `lib/money.js`.
- **Never derive money as truth.** Client arithmetic appears only where it is labelled derived (avg
  $/gal, share-of-total, the waterfall's disagreement check).
- **Filters in the URL**, so a filtered report is a shareable link.
- **Verify the server honoured a filter** against the response's `filters` echo; say so when it didn't.
- **Pagination** via `limit`/`offset` (Payouts pattern, not the Owners `page` pattern), row-noun
  correct per report.
- **States**: skeleton tiles while loading, `EmptyState` with a filter-aware hint when empty, inline
  error band with retry. An owner with no bookings must read "No bookings in this window", never a
  blank card.
- **Responsive**: tiles `grid-cols-2 lg:grid-cols-4/5`; every table inside the existing
  `overflow-x-auto`; bar lists degrade to value-only rows under `sm`.
- **A11y**: `TabNav` is already `NavLink`-based; bars get `role="img"` + `aria-label` with the real
  figure; the SVG trend has a visually-hidden table twin; the drawer reuses `useDialog` focus trapping.

---

## 7. Build order

| Phase | Deliverable | Done when |
|---|---|---|
| **0** | `endpoints.js` group, `api/reports.js`, `lib/csv.js`, the two hooks | all 7 endpoints callable, mappers cover every documented key |
| **1** | Owner picker, layout shell, filter bar, routes, 7 stub tabs | you can pick an owner, set a date range, and click all seven tabs with filters persisting |
| **2** | Earnings + Booking Revenue + `BookingRowsTable` + breakdown drawer + booking ledger | the money core — the two highest-value screens |
| **3** | Yacht Performance + KC vs KYC + `BarList` | comparison story complete |
| **4** | Fuel + Monthly + `MonthlyTrend` | usage & trend complete |
| **5** | Ledger tab (reusing `LedgerEntryTable`) with the split summary | all 7 live |
| **6** | CSV export everywhere, cross-links, data-quality chips, empty/error/loading, a11y & responsive pass | ship quality |
| **7** | Append Q59–Q66 to `backend_open_questions.md`; matching `⛔`-tagged code comments | assumptions are tracked, not buried |

Phases 2–5 are independent of each other and could be parallelised; 0 and 1 are not.

---

## 8. Open questions for the backend (Q59–Q66)

Continuing the numbering in `backend_open_questions.md` (last used: Q58). `⛔` = the answer changes what
is built.

59. **Are `owner-earnings` and `booking-revenue` the same query?** Identical summary keys, row keys,
    filters and values in both samples. If they are intentionally identical, say so and we ship one
    dataset behind two framings. If they are meant to differ (e.g. earnings should exclude cancelled
    bookings, or restrict to `completed`), the samples don't show it.

60. **Is `owner_id` optional?** The `filters` echo types it as nullable, but every curl sends one. If
    omitting it returns org-wide data, an "All owners" mode is worth building; if it 422s, the
    owner-first flow is the only flow.

61. ⛔ **What does `yacht-performance.total_expenses` aggregate?** It is `"0"` for a yacht whose one
    booking carries `processing_fee 181.90 + staff_cost 500 + incidentals 20 + fuel_cost 400`. Placing a
    field named "expenses" next to "revenue" when it excludes every actual expense is actively
    misleading, so it currently ships under its raw name with a caveat.

62. ⛔ **Is `ledger_total` on a booking row added to, or subtracted from, `owner_net`?** It is `"0"` in
    every sample, so the sign cannot be inferred. The waterfall currently renders it as `±` with no
    committed direction. Related: it reads `0` for `TEST-RALLY-001` while the ledger report returns
    **7 entries** against that same booking — please confirm `ledger_total` deliberately excludes
    `source: "system"` audit rows (and that the one admin row is excluded because it is already inside
    `incidentals`).

63. **Is `ledger.summary.net` intended as a money figure?** As computed (`debit − credit` over all
    rows) it sums system audit deltas alongside real admin entries: 6 of 7 sample rows are recompute
    provenance, so `net: "60.00"` describes no actual sixty dollars. Would a `source`-split summary be
    possible, or should the client always split it?

64. **Does `format` accept anything besides `json`?** If `csv`/`xlsx` exist: what `Content-Type` and
    `Content-Disposition`, does the export respect `limit`/`offset` or always return the full filtered
    set, and is auth still bearer-header (i.e. can it be a plain `<a download>` or must it be fetched)?

65. **Date semantics.** Expected format for `start_date`/`end_date` (`YYYY-MM-DD`?), inclusive or
    exclusive at each end, and which field they filter on. `monthly-summary` clearly buckets by
    `start_at` — do the date filters use the same field? A booking spanning a month boundary lands
    where?

66. **`booking_status` and `booking_source` vocabularies.** Samples show `completed` / `scheduled` and
    `KC` / `KYC`. Is the status list the same as `/admin/bookings/`? Is matching case-sensitive? Does
    `kc-vs-kyc` return a fixed two rows, or can a source be absent from `rows` when it has no bookings
    (which changes the comparison layout from "two cards" to "N cards")?

**Still open and now also relevant here:** Q13 (timestamps carry no timezone) applies to every
`start_at` / `end_at` / `expense_date` rendered in this module.

---

## 9. Stated assumptions (what ships before the answers land)

| # | Assumption | Fallback if wrong |
|---|---|---|
| Q59 | The two booking reports are the same data | tabs are already one component — split the mapper only |
| Q60 | `owner_id` is required | API layer already accepts `undefined`; add an "All owners" route |
| Q61 | `total_expenses` means something we can't name | shown raw + tooltip; rename the column |
| Q62 | `ledger_total`'s sign is unknown | rendered `±`, excluded from the identity check; set the sign |
| Q64 | No server-side CSV | client-side CSV assembled by paging the JSON; swap in the server URL |
| Q65 | Dates are `YYYY-MM-DD`, inclusive | sent from a native date input, unreformatted (Ledger's Q19 lesson) |

Each gets a `⛔`-tagged comment at its point of use so the workaround is removed, not forgotten.

---

## 10. What was verified, and how

The backend was not reachable, so a throwaway mock served **the API doc's exact payloads** —
including their quirks (4dp money, `hours: "-8726.00"`, the `2027-08` month, the six system audit
rows). Verifying against invented round numbers would have proved nothing about the mappers.

All seven tabs were then driven in Chromium with **zero console or page errors**, confirming:

| Behaviour | Result |
|---|---|
| The confirmed identity reproduces the server's `owner_net` | `$1,253.30` on both sides |
| Mismatch detector on a *stale* snapshot (incidentals +45, `owner_net` not updated) | flagged at **Owner net**, Δ$45 — attributed to the right stage, not cascaded |
| Mismatch detector on 4dp float noise | correctly silent |
| Filters survive a tab switch | `?start=2026-07-01&end=2026-08-01` carried Earnings → Fuel |
| Disabled-filter reasons | *"The fuel report doesn't accept a booking status filter."* shown, control greyed |
| `filters`-echo verification | mock echoed `booking_source: null` → the "server did not apply" banner fired |
| Data-quality chips | **Check dates** + **No finance** on the transposed-dates booking |
| Ledger admin/system split | Admin −$20.00 (1 entry) vs 6 audit rows vs server net $60.00 |
| Monthly drill-down | column click → `/earnings?start=2026-08-01&end=2026-08-31` |
| Suspect-month flag | `2027-08` highlighted with its reason |
| CSV export | full filtered set, correct headers, `-8726` exported **as a number** |

**Known limitation, pre-existing and out of scope:** below roughly 600px the admin shell squeezes
`main` to ~150px, because `AdminLayout` hard-codes `marginLeft: 240` with no breakpoint. Every page
in the app overflows horizontally at 390px, including `/owners` and `/ledger/entries` — this module
is no worse. Its `lg:hidden` card layouts are correct and do render; they simply need a responsive
shell to have room. Fixing that is an app-wide change with its own design decisions (drawer sidebar,
hamburger) and was not made here.

---

## 11. Deviations from this plan

Three, each with a reason recorded in the file that made it:

1. **The monthly trend is CSS columns, not inline SVG.** A fixed `viewBox` inside a card that
   changes width at three breakpoints either distorts labels under
   `preserveAspectRatio="none"` or needs a resize observer. Percentage-height columns in a flex row
   are fluid for free. The accessible twin (visually-hidden table) survived the change.

2. **The drawer's booking ledger is a compact list, not `LedgerEntryTable`.** That table is ten
   columns wide and carries edit/void controls; reports are read-only, and forcing it into a drawer
   would mean horizontal scrolling inside a panel. The *semantics* are still reused verbatim —
   `mapLedgerEntry`, `LedgerChips`, `signedAmount`, `isSystemEntry`. The full-width ledger tab does
   use the shared chips throughout.

3. **`ReportPagination` lives in `ReportToolbar.jsx`** rather than its own file (same concern, two
   ends of one table), and four helper modules were split out of `.jsx` files to satisfy
   `react-refresh/only-export-components`.

---

## 12. Non-goals

- **No writes.** No endpoint in this module mutates anything. Any action that changes money
  (recompute, ledger entry, payout) links out to the module that owns it.
- **No `/owner/*` endpoints.** Admin-side only — this module reads `/admin/reports/*` exclusively.
- **No cached/aggregated client store.** Each tab fetches its own report; the URL is the only shared
  state. Seven small independent fetches beat one fragile cache.
- **No charting dependency.**
