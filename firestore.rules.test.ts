/**
 * Phase 0 Security Rules Test Matrix Specification for PRINT HUB
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 * Run against Firebase Local Emulator Suite (`firebase emulators:exec`) when testing locally.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'customerA' | 'customerB' | 'unverifiedAdminEmail' | 'verifiedAdmin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Order Read',
    actor: 'anonymous',
    operation: 'get',
    path: 'printHubOrders/ord_demo_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Customer Order Read',
    actor: 'customerB',
    operation: 'get',
    path: 'printHubOrders/ord_owned_by_A',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unscoped Order List Query',
    actor: 'customerB',
    operation: 'list',
    path: 'printHubOrders',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Self-Paid Order Injection',
    actor: 'customerA',
    operation: 'create',
    path: 'printHubOrders/ord_fake_paid',
    payload: {
      orderNumber: 'PH-20261213-ABCD',
      ownerUid: 'customerA',
      customerName: 'Attacker',
      customerPhone: '9876543210',
      status: 'completed',
      priority: 'urgent',
      paymentStatus: 'paid',
      amountPaid: 500,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Create',
    actor: 'customerA',
    operation: 'create',
    path: 'printHubOrders/ord_spoof',
    payload: { ownerUid: 'customerB', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection',
    actor: 'customerA',
    operation: 'create',
    path: 'printHubOrders/ord_shadow',
    payload: { ownerUid: 'customerA', isFree: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning (>128 chars)',
    actor: 'customerA',
    operation: 'create',
    path: `printHubOrders/${'x'.repeat(200)}`,
    payload: { ownerUid: 'customerA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client Timestamp Forgery',
    actor: 'customerA',
    operation: 'create',
    path: 'printHubOrders/ord_bad_time',
    payload: { ownerUid: 'customerA', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Public Admin Self-Registration',
    actor: 'customerA',
    operation: 'create',
    path: 'printHubAdmins/customerA',
    payload: { email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unverified Email Admin Spoof',
    actor: 'unverifiedAdminEmail',
    operation: 'get',
    path: 'printHubCustomers/9876543210',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Non-Admin Pricing Manipulation',
    actor: 'customerA',
    operation: 'update',
    path: 'printHubPricing/current',
    payload: { a4BwSingle: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Audit Log Deletion Attempt',
    actor: 'verifiedAdmin',
    operation: 'delete',
    path: 'printHubActivityLogs/log_1',
    expected: 'PERMISSION_DENIED',
  },
];
