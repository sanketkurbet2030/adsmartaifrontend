# ADSMART AI — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **User Isolation**: Every document in `users` is readable and writable exclusively by `request.auth.uid == userId`. User listing (`allow list`) is strictly forbidden.
2. **Ownership Integrity**: Every document in `brands`, `campaigns`, `uploads`, `analytics`, `alerts`, `recommendations`, `budgetPlans`, `financialRecords`, `forecasts`, and `reports` MUST store `ownerUid == request.auth.uid`, which is immutable on update.
3. **Referential Integrity**: Every brand-scoped record (`campaigns`, `uploads`, `analytics`, `alerts`, `recommendations`, `budgetPlans`, `financialRecords`, `forecasts`, `reports`) MUST reference an existing `/brands/{brandId}` document owned by `request.auth.uid`.
4. **Temporal & Key Strictness**: `createdAt == request.time` on creation and immutable on update; `updatedAt == request.time` on update. All writes validate exact required and allowed key sets (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
5. **Terminal State Locking**: Once a `RecommendationRecord` reaches a final decision (`accepted` or `rejected`), its status cannot be silently overwritten via client writes; `UploadRecord` with status `imported` cannot be mutated.
6. **Size & Type Bounds**: Every string field has explicit `.size()` upper bounds, numeric fields are non-negative where appropriate, and array fields (`preferredPlatforms`, `selectedChannels`) are capped at `<= 8` items.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Brand Create**: `{ ...validBrand, isAdmin: true, role: "superadmin" }` -> `PERMISSION_DENIED` (blocked by `hasOnly`).
2. **Identity Spoofing on Campaign Create**: `{ ...validCampaign, ownerUid: "victim_uid" }` -> `PERMISSION_DENIED` (blocked by `ownerUid == request.auth.uid`).
3. **Orphaned Campaign Write**: `{ ...validCampaign, brandId: "non_existent_brand" }` -> `PERMISSION_DENIED` (blocked by `exists(/databases/$(database)/documents/brands/$(brandId))`).
4. **Cross-Tenant Brand Hijack**: Creating a campaign referencing another user's valid `brandId` -> `PERMISSION_DENIED` (blocked by `get(...).data.ownerUid == request.auth.uid`).
5. **ID Poisoning**: Creating `/brands/${'a'.repeat(500)}` -> `PERMISSION_DENIED` (blocked by `isValidId`).
6. **Client Timestamp Forgery**: Creating a brand with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Owner Reassignment on Update**: Updating a brand with `{ ownerUid: "other_uid", updatedAt: serverTimestamp }` -> `PERMISSION_DENIED`.
8. **Blanket User List Scraping**: `getDocs(collection(db, "users"))` -> `PERMISSION_DENIED` (`allow list: if false`).
9. **Cross-User Campaign Query**: `getDocs(collection(db, "campaigns"))` without `where("ownerUid", "==", uid)` -> `PERMISSION_DENIED` (`allow list` requires `resource.data.ownerUid == request.auth.uid`).
10. **Terminal Recommendation Tampering**: Updating a recommendation from `status: "accepted"` back to `status: "pending"` -> `PERMISSION_DENIED`.
11. **Unbounded Array Exhaustion**: Creating a brand with `preferredPlatforms: Array(50).fill("Google Ads")` -> `PERMISSION_DENIED` (`.size() <= 8`).
12. **Negative Spend Injection**: Creating a campaign with `spend: -500` -> `PERMISSION_DENIED` (`spend >= 0`).
