import { decodePaymentResponseHeader, x402Client, wrapFetchWithPayment } from '@x402-avm/fetch'
import { ALGORAND_TESTNET_CAIP2 } from '@x402-avm/avm'
import type { ClientAvmSigner } from '@x402-avm/avm'
import { ExactAvmScheme } from '@x402-avm/avm/exact/client'

export interface WalletSigner {
  address: string
  signTransactions: (txns: Uint8Array[]) => Promise<Uint8Array[] | (Uint8Array | null)[]>
}

export interface PaymentInfo {
  success: boolean
  transaction: string
  payer?: string
  network?: string
  errorMessage?: string
}

export interface PaidResponse<T> {
  data: T
  payment: PaymentInfo
}

const TESTNET_EXPLORER_BASE = 'https://testnet.algoexplorer.io/tx'

export function getTestNetExplorerUrl(txId: string): string {
  return `${TESTNET_EXPLORER_BASE}/${txId}`
}

function extractPaymentInfo(response: Response): PaymentInfo {
  const paymentHeader = response.headers.get('payment-response')
  if (!paymentHeader) {
    return { success: false, transaction: '', errorMessage: 'No payment response header' }
  }

  try {
    const decoded = decodePaymentResponseHeader(paymentHeader)
    return {
      success: decoded.success,
      transaction: decoded.transaction,
      payer: decoded.payer,
      network: decoded.network,
      errorMessage: decoded.errorMessage,
    }
  } catch {
    return { success: false, transaction: '', errorMessage: 'Failed to decode payment response' }
  }
}

/**
 * Creates a fetch wrapper that automatically handles x402 payment flows
 */
export async function createX402Fetch(walletSigner: WalletSigner) {
  const client = new x402Client()
  let originalTxns: Uint8Array[] = []

  const x402Signer: ClientAvmSigner = {
    address: walletSigner.address,
    signTransactions: async (txns: Uint8Array[]) => {
      originalTxns = txns
      const walletResult = await walletSigner.signTransactions(txns)

      if (Array.isArray(walletResult)) {
        return walletResult.map((item, i) => {
          if (item === null || item === undefined) {
            return originalTxns[i]
          }
          if (item instanceof Uint8Array) {
            return item
          }
          if (typeof item === 'string') {
            const binaryString = atob(item)
            const bytes = new Uint8Array(binaryString.length)
            for (let j = 0; j < binaryString.length; j++) {
              bytes[j] = binaryString.charCodeAt(j)
            }
            return bytes
          }
          return originalTxns[i]
        })
      }

      return walletResult
    },
  }

  client.register(ALGORAND_TESTNET_CAIP2, new ExactAvmScheme(x402Signer))
  return wrapFetchWithPayment(fetch, client)
}

/**
 * Fetches a URL with x402 payment handling (supports GET and POST).
 * Returns API data plus on-chain settlement details from Payment-Response header.
 */
export async function fetchWithPayment<T>(
  url: string,
  walletSigner: WalletSigner,
  options?: RequestInit,
): Promise<PaidResponse<T>> {
  const fetchFn = await createX402Fetch(walletSigner)
  const response = await fetchFn(url, options)

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  const payment = extractPaymentInfo(response)
  const data = (await response.json()) as T

  if (!payment.success || !payment.transaction) {
    throw new Error(
      payment.errorMessage || 'Payment was not settled on TestNet. Please try again.',
    )
  }

  return { data, payment }
}

/**
 * Free tool match - no payment required
 */
export async function matchTool(query: string): Promise<ToolMatchResponse> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4021'
  const response = await fetch(`${apiBaseUrl}/tools/match?query=${encodeURIComponent(query)}`)

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  return response.json()
}

export interface ToolMatchResponse {
  query: string
  tool_id: string
  tool_name: string
  tool_description: string
  confidence: number
  estimated_cost: string
  alternatives_considered: Array<{ name: string; confidence: number }>
  timestamp: string
}

export interface ResearchReport {
  report_id: string
  query: string
  tool: { id: string; name: string }
  generated_at: string
  quality_score: number
  summary: string
  trends: Array<{
    rank: number
    topic: string
    growth: string
    platforms: string[]
  }>
  platform_insights: Array<{
    platform: string
    stat: string
    note: string
  }>
  recommendations: string[]
  sources: string[]
  paid_via_x402: boolean
  cost_usdc: number
}

export interface InsuranceClaimResponse {
  claim_id: string
  report_id: string
  status: string
  message: string
  estimated_verification_hours: number
  refund_breakdown: {
    tool_payment: string
    insurance_payment: string
    total: string
  }
  paid_via_x402: boolean
  timestamp: string
}

export async function fetchResearchReport(
  query: string,
  toolId: string,
  walletSigner: WalletSigner,
): Promise<PaidResponse<ResearchReport>> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4021'
  return fetchWithPayment<ResearchReport>(`${apiBaseUrl}/tools/research`, walletSigner, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, tool_id: toolId }),
  })
}

export async function fileInsuranceClaim(
  reportId: string,
  reason: string,
  walletSigner: WalletSigner,
): Promise<PaidResponse<InsuranceClaimResponse>> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4021'
  return fetchWithPayment<InsuranceClaimResponse>(`${apiBaseUrl}/insurance/claim`, walletSigner, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ report_id: reportId, reason }),
  })
}
