# Interaction Governance Document – Plataforma Centralizada para Retas de Fútbol

---

## 1. Product Interaction Context

### 1.1 Product Summary

Digital platform (mobile + web) that centralizes organization, payments, live gameplay control, statistics, and match history for amateur football sessions (“retas”).

Its primary objective is to reduce organizer operational load by at least 70% while increasing transparency, fairness, and coordination in physically demanding environments.

Payments are executed externally via QR code using each player’s own banking application. The platform records and manages payment status but does not process funds directly (MVP scope).

---

### 1.2 Target Users

**Primary Users**

* Recurrent players (16–40 years old)
* Participate 1–3 times per week
* High smartphone dependency
* Moderate to high digital fluency
* Expect fast interaction with minimal friction

**Secondary Users**

* Organizers
* Captains
* Session administrators

**Digital Literacy Level**

* Comfortable with mobile apps
* Accustomed to WhatsApp coordination
* Low tolerance for complex setup flows

**Risk Sensitivity**

* Medium domain risk (money + competitive outcomes)
* High social friction sensitivity
* Low tolerance for being incorrectly marked as unpaid

**Behavioral & Physiological Traits**

* Outdoor usage (sunlight, glare)
* Physically fatigued during live play
* Sweaty hands (reduced touch precision)
* Divided attention
* One-handed interaction

Live gameplay is treated as a **reduced-precision interaction state**.

---

### 1.3 Environment of Use

**Platforms**

* Mobile (primary)
* Web (secondary / administrative)

**Physical Context**

* Outdoor sports fields
* Variable lighting
* Intermittent connectivity
* High distraction
* Physical exertion

**Device Constraints**

* One-handed use
* Reduced fine motor accuracy
* Screen sensitivity affected by sweat

---

### 1.4 Risk Classification

**Medium (Domain) / High (Live Motor Interaction)**

* Financial status visibility and public rankings → medium domain risk.
* Live score interaction under fatigue → high motor error risk.
* Payment confirmation ambiguity → social conflict risk.

---

### 1.5 Business Priorities Impacting Interaction

* Reduce organizer effort by 70%
* Increase session retention
* Ensure payment completion
* Prevent disputes
* Maintain competitive fairness
* Automate safely without opacity

---

# 2. HCI Guidelines

---

## 2.1 Interaction Philosophy

**Glanceable. Forgiving. Transparent. Responsibility-Bounded.**

The system must:

* Prioritize clarity during gameplay.
* Assume degraded motor precision in live mode.
* Clearly separate financial responsibility boundaries.
* Automate repetitive tasks while preserving human verification where needed.

Live mode is treated as a **high motor-variance environment**.
Payment handling is treated as a **shared-responsibility system**.

---

## 2.2 Applied Cognitive & Physiological Foundations

**Reduced Fine Motor Control**
Sweat and fatigue reduce tap accuracy.

**Attention Fragmentation**
Players interact in short bursts.

**Working Memory Limits**
Rules, payment status, and rotation must remain visible.

**Social Accountability Bias**
Ambiguity in payment or score increases conflict.

**Responsibility Clarity**
Users must understand whether the platform has confirmed a payment or merely recorded a declaration.

---

## 2.3 Interaction Rules (Actionable & Auditable)

### Global Rules

* Frequent actions require ≤ 2 taps.
* Irreversible actions require confirmation.
* Automation must expose logic.
* Offline actions queue and reconcile safely.

### Live Mode Rules (Motor-Risk Mitigation)

* Interactive targets ≥ 56px height.
* Score buttons ≥ 20% horizontal width each.
* No gesture-only scoring.
* No long-press for core actions.
* Reset controls spatially separated from scoring.
* No destructive controls on main live surface.
* Maximum 5 actionable elements visible.
* High-contrast large typography for timer and score.
* Touch padding ≥ 8px beyond visible boundaries.

### Payment Responsibility Rules

* Platform must explicitly state: "Payment executed externally via your bank."
* Payment status must distinguish:

  * Pending
  * Marked as Paid (Unverified)
  * Confirmed by Organizer
* System must never imply funds have been received unless verified.
* Organizer confirmation required for status "Confirmed."
* All payment state changes logged with timestamp and actor.

### Attendance Voting Rules

* **Yes** and **No** are the primary responses.
* **Maybe** requires a written reason (e.g., "depends on work", "might be late").
* Vote reasons visible to organizer for planning purposes.
* Voting connected to weather information for informed decisions.

---

## 2.4 Error Prevention & Recovery Model

### Match & Score

* 1-minute undo for score changes.
* Double confirmation for reset.
* Cannot finalize match while timer active.
* Score decrement protected via undo buffer.
* Conflict resolution banner for server mismatch.

### Payment (External QR Model – MVP)

#### Responsibility Boundary

* Platform does not process funds.
* Platform records payment declarations and confirmations.
* QR opens external banking app.

#### Prevention

* Clear instruction before QR: “Complete payment in your banking app.”
* After returning to app, user must explicitly tap “I have paid.”
* Status becomes: “Marked as Paid (Unverified).”

#### Confirmation Logic

* Organizer must confirm payment manually.
* Only organizer can move status to “Confirmed.”
* Confirmation requires explicit tap.
* No automatic confirmation in MVP.

#### Recovery & Dispute

* Payment dispute flag visible to all participants.
* Organizer can revert confirmation.
* All changes logged in audit trail.
* No deletion of payment history — only state transitions.

