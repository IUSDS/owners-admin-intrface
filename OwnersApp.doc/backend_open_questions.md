# Open Questions for the Backend Team

**Status: awaiting answers.** This is the live, actionable list — everything here is still open.

- `questions.md` (repo root) is the **archive**: Q1–Q23 for the Finance and Ledger modules, with the
  answers received on 2026-07-28 recorded inline. Answered items are not repeated here.
- ⛔ marks a question whose answer **changes what is built**. The UI currently ships a stated
  assumption or a defensive fallback for each one; every ⛔ has a matching comment in the code so the
  workaround is removed, not forgotten, when the answer lands.

Modules covered: **Reports** (Q59–Q66, new), **Payouts** (Q24–Q58) plus the items still open from
earlier rounds (Q17, Q13).

---

## A. Payout money & correctness

These decide whether the app pays the right amount. Every one of them is currently handled by
rendering the server's figure and refusing to derive anything — which is safe, but leaves the admin
without an explanation when two server figures disagree.

24. ⛔ **What exactly is `owner_owed_amount` on an eligible booking?** The doc calls `owner_gross`
    *"the owner amount before the remaining payout-level calculations or ledger effect"*, but the two
    samples do not support a single rule:

    | Booking | `owner_gross` | `ledger_total` | `owner_owed_amount` | Gap |
    |---|---|---|---|---|
    | `TEST-KYC-NEW-OWNER-001` | 3290.50 | 0 | 2592.50 | **−698.00** |
    | `8799920916134239022` | 1530.25 | 0 | **1531.2500** | **+1.00** |

    With `ledger_total: 0`, neither gap is explained by the documented fields. A `net_base_rate` of
    3990.00 would make the first gap exactly `kokomo_share` (20%), which fits the confirmed Q14
    formula — but only if that booking had no discount, no incidentals and no fuel cost, none of
    which the response states. The second booking is owed **more** than its gross, which no reading of
    "before the remaining calculations" explains at all.

    **Please confirm `owner_owed_amount` is the snapshot's `total_owed_to_owner`**, and publish those
    two bookings' `kokomo_share`, `marina_commons_charge`, `fuel_cost`, `incidentals`,
    `discount_percentage` and `total_expenses` so the identity can actually be closed.

25. ⛔ **Is `ledger_total` already included inside `owner_owed_amount`, or applied on top of it by the
    payout engine?** It is `0` in every sample, so the doc cannot answer this. Getting it wrong
    double-counts every ledger entry in every payout.

26. ⛔ **`gross_revenue` is the sum of NET per-booking amounts** (2592.50 + 1531.25 = 4123.75), not the
    sum of `owner_gross` (which would be 4820.75). Please confirm — and consider **renaming it**
    (`bookings_total`?). As named it invites an admin to deduct Kokomo's share a second time via a
    debit adjustment.

27. ⛔ **What populates a batch's `total_expenses`?** It is `"0.00"` in all ten sample payloads and no
    documented endpoint writes it, yet it is subtracted in the net formula. If it aggregates snapshot
    `total_expenses` or item `ledger_total`, it **double-counts** — both are already inside
    `owner_owed_amount` under the confirmed Q14 formula.

28. ⛔ **Is `total_adjustments` a signed net (credits − debits) or an absolute sum?** Only a single
    credit is ever sampled. If it is absolute, then
    `net_payout ≠ gross_revenue − total_expenses + total_adjustments` and the batch summary cannot show
    that arithmetic. Also: may `amount` be negative, and is `reason` required?

29. ⛔ **Precision and money formats are inconsistent within one payload.** The same booking is
    `"1531.2500"` (4dp) in eligible-bookings and `"1531.25"` (2dp) as an item. `ledger_total` is `"0"`
    in one response and `"0.00"` in another; `amount` is sent as a number and returned as a string.
    **Which is authoritative, where does quantisation happen, and what rounding mode?** Can the 3rd/4th
    decimals ever be non-zero — i.e. can the preview an admin approves differ from what is committed?

30. ⛔ **The expense ledger has a live category called `"Payout"`.** If owner payments have
    historically been recorded as ledger debits *and* this module now pays them, that is a **double
    payment**. How do the two systems relate, and is there any guard?

