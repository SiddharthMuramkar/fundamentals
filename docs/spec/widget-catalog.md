# Widget Catalog

Decided in **Widget catalog across all 12 Lessons** (wayfinder ticket #4). Builds on ADR 0001 (one Widget = one custom A2UI component + one `/inputs` schema + one shared math module).

## Conventions (all Widgets)

- **Units**: rates and percentages are stored as decimals in `/inputs` (0.025) and displayed as percents (2.50%). Money is in plain numbers, and the display adds the `$`.
- **Timing**: cash flows come at the end of each year and compound annually; bonds pay annual coupons. This matches the Slides. The exceptions are `black-scholes` and `option-levers`, which use continuous `e^(−rt)` as Slide 9.12 does.
- **Ranges**: every input has a range `[min, max, step]`. The server clamps any value outside the range (ADR 0001).
- **Props vs inputs**: *props* are fixed per `show_widget` (mode, Dataset ids, card decks), and only the tutor changes them, with `patch_widget`. *Inputs* are what the learner manipulates.
- **Math module**: `widgets/<name>/math.ts`, pure functions, imported by both the client and the server. Every output listed below is computed there and never trusted from the client.
- **Presets**: `show_widget {widget, preset}` loads the Preset's inputs. Each Preset's `expect` values are a golden unit test of the math module, to the precision the Slide states, ±1 in the last stated digit. The Slides' own rounding gives $958.41 and $899.87, where exact math gives $958.42 and $899.86. The Widget displays the computed value, and the tutor never "corrects" it to the Slide's figure.
- **Defaults**: every non-quiz Widget declares a required `defaults` inputs object, equal to one of its Presets where it has any. CI validates it against the Widget's Zod schema. It is the server fallback after `show_widget` fails validation three times (see **Widget failure** in the Tutor turn pipeline spec).
- **Illustrative badge**: when the inputs don't come from a Preset, the Widget shows an "Illustrative numbers" badge. Only Presets and Datasets may claim to come from a Slide.
- **Datasets**: tables taken from SLIDES.md at ingestion, plus files the owner transcribes into `datasets/`, each with a Slide Citation. Values the Slide marks as read off an image render with ≈.
- **Explain targets**: written `kind:id`. The server resolves each target to a label plus its recomputed value.
- **Unscored check**: a Widget with a right answer reuses `submit_quiz`. The server marks the grading as practice, and it never counts toward mastery.

---

## Assessment

### `quiz`
**Steps**: all 24 `quiz` Steps, plus Detours.
**Learner**: answers multiple-choice, numeric or free-text questions, then submits.
**Insight**: checks whether the Step's objective landed.
**Props**: `questions[] {id, kind: mc|numeric|free, prompt, options?[], unit?}`, `scored` (set by the server: true only on a `quiz` Step), and `key` (held by the server and stripped before the client sees it: the mc option id, or `{value, tol}` for numeric).
**Inputs**: `answers {qid: string|number}`.
**Math**: numeric match within tolerance. The default is `max(0.5% relative, 0.005 absolute)`, and a question may override it.
**Explain**: `question:<id>`, available only after grading.

---

## Lesson 1–3: Structure, cash flows, claims

### `concept-map`
**Steps**: s01-building-blocks.
**Learner**: clicks through the six building blocks (Slide 1.2) to open each one-liner and the Lesson that develops it.
**Insight**: the course is one connected map, not twelve topics.
**Props**: none; the content is fixed from Slide 1.2.
**Inputs**: `selected: 1..6 | null`, `visited: number[]`.
**Math**: maps block → Lessons (1→2, 2→3, 3→4–5, 4→6, 5→7–9, 6→10–12).
**Explain**: `node:<1..6>`.

### `card-sorter`
**Steps**: s01-valuation-by-claim, s03-claim-types, s05-risk-types.
**Learner**: drags cards into buckets, or onto a spectrum, then presses Check (unscored check).
**Insight**: classifying a claim or risk decides how you value or handle it.
**Props**: `layout: buckets|spectrum`, `buckets[] {id,label}`, `cards[] {id,label}`, `key` (held by the server).
**Inputs**: `placement {cardId: bucketId|null}`.
**Math**: compares placement with the key; for the spectrum layout, by position order.
**Presets**:
- `1.7-claims`: coupon, dividend and patent payoff → contractual / residual / contingent, each paired with its valuation method.
- `3.3-claims`: lender, shareholder and patent-option holder.
- `5.3-risks`: failed project, new competitor, rate spike, currency crash → firm-specific ↔ market spectrum.

The tutor may add cards.
**Explain**: `card:<id>`, `bucket:<id>`.

### `balance-sheet`
**Steps**: s01-business-and-cash, s02-financial-balance-sheet, s02-assets-in-place, s02-growth-assets, s02-debt-and-equity, s08-two-ways.
**Learner**: tunes the four boxes of the financial balance sheet (Slide 2.1).
**Insight**:
- Value comes from future cash flows, not from cost.
- Growth is worth something only when it earns excess returns.
- Equity is the residual.

**Props**: `highlight: none|equity-route|firm-route` (Slide 8.2 / 8.7 view).
**Inputs**:

| input | range |
|---|---|
| `aipCashFlow` (annual CF from assets in place) | 0–500, step 5 |
| `aipInvested` (historical cost) | 0–5000, step 50 |
| `growthInvestment` (new investment per year) | 0–300, step 5 |
| `growthReturn` (return on new investment) | 0–0.40, step 0.005 |
| `costOfCapital` | 0.04–0.20, step 0.005 |
| `debt` | 0–5000, step 50 |

**Math**:
- `AiP = aipCashFlow / r`, shown against `aipInvested` (above, below or at cost: Slide 2.2).
- `Growth = growthInvestment·(growthReturn − r) / r²` (a perpetual stream of investment; negative when return < r: Slide 2.3).
- `Firm = AiP + Growth`.
- `Equity = Firm − Debt`. It may go negative, which is flagged "debt exceeds value".

**Explain**: `box:aip`, `box:growth`, `box:debt`, `box:equity`, `route:equity`, `route:firm`.

### `life-cycle`
**Steps**: s02-life-cycle, s02-financing-harvesting.
**Learner**: scrubs a company through the six stages on the revenue/earnings curve.
**Insight**: as a company matures, its asset mix, funding sources and dividend capacity all shift.
**Props**: `rows: assets|financing|harvesting` (which table rows show).
**Inputs**: `stage: 1..6`.
**Math**: a lookup from Datasets `2.6-stages`, `2.7-asset-side`, `2.8-financing`, `2.9-harvesting`. The AiP-vs-growth share bar uses fixed illustrative shares (0, 10, 30, 55, 85, 100% AiP), labelled illustrative. The 2.8/2.9 tables have **5** stages, mapped onto the six as 1→1, 2→2, 3→3, 4→4, 5 (Mature Stable)→"Mature Growth" (with the note "slide groups these"), 6→Decline.
**Explain**: `stage:<n>`, `row:<rowId>`.

### `earnings-to-cash`
**Steps**: s03-earnings-to-cash.
**Learner**: adjusts depreciation, capex and the change in working capital on a small firm.
**Insight**: cash flow can sit far above or below earnings, and when the two disagree, go with the cash (Slide 3.2).
**Inputs**: `netIncome` −200…500; `depreciation` 0…300; `capex` 0…600; `changeWC` −200…300.
**Math**: `CF = NI + D − capex − ΔWC`, drawn as a bridge chart, plus `CF − NI`.
**Explain**: `bar:ni`, `bar:dep`, `bar:capex`, `bar:wc`, `bar:cf`.

### `claim-waterfall`
**Steps**: s03-contractual-residual.
**Learner**: picks a loan type (fixed, floating or commodity-linked), then moves operating cash flow and the benchmark rate or commodity price.
**Insight**:
- Fixed claims are set up front, and variable ones float on an index (Slide 3.4).
- Equity gets the residual, which can be negative (Slide 3.5).

**Props**: `loanType: fixed|floating|commodity`.
**Inputs**: `operatingCF` −200…1000; `loanAmount` 0…5000; `fixedRate` 0–0.15; `benchmarkRate` 0–0.15; `spread` 0–0.08; `commodityPrice` 20–150 (index, base 100); `commodityCoupon` (at index 100) 0–0.15; `principalDue` 0…1000; `taxRate` 0–0.40; `reinvestment` 0…500.
**Math**:
- Interest by loan type: `fixedRate·L`, `(benchmark+spread)·L`, or `commodityCoupon·(price/100)·L`.
- `tax = max(0, opCF − interest)·t`.
- `equityResidual = opCF − interest − tax − principalDue − reinvestment`.

**Explain**: `tier:interest`, `tier:tax`, `tier:principal`, `tier:reinvest`, `tier:equity`.

### `expected-value`
**Steps**: s03-contingent.
**Learner**: sets the probability of each event in a chain and the payoff if all of them happen, then adds events (1→3).
**Insight**:
- A single contingency is easy to value with probabilities (Slide 3.6).
- Chains multiply the branches and the guesswork, which is why option pricing wins (a teaser for Lesson 9).

**Inputs**: `events: 1..3`; `p[i]` 0–1; `payoff` 0…10000; `cost` 0…5000.
**Math**: the full binary tree. `EV = payoff·Πp − cost`, plus the probability of each leaf, the number of leaves `2^events`, and the "inputs needed" count.
**Explain**: `leaf:<path>`, `stat:ev`.

---

## Lesson 4: Risk

### `coin-flip-game`
**Steps**: s04-st-petersburg.
**Learner**: plays the game for 1, 10, 100 or 10k rounds, sets their own price, and caps the house's bankroll.
**Insight**:
- The theoretical EV is infinite, yet the running average stays small and jumpy.
- Any real bankroll cap makes the EV tiny, which is why people pay about $2 (Slides 4.4–4.5).

**Inputs**: `seed` (integer; part of the inputs so the server replays exactly); `rounds` 0…100000; `learnerPrice` 0…100; `bankrollCap` 2^5…2^40.
**Math**:
- The payout follows Slide 4.4: $0 if the first flip is heads; otherwise `2^(k−1)`, where k is the number of tails before the first head.
- PRNG: seeded mulberry32, shared by client and server.
- Outputs: running average, payout histogram, `EV(cap)`, the certainty equivalent under log utility, and the learner's net result at their price.

**Explain**: `stat:running-avg`, `stat:ev-capped`, `stat:ce-log`, `bar:<payout>`.

### `utility-curve`
**Steps**: s04-certainty-equivalent.
**Learner**: sets a gamble and the curvature of a concave utility curve.
**Insight**: the certainty equivalent sits below EV, and the gap is the risk premium, a measure of risk aversion (Slide 4.6).
**Inputs**: `wealth` 1000…1e6; `win` 0…1e5; `lose` 0…wealth; `p` 0–1; `gamma` (CRRA curvature) 0–5, step 0.1.
**Math**: CRRA utility (`ln` when γ=1). Computes `EV`, `E[U]`, `CE = U⁻¹(E[U])` and `premium = EV − CE`.
**Explain**: `point:ev`, `point:ce`, `gap:premium`.

### `choice-pair`
**Steps**: s04-quirks.
**Learner**: picks A or B for each paired choice. **Each pick is a `choose` Action**, so the tutor reveals the quirk pair by pair.
**Insight**: framing, loss aversion, house money, breakeven, long shot. People's own choices expose these quirks (Slides 4.9–4.10).
**Props**: `pairs[] {id, quirk, a, b}`.
**Inputs**: `choices {pairId: a|b}`.
**Math**: EV of each option, to show when the options are mathematically equivalent.
**Presets**: `4.9-quirks`: framing (save 200 of 600 vs ⅓ chance all 600), loss aversion gain ($750 vs 75%×$1000) and its loss mirror, house money, breakeven, long shot.
**Not graded**: there is no right answer.
**Explain**: `pair:<id>`.

---

## Lesson 5: Measuring risk

### `diversification-sim`
**Steps**: s05-diversification.
**Learner**: adds stocks (1→50) and changes the average correlation.
**Insight**: portfolio risk falls with diminishing returns toward a market floor, and falls faster when correlation is low (Slides 5.4, 5.6).
**Inputs**: `n` 1–50; `sigma` (each stock) 0.10–0.60; `rho` 0–1, step 0.05.
**Math**: equal-weight `σp = σ·√(1/n + (1−1/n)·ρ)`, with floor `σ√ρ`. The curve runs over n = 1…50.
**Explain**: `point:n`, `line:floor`, `curve:portfolio`.

### `two-asset-portfolio`
**Steps**: s05-two-stock-proof.
**Learner**: moves the weight and the correlation.
**Insight**: σp falls below both stocks' σ (Slide 5.5).
**Inputs**: `w1` 0–1; `mu1`, `mu2` 0–0.05 (monthly); `sigma1`, `sigma2` 0.01–0.40; `rho` −1–1.
**Math**: `σp² = w1²σ1² + w2²σ2² + 2w1w2ρσ1σ2` and `μp`. Also the frontier curve over w.
**Presets**: `5.5-two-stocks` {w1 .5, μ .015/.025, σ .10/.15, ρ .20} → expect variance .009625, σp 9.81%.
**Explain**: `point:portfolio`, `point:stock1`, `point:stock2`, `curve:frontier`.

### `capital-allocation`
**Steps**: s05-market-portfolio.
**Learner**: slides from 100% T-bills to borrowing to buy more of the market (the "risk hog").
**Insight**: every investor sits on one line of risk-free + market mixes (Slide 5.8).
**Inputs**: `rf` 0–0.08; `marketReturn` 0.02–0.15; `marketSigma` 0.05–0.40; `wMarket` 0–2, step 0.05.
**Math**: `E[Rp] = rf + w(Rm − rf)`, `σp = w·σm`. The labels at 0, 0.5, 1 and >1 come from Dataset `5.8-allocation`.
**Explain**: `point:portfolio`, `zone:<label>`, `line:cml`.

### `beta-capm`
**Steps**: s05-beta-capm, s08-cost-of-equity.
**Learner**: sets rf, the market premium and beta. Alternatively, in covariance mode, sets covariance and market variance.
**Insight**: beta = covariance / market variance, and the expected return is linear in beta (Slide 5.9).
**Props**: `mode: beta|covariance`.
**Inputs**: `rf` 0–0.08; `erp` 0.02–0.10; `beta` −0.5–3; `cov` −0.05–0.10; `varM` 0.005–0.10.
**Math**: `β = cov/varM` (covariance mode); `E[R] = rf + β·erp`. Draws the SML.
**Explain**: `point:asset`, `line:sml`, `stat:beta`.

---

## Lesson 6: Time value of money

### `cash-flow-timeline`
**Steps**: s06-pv-principles, s06-simple-cash-flows, s06-annuities, s06-growing-annuity, s06-perpetuities, s06-combining.
**Learner**: builds a stream from up to 3 parts (simple, annuity, growing annuity, perpetuity, growing perpetuity), moves r, and toggles PV/FV.
**Insight**:
- Cash flows must be brought to one date before you add them (Slide 6.3).
- The shortcut equals payment-by-payment discounting.
- The value explodes as g→r.
- A bond is an annuity plus a simple cash flow (Slide 6.5).

**Props**: `view: pv|fv`.
**Inputs**: `r` 0–0.25; `parts[≤3] {type, amount 0…10000, start 1–30, n 1–50, g −0.05–0.25}`; `horizonYear` 0–50 (for FV).
**Math**:
- A PV bar for each payment, plus the sum.
- The shortcut formulas of Slides 6.6, 6.10, 6.12, 6.13 and 6.14, checked against the sum.
- When `g = r`, the growing annuity's PV is n·A (Slide 6.12).
- A perpetuity with g ≥ r shows "no finite value". Perpetuities are drawn to 50 years plus a tail.

**Presets**:
- `6.4-timeline`: $100 × 4 years; no r on the slide, so r starts at 10% with the illustrative badge.
- `6.10-annuity`: $1000 × 5 @10% → expect $3,791.
- `6.5-bond`: coupon annuity 30 × 10 + simple 1000 @ year 10, r 2% → expect $1,089.83 (Slide 7.3 numbers).

**Explain**: `bar:t<n>`, `stat:sum`, `stat:shortcut`, `part:<i>`.

### `compounding-explorer`
**Steps**: s06-compounding.
**Learner**:
- **Forecast panel**: runs a hot growth rate for N years and discounts the terminal value back.
- **Frequency panel**: switches compounding frequency.

**Insight**:
- Long horizons magnify both growth and discounting (Slide 6.7).
- A stated rate isn't the effective rate (Slide 6.8).

**Props**: `panel: forecast|frequency`.
**Inputs**: `base` 1…10000; `g` 0–0.50; `years` 1–20; `r` 0–0.25; `statedRate` 0–0.30; `frequency: annual|semiannual|monthly|daily|continuous`.
**Math**: `base(1+g)^t`, `PV = FV/(1+r)^t`, `EAR = (1+r/m)^m − 1`, and `e^r − 1`.
**Presets**: `6.8-ear` (10%) → expect 10.00 / 10.25 / 10.47 / 10.5156 / 10.5171%.
**Explain**: `stat:ear`, `stat:terminal`, `stat:pv-terminal`.

---

## Lesson 7: Bonds

### `bond-pricer`
**Steps**: s07-risk-free-bond, s07-ytm, s07-convexity, s07-propositions, s07-default-spread, s07-bbb-bond.
**Learner**:
- Prices a bond from its yield, or flips it to solve for YTM from a price.
- Applies a ±rate shock.
- Compares maturities and coupons.
- Picks a rating and year to add a default spread.

**Insight**:
- A bond is worth more than par when the coupon is above the market rate.
- Convexity.
- Longer maturity or lower coupon means more sensitivity.
- A downgrade cuts the price with no change in market rates (Slides 7.3–7.11).

**Props**: `mode: price|ytm`, `panel: single|maturities|coupons`, `credit: off|on`.
**Inputs**: `face` (fixed at 1000); `coupon` 0–0.12; `maturity` 1–30; `rf` 0–0.10; `spread` 0–0.20 (manual); `rating` (Dataset `7.9-default-spreads` column, credit on); `spreadYear: 2015|2016|2017`; `price` 500–1500 (ytm mode); `shock` 0–0.03.
**Math**:
- `P = C·PV(A,n,y) + F/(1+y)^n` with `y = rf + spread`.
- YTM by bisection, then the current yield `C/P`.
- `%Δ` for ±shock.
- Comparison panels: maturities {1,5,10,30}, or coupons {0,1,2,3,4,5,6%}.
- The price-yield curve.

**Presets**:
- `7.3-treasury` {3%, 10y, 2%} → $1,089.83.
- `7.4-ytm` {price 1043.76} → YTM 2.50%, current yield 2.87%.
- `7.5-convexity` {2.5%, ±1%} → $958.41 / −8.18%, $1,138.33 / +9.06%.
- `7.10-bbb` {rf 2.5%, spread 1.75% manual} → $899.87. The tutor notes that the 2017 BBB spread in the 7.9 table is 1.60%; 1.75% matches 2015.

**Explain**: `stat:price`, `stat:ytm`, `stat:current-yield`, `stat:shock-up`, `stat:shock-down`, `bar:maturity-<n>`, `bar:coupon-<c>`, `rating:<r>`.

---

## Lesson 8: Equity

### `dcf-builder`
**Steps**: s08-con-ed-ddm, s08-dcf-determinants, s08-consistency, s12-currency-consistency.
**Learner**:
- Pulls the four DCF levers: cash flow, high growth, length of high growth, discount rate (Slide 8.10).
- Compares the equity and firm routes (Slide 8.11).
- Mixes inflation assumptions (Slide 12.4).

**Insight**:
- Which lever matters most.
- The terminal value dominates.
- The two routes agree only when the assumptions are consistent.
- Inflation must enter both the numerator and the denominator.

**Props**: `mode: stable|two-stage|routes|currency`. `stable` replaces `ddm-calc`.
**Inputs**: `cf0` 0…1000; `gHigh` −0.05–0.40; `nHigh` 0–10; `gStable` −0.02–0.05; `discountRate` 0.03–0.20.
- Routes mode adds: `fcff0`, `ke`, `kd`, `taxRate`, `debtRatio`, and `debtRatioInFCFE` (the assumed ratio; it defaults to `debtRatio` and can be pulled apart).
- Currency mode adds: `realGrowth`, `realRate`, `riskPremium`, `inflationInCF`, `inflationInRate`.

**Math**:
- Two-stage PV plus the terminal value `CF_{n+1}/(r − g)`, with the terminal value's share of the total.
- Routes, stable growth: `WACC = ke(1−d) + kd(1−t)d`; `V = FCFF₁/(WACC − g)`; `E_firm = (1−d)V`; `FCFE = FCFF − kd(1−t)D + gD`; `E_equity = FCFE₁/(ke − g)`. These are equal exactly when `debtRatioInFCFE = debtRatio`, and the gap is shown otherwise.
- Currency: `g = (1+real)(1+infCF) − 1`; `r = (1+realRate)(1+infRate)(1+prem) − 1`. The mismatch error is the value against the consistent case.

**Presets**:
- `8.5-con-ed-div` {stable, cf0 4.00, g 2%, r 8%} → $68.00.
- `8.6-con-ed-fcfe` {cf0 4.25} → $72.25. The tutor compares it with the $70 market price.

**Explain**: `lever:cf`, `lever:growth`, `lever:length`, `lever:rate`, `stat:terminal`, `stat:terminal-share`, `route:equity`, `route:firm`, `stat:gap`.

### `wacc-calc`
**Steps**: s08-firm-cash-and-wacc.
**Learner**: sets the debt ratio, tax rate and the two costs.
**Insight**: the cost of capital is a weighted blend, and debt is cheaper after tax (Slide 8.9).
**Inputs**: `ke` 0.03–0.20; `kd` 0.01–0.15; `taxRate` 0–0.40; `debtRatio` 0–0.9.
**Math**: `WACC = ke(1−d) + kd(1−t)d`, shown as a stacked weight bar and a WACC-vs-debt-ratio curve (holding ke and kd fixed, with an "illustrative: real ke/kd rise with debt" note).
**Explain**: `stat:wacc`, `bar:equity-weight`, `bar:debt-weight`, `stat:after-tax-kd`.

---

## Lesson 9: Options

### `payoff-diagram`
**Steps**: s09-payoffs.
**Learner**: drags the stock price at expiry and the strike, and switches between call and put.
**Insight**: the hockey stick: the loss is limited to the premium, and the upside is one-for-one beyond the strike (Slides 9.3, 9.5).
**Props**: `type: call|put` (long positions only).
**Inputs**: `strike` 1–200; `premium` 0–50; `priceAtExpiry` 0–300.
**Math**: net payoff `max(S−K,0) − prem` (call), `max(K−S,0) − prem` (put), plus the breakeven.
**Explain**: `point:current`, `point:breakeven`, `segment:floor`.

### `option-levers`
**Steps**: s09-determinants.
**Learner**: for each of six levers (S, σ, dividends, K, t, r), predicts up or down for calls and puts, then moves the lever (unscored check).
**Insight**: how each determinant moves calls and puts, and why variance helps both (Slide 9.6).
**Inputs**: `S`, `K` 1–200; `sigma` 0.05–1; `t` 0.1–5; `r` 0–0.10; `y` 0–0.10; `predictions {lever: {call: up|down, put: up|down}}`.
**Math**: dividend-adjusted Black-Scholes call and put (Slide 9.14). **The key is computed by the server** from the direction of each partial derivative, so the tutor never writes it.
**Explain**: `lever:<name>`, `stat:call`, `stat:put`.

### `binomial-tree`
**Steps**: s09-binomial.
**Learner**: clicks a node to see its replicating portfolio (Δ shares, B borrowing), and edits the tree's inputs.
**Insight**: an option's value is the value of a stock-plus-borrowing portfolio that replicates it, solved backwards (Slides 9.8–9.9).
**Inputs**: `S0` 1–200; `u` 1.01–2; `d` 0.3–0.99; `K` 1–200; `r` 0–0.20 (discrete, per period); `periods` 1–3; `type: call|put`; `selectedNode` (`t.i`).
**Math**: backward induction; each node solves `uS·Δ − (1+r)B = Cu` and `dS·Δ − (1+r)B = Cd`.
**Presets**: `9.9-two-period` {S 50, u 1.4, d 0.7, K 40, r 11%, 2 periods, call} → nodes 33.96 (Δ 1, B 36.04), 4.99 (Δ 0.4, B 9.01), root 19.42 (Δ 0.8278, B 21.61).
**Explain**: `node:<t.i>`.

### `black-scholes`
**Steps**: s09-black-scholes.
**Learner**: changes S, K, t, r, σ and y, and watches d1, d2, the shaded N(d) area, and the call and put values.
**Insight**: the replicating portfolio is hidden inside the formula (N(d1) shares, K·e^(−rt)·N(d2) borrowed); dividends; put-call parity (Slides 9.12–9.14).
**Inputs**: `S`, `K` 1–200; `t` 0.1–5; `r` 0–0.10; `sigma` 0.05–1; `y` 0–0.10.
**Math**: d1, d2, N(·) (a rational approximation, tested against the Slide 9.13 table values), call, put via parity, delta, borrowing.
**Presets**: none; the Slides give no worked example. Opens illustrative.
**Explain**: `stat:d1`, `stat:d2`, `area:Nd1`, `area:Nd2`, `stat:call`, `stat:put`, `stat:shares`, `stat:borrowing`.

---

## Lessons 10–12: Inflation, rates, currencies

### `chart-explorer`
**Steps**: s10-us-history, s10-equity-returns, s11-treasury-history, s11-central-banks, s11-recession-predictor, s12-inflation-and-rates, s12-forwards.
**Learner**: switches series on and off, toggles table/chart, hovers or selects rows and ranges, and switches between linked Datasets.
**Insight**: reading history from data rather than anecdote; derived spreads make hidden quantities visible.
**Props**: `datasets[]` (ids), `view: table|bar|line`, `derived[]` (named derivations).
**Inputs**: `activeDataset`, `series[]`, `selection {from,to}|row`, `view`.
**Math** (derivations):
- `breakeven-inflation = tbond − tips` (11.3).
- `fed-effect = tbond − intrinsic` (11.5 → Slide 11.7's definition).
- `real-gap = nominal − real` (10.8).
- `compound(100, series)`.
- `fwd-premium = fwd/spot − 1` (12.9).

**Datasets used**: `10.4-us-inflation-periods`, `10.8-us-equity-decades`, `10.9-hundred-dollars`, `11.2-treasury-rates` (**owner-transcribed**), `11.3-tips-vs-tbond` (≈), `11.5-intrinsic-rate`, `11.17-spread-gdp-correlations`, `12.2-riskfree-by-currency` (**owner-transcribed**), `11.14-term-spread-recessions` (**owner-transcribed**), `12.9-usd-eur-forwards`. Slide 11.16 has no Dataset; the 11.17 table covers its Step. `10.9-hundred-dollars` holds only the slide's two end values ($502,417.21 nominal, $33,953.22 real) and renders as a two-bar comparison.
**Explain**: `row:<key>`, `series:<id>`, `derived:<name>`.

### `real-nominal`
**Steps**: s10-real-nominal, s10-real-cash-flows, s11-fisher.
**Learner**:
- Converts nominal returns or growth to real ones and back.
- Deflates a cash flow forecast year by year.
- In Fisher mode, builds a nominal rate from real growth plus expected inflation, which can come out negative.

**Insight**:
- The shortcut breaks down at high inflation (Slide 10.7).
- Cash flows deflate by `(1+i)^t` (Slide 10.10).
- Nominal rate = real rate + expected inflation, so the nominal rate can be negative (Slide 11.4).

**Props**: `mode: return|growth|cashflows|fisher`.
**Inputs**: `nominal` −0.10–1.00; `inflation` −0.05–1.00; `real` −0.05–0.10; `cf0` 1…1000; `gNominal` −0.05–0.30; `years` 1–10.
**Math**: `real ≈ nominal − i` vs `(1+n)/(1+i) − 1`, with the gap. `CFreal_t = CFnom_t/(1+i)^t`. Fisher: nominal = real + i, overlaid on Dataset `11.5-intrinsic-rate` rows.
**Explain**: `stat:shortcut`, `stat:exact`, `stat:gap`, `bar:t<n>`, `row:<decade>`.

### `yield-curve`
**Steps**: s11-yield-curve, s11-inversion-blip.
**Learner**: scrubs through start-of-year curves from 2009 to 2018 and 12/4/2018, labels each one up, flat or inverted, and overlays any two.
**Insight**: reading the slope, the maturity premium, and spotting a partial inversion (Slides 11.9–11.12).
**Inputs**: `date` (Dataset row); `compareDate?`; `labels {date: up|flat|inverted}`.
**Math**: `10Y−3M` and `10Y−2Y` slopes, plus a list of every adjacent maturity pair where the longer rate < the shorter one. This flags the 12/4/2018 5Y blip, and also 1/2/09, where 30Y < 20Y. **Labels are not graded**: the tutor discusses them against the computed slopes.
**Datasets**: `11.10-yield-curves` (≈), `11.12-yield-curve-2018-12-04`.
**Explain**: `point:<date>.<maturity>`, `stat:slope-10y3m`, `stat:slope-10y2y`, `inversion:<pair>`.

### `fx-parity`
**Steps**: s12-currency-rate, s12-interest-rate-parity, s12-ppp.
**Learner**:
- Derives a currency's risk-free rate from inflation differentials.
- Projects exchange rates by interest rate parity (and compares them with forwards) or by PPP, extending the horizon.

**Insight**:
- Currency differences are inflation differences.
- Parity is an arbitrage condition.
- High-inflation currencies depreciate (Slides 12.3, 12.10–12.12).

**Props**: `mode: rate|irp|ppp`; `currencies[≤3]` (ppp).
**Inputs**: `usRate` −0.01–0.10; `inflUS` −0.02–0.10; `inflForeign[]` −0.02–0.50; `spot[]` 0.0001–10; `rateForeign` −0.01–0.40; `horizon` 1–10; `compounded` bool.
**Math**:
- `rate = usRate + Δinfl` (simple) vs `(1+us)(1+if)/(1+ius) − 1`.
- `XRF = XR·((1+r$)/(1+r€))^h`.
- `XRF = XR·((1+i$)/(1+iF))^h`.
- In irp mode, overlays Dataset `12.9-usd-eur-forwards`.

**Presets**:
- `12.3-egp` → 10.53%.
- `12.10-usd-eur` {1.1662, 2%, 1%} → $1.1777.
- `12.11-rupee` {0.013, 1%, 10%} → $0.0119 (y1), $0.0110 (y2).
- `12.12-three-currencies` {US 2%; Rs 6%, R$ 9%, CHF 0.5%} → expect the full 10-year Slide 12.12 table to 4 dp.

**Explain**: `stat:rate-simple`, `stat:rate-compounded`, `point:y<h>`, `series:<currency>`.

---

## Lesson Plan renames

| old (provisional) | new |
|---|---|
| `timeline-pv`, `annuity-calc` | `cash-flow-timeline` |
| `ddm-calc` | `dcf-builder` (preset `8.5-con-ed-div`) |
| `fisher-calc` | `real-nominal` (mode `fisher`) |

All other names are unchanged.
