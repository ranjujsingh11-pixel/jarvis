# MyLife AI — Firestore Security Specification

## 1. Data Invariants
1. Every document in `/users/{userId}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Unauthenticated requests have zero read or write access anywhere in Firestore.
3. No `list` queries are permitted on `/users`; profile lookup is strictly single-document `get` by the owner.
4. `uid` and `createdAt` are immutable once created, and timestamps must match `request.time`.
5. No unvalidated shadow fields (`isAdmin`, `role`, `email`) may be written to `/users/{userId}`.

## 2. Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /users/user_123` with `auth = null`.
2. **Cross-user read**: `GET /users/victim_uid` with `auth.uid = 'attacker_uid'`.
3. **Collection scraping**: `LIST /users` by any authenticated user.
4. **Unverified email write**: `CREATE /users/u1` with `auth.token.email_verified = false`.
5. **Identity spoofing**: `CREATE /users/u1` with `auth.uid = 'u1'` and `data.uid = 'victim'`.
6. **Shadow field injection**: `CREATE /users/u1` including `role: 'admin'` or `isAdmin: true`.
7. **Missing required fields**: `CREATE /users/u1` omitting `theme` or `createdAt`.
8. **Client timestamp forgery**: `CREATE /users/u1` passing a past timestamp instead of `request.time`.
9. **Oversized displayName**: `CREATE /users/u1` with `displayName` of 500 characters (`> 80`).
10. **Invalid theme enum**: `UPDATE /users/u1` with `theme: 'neon-hack'`.
11. **Immutable uid mutation**: `UPDATE /users/u1` attempting to alter `uid` or `createdAt`.
12. **Path variable poisoning**: `CREATE /users/bad$id!@#` failing `isValidId()`.
