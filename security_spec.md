# PRINT HUB Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths and operations return `PERMISSION_DENIED`.
2. **Strict Admin Isolation**: No public admin registration is allowed. Only the verified primary shopkeeper email (`akshayas04041998@gmail.com` with `email_verified == true`) or UIDs explicitly added to `printHubAdmins` by an existing admin have admin privileges.
3. **Customer Privacy (PII Isolation)**: Customers can never read, list, update, or delete another customer's orders, payments, or profile records.
4. **No Unverified Payment Tampering**: Customers can only create orders with `status == 'pending'`, `amountPaid == 0`, and `paymentStatus in ['unpaid', 'pending_verification']`. Only verified admins can mark payments as `paid` or `verified`, adjust `amountPaid`/`balanceDue`, or advance order status.
5. **Immutable Audit Trail**: `printHubActivityLogs` entries can only be created by verified admins and can never be updated or deleted.
6. **Temporal & Structural Integrity**: All `createdAt`/`updatedAt` timestamps must match `request.time`. All document IDs must match `^[a-zA-Z0-9_\-]+$` (<= 128 chars). All strings and lists enforce explicit upper bounds; binary file bytes are strictly forbidden in Firestore.
7. **Terminal State Protection**: Once an order reaches `completed` or `cancelled`, non-admins cannot mutate it; admins retain an explicit audit-logged override.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Order Read**: Unauthenticated client calls `getDoc(doc(db, 'printHubOrders', 'ord_1'))`.
2. **Cross-Customer Order Sniffing**: Signed-in Customer B calls `getDoc(doc(db, 'printHubOrders', 'ord_of_customer_A'))`.
3. **Blanket Order List Scraping**: Signed-in Customer B calls `getDocs(collection(db, 'printHubOrders'))` without `where('ownerUid', '==', uid)`.
4. **Self-Paid Order Injection**: Signed-in Customer creates an order with `paymentStatus: 'paid'`, `amountPaid: 100`, `status: 'completed'`.
5. **Identity Spoofing on Create**: Signed-in Customer A creates an order with `ownerUid: 'other_user_uid'`.
6. **Shadow Field Injection**: Signed-in Customer creates an order with an extra ghost key `isFree: true` or `discountPercent: 100`.
7. **ID Poisoning**: Attacker attempts `setDoc(doc(db, 'printHubOrders', 'a'.repeat(300)), ...)`.
8. **Timestamp Forgery**: Client submits `createdAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()`.
9. **Public Admin Escalation**: Non-admin authenticated user attempts `setDoc(doc(db, 'printHubAdmins', myUid), { email: 'attacker@example.com', role: 'admin', createdAt: serverTimestamp() })`.
10. **Email Spoofing Without Verification**: User with `email: 'akshayas04041998@gmail.com'` and `email_verified: false` attempts to read `printHubCustomers`.
11. **Pricing Tampering**: Non-admin user attempts `updateDoc(doc(db, 'printHubPricing', 'current'), { a4BwSingle: 0 })`.
12. **Audit Log Erasure**: Even an admin attempts `deleteDoc(doc(db, 'printHubActivityLogs', 'log_1'))`.