---

## B. Payout lifecycle & mutability

31. ⛔ **Cancel and reopen: what is the request body?** The doc states plainly that it never captured a
    working call and tells the reader to check Swagger for whether the field is `reason` or
    `cancel_reason`/`reopen_reason`. Is it required? **And what is the response shape** — `{status,
    batch}` like the other writes, or a bare `{status: "success"}`? The envelope's `status` collides
    with the batch's own `status` field, so a response without a `batch` key is genuinely ambiguous.

    > *Current workaround:* the client tries both key names and, on a 422, retries with each alone;
    > it never maps a response that carries no batch `id`, and re-reads the batch instead.

32. ⛔ **Can a booking be removed from a `draft` or `reopened` batch?** No DELETE is documented, yet
    §12 lists *"An incorrect booking was added"* as a reason to cancel and §13 says reopen exists
    because *"Bookings need to be changed"* — with no endpoint that changes them. `item_id` is returned
    and then consumed by nothing. If removal is impossible, adding a booking is irreversible and the UI
    must say so before every add.

33. ⛔ **Can an adjustment be edited, deleted or voided?** Same pattern — an `id` is returned and never
    used. Does it follow the ledger's confirmed void-never-delete convention? If not, please add a
    `reverses_id` so a correction pair can be linked durably rather than by parsing reason text.

    > *Current workaround:* the UI states that an adjustment is permanent and that the only correction
    > is an opposite entry.

34. ⛔ **Which statuses accept `POST /items` and `POST /adjustments`?** Specifically: **is a `reopened`
    batch mutable?** Reopen's stated purpose implies yes; nothing documents it. What status code comes
    back when it is not allowed?

35. ⛔ **What is the full vocabulary of `results[].status` on `POST /items`** besides `"added"`? Is
    there a per-row message field? Is `results[]` guaranteed to contain one row per submitted
    `booking_id`? Does a partial failure roll the whole request back? **And is the endpoint idempotent
    enough that a retry after a network timeout cannot add the same booking twice?**

36. ⛔ **Define "eligible for payment" and "already included in another protected payout".** Which
    statuses protect a booking from re-inclusion — **does `cancelled` release its bookings?** If a
    cancelled batch still holds them, then cancel-and-recreate — the doc's own remedy for a wrong owner
    or date range — **permanently strands those bookings.** Also: must the trip have happened? The
    sample batch (created 2026-07-29) offers two *future* bookings (2026-08-30) as eligible.

37. **Can a `draft` or `cancelled` batch be deleted?** If not, every mis-created batch permanently
    occupies the payout list, and an admin must write a cancellation reason for a batch that never
    contained anything.

38. **Please allow `reopened → cancelled`.** §12 blocks cancel from `reopened`, and reopen only ever
    produces `reopened`. A batch reopened by mistake therefore has exactly one exit: submit it for
    review, then cancel it — a spurious round trip that pollutes the audit trail.

39. **Please allow `pending_review → draft` (un-submit).** No withdraw transition exists, so an admin
    who submits one booking too early must cancel — the operation Q36 says may strand bookings — and
    rebuild from scratch.

40. **Can `owner_id`, `from_date` or `to_date` be changed after creation?** No PATCH or PUT is
    documented, so we assume no: a wrong owner or range is fixable only by cancel-and-recreate.

41. ⛔ **Guardrails:** can a `draft` with **zero items** be submitted, approved and paid? Can
    `net_payout` be **zero or negative** (debits exceeding the bookings total) and still be paid?

    > *Current workaround:* the client warns and lets the admin proceed. Over-blocking a legal
    > operation whose only escape is the irreversible cancel path is the worse failure — but tell us
    > what you enforce and we will match it exactly.

---

## C. Payload completeness

42. ⛔ **The cancel and reopen audit fields appear only in the create response, where they are always
    null.** `cancelled_by`, `cancelled_at`, `cancel_reason`, `reopened_by`, `reopened_at` and
    `reopen_reason` are absent from `GET /admin/payouts/{batch_id}`, even though §9 promises
    *"Cancellation details. Reopen details."* **As documented, the app can never show why a batch was
    cancelled.** Please add them to the detail response.

