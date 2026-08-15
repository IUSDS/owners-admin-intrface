> **This file is the archive of questions already asked and answered.**
> The live, still-open list lives in `OwnersApp.doc/backend_open_questions.md` — send that one to the
> backend team. Only Q13 and Q17 below are still open; both are restated there.

## Finance module

Reference: `OwnersApp.doc/finance_module.md`

1. ⛔ **Override `rule_key` vocabulary.** §11 lists "fuel cost", "marina charge" and
   "Kokomo percentage" as override-able, but only `fuel.minimum_charge` appears anywhere
   in the rules. What are the exact accepted keys? Is the set validated server-side?
2. ⛔ **Is `POST …/override` an upsert or create-only?** The §11 response echoes a
   different `rule_key` than the request, so the real shape is unclear. If it 409s on an
   existing key, editing must be DELETE-then-POST (already handled defensively).
3. **Discount precedence.** The sample discount is 12% while `discount.default_percentage`
   is 10 and there is no discount override. Does a booking's own `discount_percentage`
   take precedence over the global default?
4. ⛔ **`owner_gross` vs `owner_net`.** `owner_gross` deducts `staff_cost` but not
   `kokomo_share`/`fuel`/`marina`; `owner_net` does the reverse. Intentional two-track
   calculation, or a bug? This determines how the breakdown is labelled and grouped.
5. **`owner_net` vs `total_owed_to_owner`** — same figure under two names across two
   endpoints, or genuinely different?
6. **Tour pricing** — is `kc_price` always derived (`kyc_points × dollar_per_point`), or
   can it be set directly? Confirms whether the field is read-only in the UI.
7. **Tour types catalog** — is there an endpoint listing all tour types per yacht? Needed
   to show *missing* pricing rows, which is more valuable than showing the present ones.
8. **Recompute-all** — synchronous? Expected duration at production volume? Any
   pagination, job id, or progress mechanism planned?
9. ⛔ **Does recompute respect booking overrides?** If not, overrides are erased by any
   recompute and the entire override feature needs a different UX.
10. **Fuel history** — does every PUT automatically write a history row? The sample (12
    then 15) suggests yes.
11. ⛔ **`is_active: false`** — does the engine treat the rule as 0, or skip the term
    entirely? Materially different math, and the deactivation warning depends on it.
12. **Rule audit trail** — fuel history has `changed_by`; rules have no equivalent. Is
    one planned? Finance config changes are exactly what an audit log is for.
13. **Timestamps** are naive strings with no timezone (`"2026-07-25 13:12:53"`). What
    timezone are they in? Currently rendered in browser-local time, which may be wrong.

---

## Ledger & Snapshots module

Reference: `OwnersApp.doc/ledgersAndSnapshot_module.md`

**9 of 10 answered by the backend team (2026-07-28).** Only Q17 remains open.

14. ⛔ **`total_owed_to_owner` formula.** The finance doc's identity gives 863.60 for this
    booking; the payload says 503.60. The only fit here is
    `owner_gross − (kokomo_share − marina_commons_charge)` — i.e. marina netted against
    Kokomo's share rather than deducted from the owner. Which is correct, and did it change?

    > **Answer:** The backend formula is working correctly and has not changed. The actual
    > formula is `total_owed_to_owner = owner_gross − kokomo_share + marina_commons_charge +
    > fuel_cost − total_expenses`. For the booking tested, the returned value matches this
    > formula, so no backend fix is required. The documentation should be updated to include
    > `fuel_cost` and `total_expenses`.

15. **`ledger_impact` shape and semantics.** Empty here despite three changed fields, while
    the ledger's own delta rows are from a different recompute at different amounts. Is it
    only populated at the instant of recompute? What are its keys?

    > **Answer:** `ledger_impact` shows the system-generated ledger entries from the latest
    > recompute. It is built when the snapshot endpoint is called, by reading saved
    > `source="system"` rows. It may be empty when no tracked money value changed, the
    > booking has no owner, or the change came from an admin entry. Not necessarily a bug —
    > the documentation should explain this behaviour clearly. (Exact per-item key shape was
    > not specified, so the UI still renders it defensively.)

