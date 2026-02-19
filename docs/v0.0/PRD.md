# 📄 PRODUCT REQUIREMENTS DOCUMENT

## Project: Centralized Platform for Soccer Pickup Games

**Version:** 0.0
**Date:** 2026
**Author:** [[Christian Camacho]]

---

## 1. Product Vision

### 1.1 Problem

Organizing pickup soccer games currently depends on:

* WhatsApp groups
* Collective memory
* Manual payments
* Verbal agreements
* Informal records

This creates:

* Wasted time
* Confusion
* Disorganization
* Organizer overload

---

### 1.2 Solution

A digital platform (mobile + web) that centralizes:

* Organization
* Payments
* Gameplay
* Statistics
* History

Automating processes and reducing friction.

---

### 1.3 Main Goal

Reduce the organizer's operational burden by at least 70%.

---

## 2. Target Users

### 2.1 Primary User

* Regular players (16–40 years old)
* Play 1–3 times per week
* All use smartphones

### 2.2 Secondary User

* Organizers
* Captains
* Administrators

---

## 3. Design Principles (HCI)

### 3.1 Cognitive Load Reduction

* Maximum 3 interactions per frequent task
* Use of defaults
* Progressive automation

### 3.2 System Visibility

Always display:

* Match status
* Payments
* Turns
* Time
* Teams

---

### 3.3 Error Prevention

* Collective confirmation
* Editable history
* Cross-validation

---

### 3.4 Recognition Over Memory

* Visible rules
* Accessible data
* Permanent context

---

## 4. Use Cases

### 4.1 Before the Match

* View weather
* Vote on attendance
* Confirm field
* Make payment
* Receive reminders

### 4.2 During the Match

* Start timer
* Show scoreboard
* Record events
* Auto matchmaking
* Rotation control

### 4.3 After the Match

* View statistics
* Upload video links
* Check rankings
* Receive summary

---

## 5. User Journey

### 5.1 Player

1. Receives invitation
2. Confirms attendance
3. Makes payment
4. Arrives at field
5. Plays
6. Checks results

### 5.2 Organizer

1. Schedules session
2. Posts payment details
3. Oversees game
4. Participates

---

## 6. Features

---

### 6.1 Organization

* Automatic scheduling
* Attendance voting (Yes/No, Maybe with written reason)
* Field management
* Weather forecast
* Invitations

---

### 6.2 Payments

* Private account visible only to participants
* Confirmation
* History
* Pending/paid status

---

### 6.3 Gameplay

* Shared timer
* Real-time scoreboard
* Integrated rules
* Foul recording
* Shot recording

---

### 6.4 Matchmaking

* Automatic teams
* Level balancing
* Smart rotation
* Fatigue management

---

### 6.5 Statistics

* Overall ranking
* MVP
* Goals
* Assists

---

### 6.6 Multimedia (Next Phase)

* External link recording (YouTube)
* Association with matches
* Functionality for next product phase

---

### 6.7 Seasons

Flexible system for grouping matches and generating statistics:

* **Configurable name**: Q1, Q2, Semester, Custom
* **Flexible duration**: Quarterly, monthly, or group-defined
* **Season statistics**: Rankings, MVP, top scorers
* The season system can be refined later based on group preferences

---

### 6.8 Automation

* Reminders
* Automatic reports
* Recurring scheduling
* Automatic organizer mode

---

## 7. Game Rules

* Duration: 5 minutes
* Tie: both teams stay out
* Goal: scorer remains
* Two goals: immediate end
* Collective validation
* Undo score: 1 minute window to correct human errors
* Pause/Resume: Organizer can pause and resume the match

---

## 8. Technical Requirements

### 8.1 Architecture

* Backend: REST/GraphQL central API
* Auth: JWT/OAuth
* DB: PostgreSQL
* Cache: Redis

### 8.2 Frontend

* Mobile: React Native
* Web: React / Next.js

### 8.3 Integrations

* Weather API
* Payments
* Google Maps
* YouTube

---

## 9. Data Model

### 9.1 Main Entities

* User
* Match
* Team
* Event
* Payment
* Field
* Video
* Season

---

## 10. Security & Privacy

* Payment encryption
* Access control
* Roles
* Data protection

---

## 11. MVP (Initial Version)

### Includes

* User registration
* Scheduling
* Timer
* Scoreboard
* Attendance voting (Yes/No, Maybe with reason)
* Payments
* Basic rankings

### Excludes

* Advanced AI
* Marketplace
* Automatic moderation

---

## 12. Success Metrics

* Monthly retention
* % automation
* Active users
* Time saved
* Registered matches

---

## 13. Roadmap

### Phase 1 (0–3 months)

* MVP
* Closed beta

### Phase 2 (3–6 months)

* Automation
* Advanced matchmaking

### Phase 3 (6–12 months)

* Predictive AI
* Scaling

---

## 14. PRD Governance

* Semantic versioning
* Change log
* Monthly review

---

## 15. Instructions for AI

This document is the main product source.

Rules:

1. Do not contradict this PRD.
2. Prioritize HCI.
3. Minimize friction.
4. Respect game rules.
5. Maintain centralization.
6. Propose aligned improvements.

---

# ✅ Base Prompt for Using with AI

Save this prompt:

> Use the attached PRD as main context.
> Do not remove existing functionality.
> If proposing changes, clearly indicate them.
> Prioritize cognitive load reduction.
> Maintain compatibility with the MVP.
