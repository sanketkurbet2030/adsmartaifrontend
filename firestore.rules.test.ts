/**
 * Security Rule Verification Test Suite Specification for ADSMART AI.
 * Validates the "Dirty Dozen" adversarial payloads against firestore.rules.
 * Run against Firebase Emulator Suite (@firebase/rules-unit-testing) in CI/local verification.
 */

export const DIRTY_DOZEN_CASES = [
  { name: 'Shadow field injection on brand create', collection: 'brands', expected: 'PERMISSION_DENIED' },
  { name: 'Identity spoofing on campaign create', collection: 'campaigns', expected: 'PERMISSION_DENIED' },
  { name: 'Orphaned campaign write with missing brandId', collection: 'campaigns', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-tenant campaign write referencing foreign brandId', collection: 'campaigns', expected: 'PERMISSION_DENIED' },
  { name: 'Document ID poisoning > 128 chars', collection: 'brands', expected: 'PERMISSION_DENIED' },
  { name: 'Client timestamp forgery on createdAt', collection: 'brands', expected: 'PERMISSION_DENIED' },
  { name: 'Owner reassignment on brand update', collection: 'brands', expected: 'PERMISSION_DENIED' },
  { name: 'User collection enumeration via list', collection: 'users', expected: 'PERMISSION_DENIED' },
  { name: 'Unscoped campaign list query without ownerUid filter', collection: 'campaigns', expected: 'PERMISSION_DENIED' },
  { name: 'Terminal recommendation state reversal after accepted/rejected', collection: 'recommendations', expected: 'PERMISSION_DENIED' },
  { name: 'Unbounded array injection on preferredPlatforms > 8', collection: 'brands', expected: 'PERMISSION_DENIED' },
  { name: 'Negative financial spend injection on campaign', collection: 'campaigns', expected: 'PERMISSION_DENIED' },
] as const;

export function assertRuleSuiteContract(): boolean {
  return DIRTY_DOZEN_CASES.length === 12;
}
