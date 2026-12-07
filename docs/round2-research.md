# Round 2 proposal — first-screen UI, area ratings, public-review rule

Status: research and proposal only (7 December 2026, 11:05 Europe/Warsaw).
This step does not change product code, does not open GitHub issues, and does not start the loop.

Live page: https://tomiwu.github.io/opinie-goscie/?place=reception
Language of this file: English, ASD-STE100 Simplified Technical English.

## A. Research

Hotel QR and guest-survey tools usually start with one overall score. Then they ask short department (area) ratings. They keep on-site flows short. They put personal data late. Many review-marketing tools use a score threshold to send happy guests to Google. That pattern is review gating. Google forbids it. The FTC warns about it.

### How other systems structure the flow

**TrustYou.** The overall score is mandatory. Detailed ratings of parts of the stay are a separate block. The scale is 5-point or 10-point. Properties can collect feedback with a QR code. On-site scores are often higher than post-stay scores. Some clients collect up to four times more in-stay feedback than post-stay feedback.

- https://trustyou-classic.zendesk.com/hc/en-us/articles/26271743003165-Collect-feedback-from-your-guests
- https://trustyou-classic.zendesk.com/hc/en-us/articles/26271268885789-Customize-the-survey-Survey-Settings
- https://www.trustyou.com/blog/insights/burning-questions-from-hoteliers-answered-all-about-the-guest-experience/
- https://www.trustyou.com/blog/insights/how-to-use-onsite-survey-to-ensure-a-happy-guest/

**ReviewPro / Shiji Guest Surveys.** Start with an overall stay rating. Do not calculate that overall score as an average of department scores. Then ask department ratings. Use question logic after a low score. Keep the survey short. Do not repeat fields that the property-management system already has. Show a department only when the property has that amenity (for example, spa). HD Hotels raised conversion from 30.8% to 35.7% after shorter, clearer, department-ordered questions.

- https://insights.shijigroup.com/hotel-guest-survey-questions/
- https://insights.shijigroup.com/15-guest-satisfaction-survey-terms-demystified/
- https://insights.shijigroup.com/how-hd-hotels-optimized-guest-surveys-to-boost-conversion-tripadvisor-reviews/
- https://docs.shijigroup.com/bundle/guestsurveys_surveystructure/page/An-introduction-to-outlets.html

**Customer Alliance.** A during-stay pulse is one 1–5 rating, a follow-up after a low score, and contact data for recovery. A service-specific QR (restaurant or spa) should stay at one rating plus a comment. A post-stay survey can have about 7–10 questions. Tell the guest the length. You can also collect CSAT by department.

- https://www.customer-alliance.com/en/articles/guest-satisfaction-survey
- https://www.customer-alliance.com/en/products/guest-surveys

**GuestRevu.** A normal response rate is about 18–22%. The useful range is 1–3 pages and 5–7 questions per page. Page load matters more than the raw question count.

- https://blog.guestrevu.com/new-research-reveals-the-secret-to-an-engaging-guest-satisfaction-survey
- https://www.guestrevu.com/guest-feedback-surveys

**Revinate.** Prefer no more than about 20–25 questions. Use mainly 1–5 scales or yes/no. Keep 1–2 optional comments. Include a problem-resolution path. Completion is often about 14–18%.

- https://www.revinate.com/blog/survey-best-practices-101-ultimate-guide-creating-ideal-survey-experience/

**Medallia (hotel).** Typical design: overall satisfaction (OSAT) first, then attribute or key-driver ratings for areas such as restaurant or spa. For more than one outlet, use sub-records so each outlet stays linked in reports. Marriott Guest Voice follows a similar overall-then-attribute idea. Public Medallia pages give less detail than the vendors above.

- https://medallia.portal.heretto.com/en/medallia-experience-cloud/administration/plan-an-implementation/implement-surveys
- https://medallia.portal.heretto.com/en/medallia-experience-cloud/feedback/advanced-feedback-management/surveys/sub-records
- https://xchange.medallia.com/marketplace/productlisting/detail/01i00000000002h00dN
- https://hoteltechreport.com/news/guest-voice-marriott

**Grade.us, Birdeye, Podium (review funnels).** Grade.us documents a classic review funnel: a private score, then a threshold, then a public site or a private form. Birdeye states that it is against review gating (terms §5). Podium describes Google policy and often uses a direct review link. These products are review-generation tools, not full hotel operational surveys.