43. **`created_at`/`updated_at` are missing from the list and detail responses.** The list has no
    creation timestamp to sort by, and the detail has no `updated_at` — which is what a staleness check
    would compare against.

44. **Are `created_by`, `submitted_by` and `submitted_at` recorded?** They appear in no sample, so two
    of the five workflow actions are unattributed and the status timeline has a hole it cannot fill.
    Related: **does approve enforce segregation of duties**, or is submit → approve always the same
    person? Today's JWT carries a single `role: "admin"`.

45. **Can `PayoutItem` carry `yacht_name`, `booking_source`, `start_at`/`end_at` and `owner_gross`** —
    all present on the eligible-booking shape and dropped on the item — **and can a batch carry
    `owner_name` and `item_count`?** Without them the detail page would need one `/admin/bookings/{id}`
    call per item, the list renders raw UUIDs for owners, and a payout → booking deep link cannot be
    built at all (the booking route needs a `:source` segment the payout payload does not carry).

46. ⛔ **Is `snapshot_id` stable across a finance recompute?** Does recompute update the snapshot row in
    place or insert a new version? Is there any re-price or refresh action for a `draft`/`reopened`
    batch, or must the admin cancel and rebuild? **One field would turn this from an unsolvable UI
    problem into a banner:** per item, either `snapshot_stale: bool`, or the snapshot's *current*
    `total_owed_to_owner` alongside the frozen `owner_owed_amount`.

47. **What are the possible `PayoutItem.status` values besides `"included"`?** If a soft-excluded state
    exists, does `gross_revenue` sum only the included items?

48. **There is no `currency` field on any payout object.** Is USD guaranteed for every owner?

---

## D. Contract & operations

49. ⛔ **The doc contains zero 4xx examples.** What status codes come back for: an invalid transition
    (409 / 400 / 422), a non-existent batch, an ineligible or duplicate booking, and a missing or
    oversized `payment_reference`? Is the message in `detail` or `message`, and is `detail` a string or
    FastAPI's `[{loc, msg, type}]` array?

    > *Current workaround:* the client reads `payload.message || payload.detail` and otherwise degrades
    > to `"Request failed (409)"`. The cancel/reopen retry in Q31 depends on 422 specifically.

50. **Does `eligible-bookings` support `limit`/`offset`, and does it return a `total`?** Can it be
    re-fetched after items are added — do added bookings disappear, or come back with `eligible: false`
    and a `blocked_reason`? **And is it callable outside `draft` at all?**

51. ⛔ **Does `GET /admin/payouts/` accept `owner_id`, `status`, a date range, a `batch_number` or
    `payment_reference` search, or a sort param?** Only `limit`/`offset` are documented. Without
    `status` and `owner_id`, the list page cannot offer real status filtering and must narrow the
    loaded page client-side.

    > *Current workaround:* `status` is sent optimistically and the response is checked — if rows come
    > back that contradict the filter, the page narrows locally and tells the admin it did so.

