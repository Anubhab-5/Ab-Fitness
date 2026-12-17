# Uplift Firestore Security Specification

## 1. Data Invariants
1. A user document in `/users/{userId}` can only be read/updated by that authenticated user (`request.auth.uid == userId`) or the bootstrapped super admin (`biswajitdas03068@gmail.com` verified email). Non-admin users can never self-escalate `role` to `super_admin`.
2. User PII (`email`, `phone`) is isolated in `/users/{userId}/private/info` and strictly restricted to `isOwner(userId) || isAdmin()`.
3. A `/gyms/{gymId}` document cannot be created unless `ownerUid == request.auth.uid` and server timestamps match `request.time`.
4. Subcollection records under `/gyms/{gymId}/{subcollection}/{docId}` (`plans`, `members`, `payments`, `checkins`, `weightLogs`, `expenses`, `automations`, `products`, `storeOrders`, `socialPosts`, `staff`) enforce the Master Gate: the parent `/gyms/{gymId}` document must exist and have `ownerUid == request.auth.uid` (or user `isAdmin()`).
5. All IDs (`gymId`, `docId`, `memberId`, `planId`, `productId`) must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. All strings have explicit `.size()` caps, numbers have lower/upper bounds, and `keys().hasAll(...) && keys().hasOnly(...)` blocks shadow fields on every create, while `affectedKeys().hasOnly(...)` guards every update.
7. Every `allow list` query enforces `resource.data` or bound parent path ownership (`ownerUid == request.auth.uid || isAdmin()`).
8. `Payment.status` transitions: once `'Paid'`, it cannot be downgraded by non-admin clients. `StoreOrder` and `Checkin` and `WeightLog` and `Expense` are append/delete records (immutable history).

## 2. "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/gyms/gym1/members`**: `auth = null` -> DENIED.
2. **Unverified email write**: `auth.token.email_verified = false` creating `/gyms/gym2` -> DENIED.
3. **Self-assigned `super_admin` on user registration**: creating `/users/u1` with `role: "super_admin"` as non-admin -> DENIED.
4. **Role privilege escalation on user update**: updating `/users/u1` changing `role` from `"owner"` to `"super_admin"` -> DENIED.
5. **Cross-tenant member read/write**: user B reading or creating `/gyms/gymA/members/m1` where `gymA.ownerUid == userA` -> DENIED.
6. **Shadow field injection on member create**: creating `/gyms/gym1/members/m1` with extra field `isVip: true` -> DENIED.
7. **Shadow field injection on gym update**: updating `/gyms/gym1` with `affectedKeys` including `ownerUid` or `ghost: 1` -> DENIED.
8. **ID poisoning / oversized path variable**: writing `/gyms/gym1/members/` + 200-char ID or invalid characters `$bad` -> DENIED.
9. **Client timestamp spoofing**: creating `/gyms/gym1` with `createdAt: Timestamp(2020-01-01)` != `request.time` -> DENIED.
10. **PII blanket list / cross-user private read**: user B reading `/users/userA/private/info` -> DENIED.
11. **Terminal payment downgrade**: updating `/gyms/gym1/payments/p1` when `existing().status == 'Paid'` -> DENIED for non-admin.
12. **Blanket `list` query without owner scoping**: user listing `/gyms` where documents belong to other owners -> DENIED.