- https://help.grade.us/s/article/review-funnel
- https://birdeye.com/blog/google-birdeye-against-review-gating/
- https://www.podium.com/article/review-gating

### First screen, area ratings, room and contact, steps

| Topic | Common practice | What this means for us |
| --- | --- | --- |
| First screen | One overall question, brand, language. A short line about length. | Keep the first tap on overall stars. Add a short lead line. Do not put six area rows on screen 1. |
| Area ratings | After the overall score, a short list of departments. Skip unused amenities. | After an overall score below 5, open a new screen of area stars. Let the guest skip an unused area. |
| Room number | Useful for recovery. Not the first tap. | Put an optional room field on screen 1, below the stars, so staff can act if the guest stops. |
| Contact | Personal data belongs late. Consent needs attention. | Keep optional contact and consent after the area ratings, not on screen 1. |
| Number of steps | 1–3 pages. On-site QR stays very short. | Screen 1: overall + optional room. Screen 2 (only if overall is below 5): area stars + optional details. Then thanks, with a public-review invitation. |
| Thresholds in review tools | Many funnels invite Google only after a high score (often 4 or 5). | This is review gating. See the rules below. Do not copy this as the default. |

### Completion-rate tips

- Keep the survey short. SurveyMonkey found that drop-off rises with each added question, and the sharpest rise is in the first 15 questions: https://www.surveymonkey.com/curiosity/survey_questions_and_completion_rates/
- Qualtrics advises that you prevent drop-off with a short, clear path: https://www.qualtrics.com/articles/strategy-research/4-tips-for-preventing-drop-offs-in-surveys/
- GuestRevu: 1–3 pages, 5–7 questions per page.
- Customer Alliance: tell the guest the length. A service QR must stay very short.
- Put personal data at the end. Put the first easy action first.
- Use skip logic for unused areas (spa, restaurant, events).
- Do not add a required field in front of the first star tap.

### Review-gating rules

**Google Maps User Generated Content policy.** Merchants must not “Discourage or prohibit negative reviews, or selectively solicit positive reviews from customers.” Merchants may solicit genuine reviews without an incentive and without an attempt to influence the rating or the content.

- https://support.google.com/contributionpolicy/answer/7400114?hl=en

