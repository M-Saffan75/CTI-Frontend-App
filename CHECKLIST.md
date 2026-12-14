# Plan and checklist

- [x] Step 1: delivery fixes (checkout card, keyboard, mock data, fake images)
- [x] Step 2: console logs, dark-mode colors, lint, packages, image
- [x] Step 3: jest
- [x] Release signing and R8 (package id waits for Firebase files; iOS later)
- [ ] Step 4: walkthrough audit, then fixes
  - [x] Customer part 1 audit done (Home, products, cart, checkout, orders, wishlist); fixes wait for the owner. Strings list: I18N_STRINGS_customer_part1.md
  - [ ] Customer part 2: jobs, refurbished, chat, profile, academy, blogs, settings
  - [ ] Seller
  - [x] Customer part 1 fixes done (M1-M12, S1-S16); device test pending
  - [x] Customer part 2 audit done (strings list: I18N_STRINGS_customer_part2.md); fixes wait for the owner
  - [x] Customer part 2 fixes, part A (N1-N7, N9-N11) done; device test pending
  - [x] Web claims restored from the web files (table sent to the owner; strings: I18N_STRINGS_web_claims.md)
  - [x] Customer part 2 fixes, part B (N8 chat, T1-T11, typos) done; device test pending
  - [x] Seller audit done (strings list: I18N_STRINGS_seller.md); fixes wait for the owner
- [ ] Step 5 (cleanup, layout and final audit fixes done, device test pending): Language work (UI pieces done; plan agreed; step 2 done: i18n structure, formatMoney and dates by language, web URL helper, glossary keys; device test pending); translation Part 1 (shared pieces) done, device test pending; Part 2 Customer done (device test pending), Part 3 Repairman done (device test pending), Part 4 Seller done (device test pending), Part 5 big text files wait for the owner (Turkish default, English second, all three roles). The owner sends the plan request after Step 4 is fixed.

## New backend (tbt-server `new-work`, 17-24 Nov): app side

Breaking fixes
- [ ] 1. Offer proposal: parts chosen from the admin catalogue; price comes from the server
- [ ] 2. Parts order: "Received" also when ready for pickup
- [ ] 3. Booking status moves for pending / confirmed / scheduled; parts-not-received message
- [ ] 4. Offer limit removed from job board, proposal and customer job details
- [ ] 5. Chat: no duplicate for masked messages; server send errors shown
- [ ] 6. Chat: deleted, image, voice and file messages shown; masked notice
- [ ] 7. Quotation card: correct statuses, correct total, Accept / Decline work

Payment (Iyzico hosted form inside the app)
- [ ] 8. Accept offer: checkout screen, secure payment page, result verified on the server
- [ ] 9. Accept quotation: same payment flow

Rules
- [ ] 10. Customer: close and review on completed / delivered; auto-close notice; parts status
- [ ] 11. Dispute: 10 to 500 characters, photos, open after close (7 days), resolving state, support replies
- [ ] 12. Review: 5 to 1000 characters
- [ ] 13. Repairman: owed amount on Earnings; payment release time on job detail
- [ ] 14. New notification types open the right screen
- [x] 15. Checks (tsc, lint, jest 38 tests, Android bundle), walkthrough, PROJECT_MAP, device test list; device test pending

## Backend `main` (26 Nov): compatibility and service booking

- [x] 16. Checkout: card only (cash on delivery removed by the backend); needs device test
- [x] 17. Customer returns show the returned item names; needs device test
- [x] 18. Phone: Turkish numbers on signup, customer profile and seller store; needs device test
- [x] 19. Seller working hours sent as "9:00 AM"; needs device test
- [x] 20. Seller product photos within 5 MB; field limits; needs device test
- [x] 21. Customer: browse bookable services and send a request; needs device test
- [x] 22. Customer: my requests (cancel, pay, open chat); needs device test
- [x] 23. Repairman: incoming requests (accept, decline); needs device test
- [x] 24. Menu entries and notifications for booking requests; needs device test
- [x] 25. Checks, walkthrough, PROJECT_MAP, device test list; needs device test

## App against backend `main` (27 Nov commit)

- [x] 26. Product review: delete button removed (backend has no edit or delete); needs device test
- [x] 27. A customer who already reviewed sees their review, not the form; needs device test
- [x] 28. Chat online / offline from the server's real events and fields; needs device test
- [x] 29. New notification types: labels, open button, live order refresh; needs device test

## Register screens

- [x] 30. "Continue with Google" removed from the Customer, Repairman and Seller register screens (button, "Or" line, unused texts and icon); needs device test

## Local backend testing

- [x] 31. Local tbt-server started on port 8000 (backend files not changed); needs device test
- [x] 32. App points to the local server; live URL commented out in `src/constants/config.ts`; needs device test

## All payments through iyzico (backend `new-work`, 28 Nov commits)

- [x] 33. Product and refurbished orders paid on the iyzico hosted page (start, page, confirm, order); card fields removed from the app; one marketplace payment confirmed on device by the user (30 Nov), cart and refurbished orders need device test
- [x] 34. Every result handled: placed, failed, still verifying, refunded, on hold, already paid, earlier payment still processing, no internet, leaving the page, double tap, total changed; needs device test
- [x] 35. Backend checked: which payments use the iyzico hosted page; needs device test
- [x] 36. Repairman reviews show the customer photo; needs device test
- [x] 37. Order placed, refund and shipment notifications: name, open button, order list refresh; needs device test
- [x] 38. Sell device form: phone and address rules match the backend; needs device test
- [x] 39. Seller: a shipped order cannot be cancelled; needs device test
- [x] 40. Checks, walkthrough, PROJECT_MAP, device test list (tsc, lint 0 errors, jest 51 tests, Android bundle); needs device test

## Phone country code in payment forms

- [x] 41. Product checkout, repair payment and sell device form show a fixed +90; only the 10 digits are typed, saved numbers are filled in; needs device test

## Press effect (trial on the bottom bar)

- [x] 42. Bottom tab bounce reduced: squeeze 0.96 instead of 0.9, the same spring as the dialog buttons, so a very small bounce remains; needs device test
- [x] 43. Own push effect on the bottom tabs: felt laggy to the user, removed (replaced by 45)
- [x] 44. Only the bottom bar changes; the rest of the app waits for the user's approval; needs device test
- [x] 45. Bottom tabs use the same press animation as the logout dialog buttons, in all three roles; needs device test

## Repairman has no shop (backend: only a customer can order)

- [x] 46. Repairman: no cart or wishlist icons on Blogs, blog detail, course detail and the sell device screens; needs device test
- [x] 47. Repairman: shop, cart, checkout and wishlist screens removed from the navigator; Academy stays (courses are real data, nothing to buy); needs device test
- [x] 48. Customer shop unchanged; needs device test