16. **Delta sign convention.** A decrease (incidentals) and an increase (total owed) are both
    `debit` with a positive `srq_cost`. How is direction recovered from a ledger row?

    > **Answer:** The existing debit/credit logic is correct for accounting, but `entry_type`
    > alone does not clearly show whether the finance value increased or decreased. The
    > backend now returns `old_value`, `new_value`, and a signed `delta_amount` per entry,
    > e.g. `{ "entry_type": "debit", "old_value": "50.00", "new_value": "80.00",
    > "delta_amount": "30.00" }`. Positive `delta_amount` means increase, negative means
    > decrease. `entry_type` remains unchanged because it is still used for ledger
    > calculations.

17. **Does `total_chargeable_cost` exclude voided entries?** All five samples are active.

    > **Still open** — not addressed in this round of answers.

18. **`chargeable_cost` vs `srq_cost` × `mark_up_percentage`** — is
    `chargeable = srq × (1 + markup/100)`? Is `chargeable_cost` in the POST body honoured,
    or always recomputed server-side?

    > **Answer:** The backend does not calculate `chargeable_cost = srq_cost × (1 +
    > markup/100)`. The frontend must send the final `chargeable_cost`, and the backend
    > saves that value directly. `srq_cost` and `mark_up_percentage` are currently only
    > informational and do not affect finance totals.

19. **`expense_date` accepted format.** The doc POSTed `"string"` and got
    `0000-00-00 00:00:00` back. Is it `YYYY-MM-DD HH:MM:SS`? Is it required?

    > **Answer:** `expense_date` is optional. Accepted formats include `2026-07-25`,
    > `2026-07-25T13:12:53Z`, `2026-07-25T13:12:53+00:00`. Invalid values such as `"string"`
    > now return 422. On create, if missing, the current UTC time is used. On update, if
    > missing, the existing date remains unchanged. The API returns dates in UTC, e.g.
    > `2026-07-25T13:12:53Z`.

20. ⛔ **May `source: "system"` entries be edited or voided?** Plan assumes read-only +
    guarded void. If a recompute regenerates them, editing is meaningless.

    > **Answer: No.** Entries with `source = "system"` cannot be edited, voided, or deleted.
    > They are automatically created during finance recompute and kept read-only to prevent
    > incorrect finance data. System entries: view only. Admin entries: can be created,
    > edited, and voided. Hard delete: not supported. Enforced at both the route and
    > repository levels — no backend change was required.

21. ⛔ **Void method: `PATCH` or `POST`?** The heading says PATCH, the curl says POST, on
    `/admin/expense-ledger/entries/{id}/void`.

    > **Answer:** `POST /admin/expense-ledger/entries/{entry_id}/void`. Only POST is
    > registered in the backend. PATCH does not exist and would return 405 Method Not
    > Allowed.

22. **List filter params.** Only `yacht_id` is documented. Are `booking_id`, `owner_id`,
    `status`, `category`, `entry_type`, `date_from`/`date_to` supported? **Does the endpoint
    return the org-wide ledger with no params at all?**

    > **Answer:** `GET /admin/expense-ledger/entries` now supports `source=admin` or
    > `source=system`, plus pagination using `page` and `limit`. All existing filters still
    > work as before. The response now also includes `page`, `limit`, `total_pages`,
    > `total_entries`, `total_chargeable_cost`.

23. **Pagination.** Any `page`/`limit` on the entries endpoint? Expected production volume?

    > **Answer: Yes.** `GET /admin/expense-ledger/entries?page=1&limit=20` returns only the
    > requested page. Response includes `page`, `limit`, `total_pages`, `total_entries`.
    > `offset` is not exposed as a param. One limitation: pagination is currently applied in
    > Python after fetching all filtered records, so it reduces response size but not the
    > underlying query cost.

Also carried over from the Finance module and still relevant here: **Q13** (timestamps have
no timezone) applies to every date on both screens — not addressed by this round of answers.