**FTC (United States).** The Consumer Reviews and Testimonials Rule took effect on 21 October 2024 (https://www.federalregister.gov/documents/2024/08/22/2024-18519/trade-regulation-rule-on-the-use-of-consumer-reviews-and-testimonials). Review gating is not itself listed in §465.4 of that rule. The practice can still violate FTC Act §5. Endorsement Guides, 16 CFR 255.2(d) and Example 11: if you invite only very positive raters to post on third-party sites and only thank the rest, the practice may be unfair or deceptive when the posted reviews become substantially more positive. If you invite all recent purchasers, the solicitation is not unfair or deceptive, even if you hope for positive reviews.

- https://www.ecfr.gov/current/title-16/section-255.2

**EU Omnibus / UOKiK.** Selective collection of public reviews can also create a risk under EU Omnibus rules (Tomasz said to ignore this for now; the risk still exists).

The live product already has a gating-shaped path: Google and Facebook are the main next step after 5 or 4 stars, and low scores get only a small optional link behind `showPublicLinksAfterLowScore`.

## B. Live first-screen screenshots (logo problem)

The current logo is dark ink (`#1f1a14`) on a cream (`--paper`) rounded plate. The plate sits on a dark night (`--night`, `#0e1a22`) header. The plate looks like a sticker. The contrast is too strong. The body below the header is almost empty: only a test-mode badge and five star buttons.

Fresh shots of the live first screen (English, `?place=reception`), 7 December 2026:

- `/workspace/opinie-goscie-notes/screens/round2/01-first-screen-mobile-en.png` (390×844, device scale 2)
- `/workspace/opinie-goscie-notes/screens/round2/02-first-screen-desktop-en.png` (1280×800)
- `/workspace/opinie-goscie-notes/screens/round2/03-logo-detail-mobile.png` (logo plate crop)

## C. Proposal

### First-screen content and layout

Keep the first screen focused on the overall score. Fill the empty space a little, but do not add a second rating block here.

- Move the logo onto the light paper background. Remove the cream plate and the dark night header (see logo treatment).
- Keep the language switch in the top right.
- Show the place as a small chip (Reception or Restaurant).
- Keep the heading “How was your stay?” (and the current translations).
- Add one short lead line, for example: “Your feedback helps us improve. This takes less than one minute.”
- Keep the five overall stars as the first action.
- Add an optional room-number field below the stars (see optional fields).
- Keep the test-mode badge only while the endpoint is empty. Keep it small.
- Keep the data-protection link in the footer.

A 5-star overall score skips the area screen and goes to the thanks and public-review step (this matches Tomasz: the new screen opens after a score below 5).

### Logo treatment

Recommended default: do not add a new logo file now. Put the current logo on the paper background, with no cream plate and no night band. The ink logo already matches the paper. This lowers contrast and lets the mark sit in the page.

Alternatives, if Tomasz wants to keep a dark header:

- A light or transparent logo variant on the night band (the hotel must supply that file).
- A smaller logo, or a softer plate (`color-mix` of paper and night). Do not use a blend mode as the first choice; it can look dirty and can fail contrast checks.

Validate later (not in this step) with unit or component tests, end-to-end tests, and screenshots at 390×844 and desktop.

### Category list (maximum about 6)

The inn has about 70 rooms, a restaurant, a spa, a ballroom and conference rooms. Places in config today: `reception` and `restaurant` only. Do not invent a wedding place in this change.

Let the guest skip any area that they did not use (leave the stars empty). Do not require all six scores.

Recommended default for `?place=reception` and for an unknown place (stay-wide, 6 items):

1. Room
2. Cleanliness
3. Restaurant
4. Staff
5. Spa
6. Noise

Recommended default for `?place=restaurant` (4 items; reuse the same ids; change only the labels if needed):

1. Restaurant (label can read “Food and drink”)
2. Staff (label can read “Service”)
3. Cleanliness
4. Noise (label can read “Atmosphere”)

Do not show Room or Spa on the restaurant QR. Add ballroom or conference later, when that place exists in config.

Replace the current checkbox list (`categories[]`) with per-area star scores.

### Decision rule after the area ratings

Two options:

1. **Recommended default (safer under Google and FTC Example 11).** After the guest completes screen 1 (and screen 2 when the overall score is below 5), show the same Google and Facebook invitation to every guest, at the same size and in the same place. Use the area scores for the dashboard and for recovery, not as a public-review gate. If any rated area is 1–3, also show the optional contact and consent field so the hotel can follow up.

2. **Alternative (closer to what Tomasz asked, and closer to the current 4-star vs 1–3 split).** Invite the guest to Google or Facebook when every *rated* area is 4 or 5 (ignore skipped areas). If any rated area is 1–3, stay on the private thanks path. Keep the current flag `showPublicLinksAfterLowScore` for a small optional link. This is review gating. Google forbids selective solicitation of positive reviews. The FTC may treat it as unfair when public reviews become substantially more positive.

Ask Tomasz to pick one. The recommended default is option 1.

### Where optional fields go

Tomasz asked if room number and similar fields can go on the first screen. This is ambiguous. Recommendation:

- Put **optional room number** on the first screen, below the stars. It is short. It helps staff even if the guest leaves after the first screen. It does not sit in front of the first tap.
- Keep **optional contact and consent** off the first screen. Show them after the area ratings (or on the thanks screen) when recovery is useful, and always with consent.
- Put the **optional details** box on the area-ratings screen, not on screen 1.

### Dashboard and CSV data model

Keep `stars` as the overall score. Do not replace it with an average of area scores (ReviewPro / Shiji guidance).

Add `categoryScores`: a map of category id to a 1–5 score, only for areas the guest rated. Example: `{ "room": 4, "cleanliness": 4, "restaurant": 3, "staff": 5, "noise": 3 }`. A skipped area (spa in this example) has no key.

Stop writing the old checkbox array `categories[]` for new answers (or derive it only for a short compatibility period, then drop it).

Keep `room`, `details`, `contact`, `contactConsent`, `publicChoice`, `place`, language and time.

Dashboard and CSV: one column for overall stars, then one column per category id (empty when skipped), then room, details, contact (if consent is true), public choice, place, time. Filters can later use a low area score (for example restaurant ≤ 3).

### Mockups

Cheap HTML and Playwright PNG sketches (English). They are not the live page.

- `/workspace/opinie-goscie-notes/round2/mock-01-first-screen.html`
- `/workspace/opinie-goscie-notes/round2/mock-01-first-screen-390x844.png`
- `/workspace/opinie-goscie-notes/round2/mock-01-first-screen-desktop.png`
- `/workspace/opinie-goscie-notes/round2/mock-02-area-ratings.html`
- `/workspace/opinie-goscie-notes/round2/mock-02-area-ratings-390x844.png`
- `/workspace/opinie-goscie-notes/round2/mock-03-public-invite.html`
- `/workspace/opinie-goscie-notes/round2/mock-03-public-invite-390x844.png`
- `/workspace/opinie-goscie-notes/round2/mock.css`

The first mock shows the logo on paper, a short lead line, and the optional room field. The second mock shows six area rows (spa left empty). The third mock shows the same public invitation for every guest (recommended rule).

## Open questions for Tomasz (maximum 4)

Each question has a recommended default.

1. **Public-review rule after the area ratings.** Do we show the same Google and Facebook invitation to every guest who finishes the form? **Default: yes** (option 1 above). Alternative: invite only when every rated area is 4 or 5.

2. **Category list and `?place=`.** Do we use the six stay-wide areas for reception, and the four restaurant areas for the restaurant QR? **Default: yes**, as listed above. We can rename labels (for example “Food and drink”) without new ids.

3. **Optional fields.** Do we put only the room number on the first screen, and keep contact plus consent until after the ratings? **Default: yes.**

4. **Logo.** Do we move the current logo onto the paper background and remove the cream plate and the night header? **Default: yes.** Alternative: the hotel supplies a light logo for a dark header.

## D. Draft GitHub issues (do not create yet)

Write each issue in English. Acceptance criteria must include CRAP < 6, end-to-end coverage, and screenshot validation where the UI changes. Do not start the loop until Tomasz approves.

### 1. Soften the first-screen logo and fill the empty first screen

The logo must sit on the paper background, with no cream plate on the night header (unless Tomasz picks the light-logo alternative). Add the short lead line and the place chip. The first action stays the overall stars.

Acceptance: CRAP < 6. End-to-end tests for the first screen still pass in PL and EN. New or updated screenshots at 390×844 and desktop show the logo on paper and no high-contrast cream plate on a dark header. Contrast of text and controls still meets the current rule.

### 2. Put the optional room number on the first screen

The room field is optional, with the same validation as today. It sits below the overall stars. Contact and consent do not move to the first screen.

Acceptance: CRAP < 6. End-to-end: a guest can submit without a room number; a valid room number is stored; contact is not on screen 1. Screenshot of the first screen includes the room field.

### 3. Add an area star-rating screen when the overall score is below 5

When overall stars are 1–4, open a new screen with the category list (issue 6 can add place variants). Each area uses the same star control as the first screen. The guest may skip an unused area. A 5-star overall score skips this screen. Optional details live on this screen. Replace checkbox categories with `categoryScores`.

Acceptance: CRAP < 6. End-to-end: 5 stars does not open the area screen; 4 stars and 2 stars do; a skipped area is absent from the payload; a rated area stores a 1–5 score. Screenshots of the area screen at 390×844.

### 4. Apply the public-review invitation rule after the ratings

Implement the rule Tomasz picks in open question 1 (recommended: the same invitation for every guest who finishes). Keep a config flag if he picks the alternative threshold. If any rated area is 1–3, show optional contact and consent for recovery.

Acceptance: CRAP < 6. End-to-end covers a 5-star path and a below-5 path that went through area ratings. Tests cover the chosen rule (and the flag, if any). Screenshot of the thanks / invitation screen.

### 5. Extend the dashboard and the CSV with per-area scores

Store `categoryScores`. Show overall stars and one column per category. A skipped area is empty. Do not replace overall stars with an average.

Acceptance: CRAP < 6. Unit tests for read and write of the new field. Dashboard and CSV export include the new columns. An older answer without `categoryScores` still loads.

### 6. Make the category list depend on `?place=`

Reception (and unknown place): the six stay-wide areas. Restaurant: the four restaurant areas. No new place ids in this issue.

Acceptance: CRAP < 6. Unit tests for the place-to-category map. End-to-end: `?place=restaurant` does not show Room or Spa. Screenshot of the restaurant area screen.

### 7. Add translations for the new copy

All new strings exist in PL, EN, DE and UK, with English fallback.

Acceptance: CRAP < 6. End-to-end in at least PL and EN for the first screen and the area screen. No missing-key fallback on those screens in the four languages.
