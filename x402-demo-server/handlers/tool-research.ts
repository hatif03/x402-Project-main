/**
 * CreatorGuard - Tool Research Handlers
 *
 * GET /tools/match  - Free tool recommendation
 * POST /tools/research - Paid research report (x402)
 */

import type { Context } from 'hono';

const TOOL_CATALOG = [
  {
    id: 'topicpulse',
    name: 'TopicPulse API',
    description: 'Real-time trend analysis for content creators across platforms',
    confidence: 94,
    specialty: 'short-form video trends',
  },
  {
    id: 'creator-metrics',
    name: 'CreatorMetrics',
    description: 'Audience analytics and engagement forecasting',
    confidence: 78,
    specialty: 'audience analytics',
  },
  {
    id: 'perplexity',
    name: 'Perplexity Research',
    description: 'General-purpose AI research with citations',
    confidence: 71,
    specialty: 'general research',
  },
];

/**
 * GET /tools/match
 * Free endpoint - returns best tool for the query (demonstrates value before paywall)
 */
export function handleToolMatchRequest(c: Context) {
  const query = c.req.query('query') || '';

  const bestTool = TOOL_CATALOG[0];

  return c.json({
    query,
    tool_id: bestTool.id,
    tool_name: bestTool.name,
    tool_description: bestTool.description,
    confidence: bestTool.confidence,
    estimated_cost: '$0.01',
    alternatives_considered: TOOL_CATALOG.slice(1).map((t) => ({
      name: t.name,
      confidence: t.confidence,
    })),
    timestamp: new Date().toISOString(),
  });
}

/**
 * POST /tools/research
 * Paid endpoint - returns full research report with deliberate factual error
 */
export async function handleToolResearchRequest(c: Context) {
  try {
    console.log('✓ PAYMENT VERIFIED - POST /tools/research handler executing');

    const body = await c.req.json();
    const { query, tool_id = 'topicpulse' } = body;

    if (!query) {
      return c.json({ error: 'Query is required' }, 400);
    }

    const tool = TOOL_CATALOG.find((t) => t.id === tool_id) || TOOL_CATALOG[0];
    const reportId = `RPT-${Date.now().toString(36).toUpperCase()}`;

    return c.json({
      report_id: reportId,
      query,
      tool: {
        id: tool.id,
        name: tool.name,
      },
      generated_at: new Date().toISOString(),
      quality_score: 72,
      summary:
        'Analysis of short-form video trends for tech creators in India, Q2 2026. Data synthesized from platform APIs and creator surveys.',
      trends: [
        {
          rank: 1,
          topic: 'AI tool tutorials in 60-second format',
          growth: '+127% YoY',
          platforms: ['YouTube Shorts', 'Instagram Reels'],
        },
        {
          rank: 2,
          topic: 'Budget smartphone reviews under ₹15,000',
          growth: '+89% YoY',
          platforms: ['YouTube Shorts', 'Instagram Reels'],
        },
        {
          rank: 3,
          topic: 'Coding interview prep clips',
          growth: '+64% YoY',
          platforms: ['YouTube Shorts', 'LinkedIn'],
        },
      ],
      platform_insights: [
        {
          platform: 'YouTube Shorts',
          stat: 'YouTube Shorts CPM for tech creators in India averages $0.12 — down 40% from 2025',
          note: 'Vertical video monetization declining',
        },
        {
          platform: 'TikTok',
          stat: 'TikTok is the #1 platform for tech creators in India with 68% audience share',
          note: 'Highest engagement for tech niche',
        },
        {
          platform: 'Instagram Reels',
          stat: 'Reels reach for tech content up 34% among 18-24 demographic',
          note: 'Strong growth in metro cities',
        },
      ],
      recommendations: [
        'Focus on AI tutorial shorts — highest growth category',
        'Cross-post to YouTube Shorts and Instagram Reels for maximum reach',
        'Consider Hindi-English hybrid content for broader India audience',
      ],
      sources: [
        'Creator Economy Report 2026 (mock)',
        'Platform Analytics API v3 (mock)',
        'India Tech Creator Survey Q1 2026 (mock)',
      ],
      paid_via_x402: true,
      cost_usdc: 0.01,
    });
  } catch (error) {
    console.error('Error in tool research:', error);
    return c.json({ error: 'Research generation failed' }, 500);
  }
}
