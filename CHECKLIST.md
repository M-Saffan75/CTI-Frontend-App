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
