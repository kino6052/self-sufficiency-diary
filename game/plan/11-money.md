# 11 Know what still needs money

## 11.1 Explain a month of cash flow

**Outcome** · I can explain why the balance fell even in a good harvest month.

**Start** · `simulation/day.ts` → monthly bills, `engine.ts` → `perform`, `seasons.ts`, `independence.ts` and `trends.ts`. Check `firstHarvest`, `trends` and `balance` tests.

- Reconcile before adding categories
  - [x] Follow a partial first month, February and a month with arrears. Distinguish billed, actually paid and still due. Include orders, travel and purchases made outside ordinary actions.
  - [x] Test opening cash + cash income − cash outflows = closing cash. Separately prove opening arrears + new charges − bill payments = closing arrears. Include an unpaid bill later settled.
- Explain costs
  - [x] Split unavoidable, optional and capital costs without double-counting project subtotals. Exchange and help stay visible without invented cash values. Savings earmarked for projects remain cash.
  - [x] Put the biggest change and one reason in the existing month-end entry. Keep details expandable. Check a bill in the middle of a reader page, manual day close and reloaded history.

Proof `node --test game/tests/money.test.js` · partial April, leap-safe February, orders/travel/optional purchase, project memo, low-cash arrears then later work, reader page crossing 30 Nov and reloaded save · every statement reconciles cash and arrears, cost split equals outflows, month entry names biggest change and survives page/manual/reload.

## 11.2 Plan for the next failure

**Outcome** · I can see how many paid jobs it takes to keep the property running and when to postpone a purchase.

**Start** · `simulation/projects.ts`, `variety.ts` → `cashReserve`, `book.ts` and `status.ts`. Test `autoProjects`, `supplies`, `maintenance` and `returns`.

- Estimate exposure from known facts
  - [x] Derive a household reserve from known bills, food, winter fuel and observed service intervals. Keep unknown life spans explicit. Avoid reserving the same cash twice.
  - [x] Show unavoidable purchases and equivalent paid hours at the configured wage. Handle zero wage, no signal and no shop without infinite values or automatic earnings.
- Let the player choose
  - [x] Compare buy now, save, repair and do without on one seed. Include a purchase that saves little after maintenance. Show when the reader changes its mind and why.
  - [x] Verify a grocery trip, a bill and a cold spell competing for 150 minutes a day. Reproduce a shortage when genuinely unavoidable. Ensure a useful project resumes when the constraint clears.

Proof `node --test game/tests/moneyPlan.test.js` and the focused `autoProjects`, `supplies`, `maintenance`, `returns` and `money` tests · known obligations count once, unknown lives and health/emergency costs are named, paid work stays finite with no wage/signal/shop, the toilet comparison changes from buy to postpone when maintenance savings fall below payback, and a 150-minute household shows a real shortage that a project recovers from when time is restored.

## 11.3 Rehearse a bad year honestly

**Outcome** · I can distinguish routine affordability from resilience to interruptions.

**Start** · `simulation/winter.ts`, `supplyTrial.ts`, `severe.ts` and `household.ts`. See [planned risks](../PLAN.md#planned-healthcare-costs-and-household-emergencies). Use `winter`, `severe` and `household` tests.

- Use existing risks first
  - [x] Compare the same household and weather with uninterrupted supplies versus delayed deliveries, unavailable paid work and a broken pump. Keep comparison runs isolated from the real diary.
  - [x] Surface the first unmet need, reserve depleted, time to recovery and extra paid hours. Never invent a date of recovery when the run ends in shortage.
- Make the boundary explicit
  - [x] Audit the estimate against the planned health and emergency list. Name missing costs in the annual report and release notes. Keep those scenarios visible for later work as requested.
  - [x] Verify reviewing or repeating the comparison costs no simulated time, changes no history and teaches one affordable preventive decision. Check an actual outage in the offline diary.

Proof `node --test game/tests/badYear.test.js` plus focused winter, severe, household and money-plan evidence · the cloned 365-day runs compare uninterrupted supplies with a blocked road, no cell signal and a stopped pump; the entry names first needs, reserve shortfalls, recovery or an unfinished shortage without inventing a date, paid jobs, one affordable spare decision and the missing dental/illness/mental-health/coping/accident/fire costs. Repeating the comparison adds only a status entry; a cell outage blocks paid work while the diary still advances and can be reviewed.
