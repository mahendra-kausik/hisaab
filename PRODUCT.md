# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Family and friends first: a small private group, not marketed to the public. Two kinds of user, both English-speaking and in India (INR only):

- **Individuals** who record their own expenses and income by hand, mostly on a laptop or desktop, and want a clear month-end picture.
- **Small informal business owners.** The first one runs a real-estate business. They need to know who was paid, who owes what, how much is still pending, and by when, without using accounting software. Today they keep this in a notebook and on WhatsApp.

## Product Purpose

Hisaab is a manual money tracker with a people-and-dues ledger built in. It covers expenses, income, transfers, accounts, categories, budgets, recurring entries and a monthly report, plus parties, projects, dues, part payments and reminders. Success means real people keep using it week after week, the dues ledger replaces the business user's notebook and WhatsApp tracking, and report numbers always reconcile exactly with the transactions.

## Positioning

Personal spending and a who-owes-whom ledger live in one place, in plain words with no accounting jargon. A party's page shows its whole history and net balance ("They owe you ₹X"). Lending is one step (an expense plus a receivable due). Part payments update the outstanding amount on their own.

## Operating Context

- Desktop first: designed at 1280px with a left sidebar. On phones it has a bottom tab bar and can be installed as a PWA. Online only.
- Keyboard-first quick add from any page: `N`, amount, category, Enter.
- Each workspace is `personal` or `business`. Users switch between them. Sharing a workspace is not in the UI.
- Each user picks a period start day (e.g. the 25th, for someone paid on the 25th). Reports follow it.
- A daily dues email digest goes to the user. Reminders never go to parties.
- The per-party PDF statement is the one thing outsiders see. The user downloads it and shares it themselves.
- Exports: CSV (filtered transactions) and Excel (whole workspace).

## Capabilities and Constraints

- Full feature list and scope: `context/project-overview.md`. UI conventions: `context/ui-context.md`.
- Money is stored as integer paise. Amounts use Indian grouping (₹1,23,456). Compact amounts (₹1.2L, ₹3.4Cr) are cut off, never rounded up.
- Categories are for expenses only. Income has no categories.
- Not in scope yet: automatic import, AI features, native apps, tax/GST/invoices, multi-currency, messaging parties, offline mode, interest on dues, languages other than English.
- Roadmap: import (Phase 2), mobile apps (Phase 2.5), AI insights (Phase 3; numbers are always computed by code, never by an LLM).

## Brand Commitments

- Name: **Hisaab** (final).
- Voice: plain, short English. No slang and no accounting jargon. Use the user's own words: "They owe you", "You owe", "Settled up".
- Existing asset: the app icon `apps/web/app/icon.svg`.

## Evidence on Hand

- A live, deployed app (since 30 Nov 2026) used by a small private group.
- There are no testimonials, user counts, press, pricing or business claims. Do not make any up.

## Product Principles

1. **The numbers are always right.** Totals reconcile exactly, and summaries never overstate.
2. **Recording is fast.** Ask for as few fields as possible and fill in sensible defaults. Adding an expense should take seconds.
3. **Plain words over accounting terms.**
4. **The ledger stays private.** Nothing reaches a party unless the user chooses to share it.
5. **Desktop comes first, and the phone never breaks.**

## Accessibility & Inclusion

WCAG AA text contrast in light and dark modes. Colour is never the only signal (amounts carry a sign or label; due states carry a text badge). Click and tap targets are at least 44px. Every primary flow works from the keyboard, with visible focus rings. Body text is never smaller than 14px. No horizontal overflow at 360px.
