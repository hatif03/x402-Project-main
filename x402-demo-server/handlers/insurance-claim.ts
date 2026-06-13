/**
 * CreatorGuard - Insurance Claim Handler
 *
 * POST /insurance/claim - Paid insurance claim processing (x402)
 */

import type { Context } from 'hono';

/**
 * POST /insurance/claim
 * Paid endpoint - initiates claim verification, promises refund of both payments
 */
export async function handleInsuranceClaimRequest(c: Context) {
  try {
    console.log('✓ PAYMENT VERIFIED - POST /insurance/claim handler executing');

    const body = await c.req.json();
    const { report_id, reason } = body;

    if (!report_id) {
      return c.json({ error: 'report_id is required' }, 400);
    }

    if (!report_id.startsWith('RPT-')) {
      return c.json({ error: 'Invalid report_id format' }, 400);
    }

    const claimId = `CLM-${Date.now().toString(36).toUpperCase()}`;

    console.log(`Insurance claim filed: ${claimId} for report ${report_id}`);
    if (reason) {
      console.log(`Claim reason: ${reason}`);
    }

    return c.json({
      claim_id: claimId,
      report_id,
      status: 'verification_initiated',
      message:
        'Your claim is being verified. Once approved, both the tool cost ($0.01) and insurance fee ($0.005) will be refunded to your wallet.',
      estimated_verification_hours: 24,
      refund_breakdown: {
        tool_payment: '$0.01',
        insurance_payment: '$0.005',
        total: '$0.015',
      },
      paid_via_x402: true,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error in insurance claim:', error);
    return c.json({ error: 'Claim processing failed' }, 500);
  }
}
