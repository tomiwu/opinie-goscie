# ADR 0004: Public review links for every score (config flag)

Status: accepted by Tomasz (grill round 2). Date: 2026-12-05.

## Context
Google forbids review gating. EU Omnibus / UOKiK see selective review collection as a risk.

## Decision
- 5 and 4 stars: big Google / Facebook choice.
- 1-3 stars: the private form first, then a small Google / Facebook link when
  `showPublicLinksAfterLowScore` is true. Default `true`. Tomasz accepts the risk if he sets it to false.
- Review URLs are config (`googleReviewUrl`, `facebookReviewUrl`). Placeholders until Tomasz gives the
  real URLs (O6).