#### Escalation

* If dispute flagged, match closure requires resolution acknowledgment.

---

## 2.5 Cognitive & Motor Load Management

### Lifecycle Segmentation

1. Upcoming
2. Live
3. Completed

### Live Density Constraint

Live screen limited to:

* Timer
* Score
* Teams
* Optional quick event buttons

Hidden:

* Payment management
* Rankings
* Configuration

### Payment Clarity Strategy

* Payment state visible in Upcoming.
* During Live, payment indicators minimized but accessible.
* After match, payment reconciliation screen available.

---

## 2.6 Feedback & State Visibility

### Live Feedback

* Score animation ≤ 200ms.
* No decorative motion.
* Immediate visual update.

### Payment Feedback

* After QR return → clear state message.
* Organizer confirmation → explicit status change notification.
* No ambiguous success messages.

### Latency Handling

* Optimistic UI for score.
* Payment state changes require server confirmation before visual update to “Confirmed.”

---

## 2.7 Accessibility & Inclusive Interaction

* WCAG AA minimum.
* 56px minimum in Live Mode.
* 44px minimum elsewhere.
* High contrast live theme.
* No color-only status indicators.
* Numeric alternatives for score.
* Screen reader labels for:

  * Payment state
  * Score
  * Timer

---

## 2.8 HCI Evaluation Metrics

### Motor Precision

* Accidental score corrections < 3%.
* Reset errors < 1 per 50 matches.

### Payment Trust Metrics

* Payment dispute rate < 5%.
* False “Confirmed” reports = 0 tolerance.
* Organizer confirmation completion ≥ 95% before match start.

### Operational Efficiency

* Organizer step reduction ≥ 70%.
* Attendance + payment < 90 seconds average.

Usability testing required if:

* Disputes increase.
* Undo rate spikes.
* Payment confusion reports exceed threshold.

---

# 3. Design Principles

---

## 1. Design for Reduced Precision States

Live interaction must assume degraded motor accuracy.

**Implication:** Large targets, forgiving input, no fine gestures.
**Rationale:** Prevent errors during fatigue.

---

## 2. Responsibility Transparency

Users must understand whether the system has verified a payment or merely recorded a declaration.

**Implication:** Explicit status distinctions.
**Rationale:** Prevent financial disputes.

---

## 3. Real-Time Clarity Over Feature Density

Timer and score dominate live UI.

**Implication:** No advanced UI during gameplay.
**Rationale:** Protect attention bandwidth.

---

## 4. Collective Transparency Prevents Conflict

Financial and competitive states must be auditable.

**Implication:** Shared payment and match history visibility.
**Rationale:** Reduces social friction.

---

## 5. Automation with Visible Logic

Automated actions must show reasoning and allow override.

**Implication:** Matchmaking displays balancing criteria.
**Rationale:** Maintain fairness perception.

---

## 6. Organizer Burden Minimization

Recurring tasks default to automation with oversight.

**Implication:** Recurring session templates.
**Rationale:** Achieve 70% reduction goal.

---

## 7. Error Containment Under Emotional Stress

Competitive tension increases impulsive mistakes.

**Implication:** Undo buffers and confirmation gates.
**Rationale:** Prevent escalation.

---

# 4. Design System Interaction Rules

---

## 4.1 Component-Level Rules

### Buttons

* Live: ≥ 56px height.
* Score buttons ≥ 20% width.
* No icon-only primary controls in Live.
* Destructive buttons require confirmation and separation.

### Forms & Validation

* Inline validation.
* Currency-constrained payment fields.
* Default recurring values.

### Payment Components

* QR view must include explanatory text.
* “I have paid” button clearly labeled.
* Status badges must include text + icon.
* “Confirmed” state visually distinct from “Marked as Paid.”

### Modals

* Only for irreversible actions.
* Consequence clearly stated.
* Cancel equally prominent.

### Navigation

* Bottom nav: Upcoming / Live / History / Profile.
* Live accessible in one tap.

### Data Display

* Score largest element in Live.
* Timer always visible.
* Bold, high-contrast typography.

---

## 4.2 Behavioral Standards

* Reset → double confirmation.
* Score decrement → undo buffer.
* Payment confirmation → organizer-only.
* Payment state transitions logged.
* Cannot delete payment records — only update state.

---

## 4.3 Motion & Microinteraction Standards

* Score animation ≤ 200ms.
* No decorative motion in Live.
* Payment confirmation animation distinct.
* Motion communicates state change only.

---

## 4.4 Consistency Enforcement Model

* Shared match state machine across platforms.
* Unified payment state logic.
* Centralized Live Mode component library.
* Regression tests for:

  * Score updates
  * Timer transitions
  * Payment state transitions
  * Undo logic
  * Organizer confirmation workflow

No feature may imply payment verification without confirmation authority logic.

---

# 5. AI & Automation Context Layer

AI systems must:

* Respect reduced-precision interaction constraints.
* Never auto-confirm financial transactions in MVP.
* Clearly distinguish:

  * “User Declared Paid”
  * “Organizer Confirmed”
* Log all automated actions.
* Display matchmaking reasoning.
* Allow organizer override before finalization.
* Never modify historical financial data automatically.
* Avoid increasing live cognitive or motor load.

Automation must reduce effort without creating financial ambiguity or physical usability risk.