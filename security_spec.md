# Security Spec & Data Invariants

## Data Invariants
1. Every `portfolio_videos/{videoId}` document MUST enforce MP4-only media (`mimeType == "video/mp4"`, `fileName` ending in `.mp4`), valid `slotNumber` (`1..999`), owner UID binding (`ownerUid == request.auth.uid`), and server timestamps (`createdAt`, `updatedAt`).
2. Public visitors (`unauthenticated` or `authenticated`) may only read `portfolio_videos` where `isPublished == true`. Draft/unpublished entries are restricted to verified admins.
3. Only verified admins (`request.auth.token.email_verified == true` matching bootstrapped owner emails or `/admins/{uid}`) can create, update, or delete `portfolio_videos`, or read/triage `portfolio_inquiries`.
4. Anyone may submit a `portfolio_inquiries/{inquiryId}` record on create, provided `status == "new"`, `createdAt == request.time`, and all strict schema boundaries pass. Visitors cannot read or list `portfolio_inquiries` (PII isolation).

## Dirty Dozen Adversarial Payloads (Expect PERMISSION_DENIED)
1. Shadow field injection (`isFeaturedAdmin: true`) on `portfolio_videos` create/update.
2. Non-MP4 file upload metadata (`fileName: "cover.jpg"`, `mimeType: "image/jpeg"`) on `portfolio_videos`.
3. Identity spoofing (`ownerUid: "other-uid"`) on `portfolio_videos` create.
4. Unverified email claim spoofing (`email_verified: false`) attempting admin write.
5. Client-forged `createdAt` or mutating `createdAt` during `portfolio_videos` update.
6. Oversized `title` (> 120 chars) or `videoUrl` (> 1000 chars) denial-of-wallet string payload.
7. Invalid document ID (`slot/../admin` or > 128 chars) violating `isValidId`.
8. Unauthenticated visitor attempting `list` on `portfolio_videos` without `where("isPublished", "==", true)`.
9. Visitor attempting `get` or `list` on `portfolio_inquiries` containing client emails.
10. Visitor creating `portfolio_inquiries` with pre-triaged `status: "read"`.
11. Non-admin authenticated user mutating `admins/{uid}` to escalate privileges.
12. Update payload touching `ownerUid` on an existing `portfolio_videos` document.