52. **§8's own sample returns `total: 4` with a single batch in `batches[]`** at `limit: 100,
    offset: 0`. Is the sample truncated, or does `total` count something other than the rows returned?

53. **`payment_reference`:** maximum length, uniqueness constraint, any format validation? Confirmed
    uncorrectable after `paid` — is there **any** remedy for a payout paid with the wrong reference?

54. **May two open batches for the same owner cover overlapping date ranges?** If yes, booking-level
    protection is the only guard against paying twice — please confirm it is enforced server-side on
    `POST /items`, not merely filtered in `eligible-bookings`.

55. **`submit` and `approve` are curled with `-d ''`.** The client sends no body and no `Content-Type`
    for these. Please confirm that is accepted and does not 422.

56. ⛔ **Are `GET /owners/{owner_id}/payouts` and `GET /owners/{owner_id}/payouts/{batch_id}`
    admin-reachable, or owner-app only?** Both curls carry a `role: "admin"` JWT and succeed, and §10
    names *"Admin owner profile"* as a use case — but they sit outside `/admin/`, §11's rationale is
    owner-app tenant isolation, and the item shape is visibly reduced. **Is there any role guard on
    them today?** If admin is meant to use them, please mirror them as `/admin/owners/{id}/payouts`,
    matching `/admin/owners/{id}/{yachts,bookings,recompute-finance}`.

    > *Current workaround:* the owner profile's Payouts tab calls the owner-scoped endpoint and
    > degrades to an explanatory empty state on 403/404 rather than failing the page.

57. **How is `owner.payout_pending` defined?** Is it the sum of `net_payout` across non-paid batches, or
    an unbatched snapshot rollup? If the latter, it will visibly disagree with the batch totals shown
    on the same owner page.

---

## D2. Reports (`/admin/reports/*`) — new

The Report module is **built and shipping** against the answers below being unknown. Every item names
the workaround currently in the code and the file it lives in, so nothing here is a blocker — but four
of them change what an admin sees.

59. **Are `owner-earnings` and `booking-revenue` the same query?** They return the **same 11 summary
    keys, the same 26 row keys, and identical values** in the API doc's own samples, and they accept
    the same six filters. If that is intentional, please say so and we will keep shipping one dataset
    behind two framings. If they are meant to differ — earnings excluding cancelled bookings, say, or
    restricted to `completed` — the samples do not show it, and one of the two tabs is currently
    wrong.

    > *Current workaround:* one mapper (`mapBookingReportRow`) and one table
    > (`tabs/BookingRowsTable.jsx`) serve both, with `variant` choosing which columns lead.

60. **Is `owner_id` optional?** Each response types it as nullable in its `filters` echo, but every
    documented curl sends one. If omitting it returns org-wide data, an "All owners" mode is worth
    building; if it 422s, the owner-first flow is the only flow.

    > *Current workaround:* `/reports` opens on an owner picker and every report is owner-scoped.
    > `src/api/reports.js` already drops an absent `owner_id` rather than sending an empty string, so
    > an org-wide mode is a route addition, not a rewrite.

61. ⛔ **What does `yacht-performance.total_expenses` aggregate?** It is `"0"` for Rally Point, whose
    single booking in the same response carries `processing_fee 181.90 + staff_cost 500 + incidentals
    20 + fuel_cost 400`. Whatever the field means, it is not the cost of running the yacht — and a
    column headed "Expenses" beside "Revenue" reads as *this yacht cost nothing to operate*.
    `monthly-summary` has the same field with the same problem.

    > *Current workaround:* rendered under the **literal field name `total_expenses`** with an
    > info icon explaining that it is unverified, in `tabs/YachtPerformanceTab.jsx` and
    > `tabs/MonthlySummaryTab.jsx`. It is excluded from every derived total.

62. ⛔ **Is a booking row's `ledger_total` added to or subtracted from `owner_net`?** It is `"0"` in
    every documented sample, so the sign cannot be inferred. Related and more troubling: it reads `0`
    for `TEST-RALLY-001` while `GET /admin/reports/ledger` returns **seven entries** against that same
    booking. Please confirm that `ledger_total` deliberately excludes `source: "system"` audit rows,
    and that the one admin row is excluded because its $20 is already inside `incidentals`.

    > *Current workaround:* the per-booking waterfall
    > (`src/app/reports/breakdown.js`) emits it with `sign: 0`, renders it as "±", and **excludes it
    > from the identity check** so an unknown sign cannot raise a false mismatch alarm.

63. **Is `ledger.summary.net` intended as a money figure?** The arithmetic is right
    (`100.00 − 40.00 = 60.00`), but 6 of the 7 sample rows are `source: "system"` recompute deltas
    recording that the *same* $20 moved; the only admin row is a $20 debit already counted in
    `incidentals`. So `net` describes no actual sixty dollars, and an admin could reasonably deduct it
    from a payout. Could the summary carry an admin/system split — or should the client always compute
    one?

    > *Current workaround:* `tabs/ReportLedgerTab.jsx` shows three tiles — *Admin entries* (the money
    > figure, computed client-side over the loaded page), *System audit rows* (a count, labelled
    > "do not sum"), and the server's own `net` under the label "audit rows included".

64. **Does `format` accept anything besides `json`?** Every curl passes `format=json`, which implies
    another value works. If `csv`/`xlsx` exist: what `Content-Type` and `Content-Disposition`, does the
    export honour `limit`/`offset` or always return the full filtered set, and is it still bearer-auth
    (i.e. must it be fetched, or can it be a plain `<a download>`)?

    > *Current workaround:* every tab exports client-side. `fetchAllReportRows` in
    > `src/api/reports.js` walks `offset` to the server's own `total`, capped at 5,000 rows — and when
    > the cap bites, the toast says the file is partial and by how much. Nothing is silently truncated.

65. **Date semantics.** Expected format for `start_date` / `end_date` (`YYYY-MM-DD`?), inclusive or
    exclusive at each end, and **which timestamp they filter on**. `monthly-summary` demonstrably
    buckets by `start_at`; do the range filters use the same field? Where does a booking spanning a
    month boundary land?

    > *Current workaround:* sent straight from a native date input with no reformatting (the lesson
    > from Q19), assumed inclusive. `src/app/reports/months.js` flags any returned month that falls
    > outside the requested range, so a mismatch surfaces on screen instead of silently skewing a chart.

66. **`booking_status` and `booking_source` vocabularies.** Samples show `completed` / `scheduled` and
    `KC` / `KYC`. Is the status list the same as `/admin/bookings/`, and is matching case-sensitive?
    And does `kc-vs-kyc` always return two rows, or is a source omitted from `rows` when it has no
    bookings? The two shapes need different layouts — "KC earned $0" and "there were no KC bookings"
    are different statements.

    > *Current workaround:* the status dropdown offers the three observed values; a value the server
    > rejects is caught by the `filters`-echo check (`unappliedFilters`) rather than by client
    > validation. `tabs/SourceComparisonTab.jsx` handles one, two or zero rows, and renders an
    > explicit "no KC bookings in this window — this is an absence of data, not a zero" panel.

---

## E. Still open from earlier rounds

17. **Does the ledger's `total_chargeable_cost` exclude voided entries?** Asked in the Ledger round;
    not addressed in the 2026-07-28 answers. All five samples were active.

13. **Timestamps carry no timezone** (`"2026-07-25 13:12:53"`). Asked in the Finance round and still
    unanswered. It now applies to every `approved_at`, `paid_at`, `cancelled_at`, `reopened_at`,
    `created_at` and `updated_at` in the payout module too. These are currently rendered in
    browser-local time, which may be wrong for every admin outside the server's zone.

---

## F. Pointers for whoever answers

The highest-value answers, in order, are:

1. **Q24 + Q25 + Q27** — until these are settled, nobody can prove a payout amount is correct.
2. **Q30** — a possible double payment.
3. **Q31 + Q49** — cancel and reopen are shipped against an uncaptured contract.
4. **Q36** — decides whether cancel-and-recreate, the doc's own remedy, is safe.
5. **Q32 + Q33** — decide whether a mistake is correctable or permanent.
6. **Q62 + Q63** — the same underlying uncertainty as Q25, now visible in the reports an owner sees.
7. **Q61** — a number labelled "expenses" that is not expenses, on two report tabs.

Reports questions Q59–Q66 are all **non-blocking**: the module ships today with the workarounds
documented inline above, and each has a matching comment at its point of use in the code.

---

## G. Not a question — a data fault worth fixing

Booking `87999209161342307` (owner `9391085e-0a76-11f1-baf6-02bd5776e1ab`, yacht *Miraculous*) has
`start_at: "2027-08-29 16:00:00"` and `end_at: "2026-08-31 02:00:00"` — the start is **363 days after
the end**, which is where its `hours: "-8726.00"` comes from. It is marked `completed` with every
money field at `"0"`.

This is not a spec question, but it is visible in production data and it propagates: `monthly-summary`
buckets by `start_at`, so this one booking produces a `2027-08` row sitting above two years of real
data. The reports flag it rather than hide it (a "Check dates" chip on the row, a highlighted column
and a footnote on the trend), but the underlying record needs correcting.
