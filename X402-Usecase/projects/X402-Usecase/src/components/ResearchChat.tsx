import { AlertTriangle, Lock, Shield, Sparkles } from 'lucide-react'
import React, { useCallback, useRef, useState } from 'react'
import { useWallet } from '@txnlab/use-wallet-react'
import ChatMessage from './ChatMessage'
import PaymentReceipt from './PaymentReceipt'
import ToolSearchAnimation from './ToolSearchAnimation'
import {
  fetchResearchReport,
  fileInsuranceClaim,
  matchTool,
  type InsuranceClaimResponse,
  type PaymentInfo,
  type ResearchReport,
  type ToolMatchResponse,
} from '../utils/x402Api'

const DEMO_QUESTION =
  'What are the top short-form video trends for tech creators in India in 2026?'

type ChatPhase =
  | 'idle'
  | 'searching'
  | 'tool_found'
  | 'unlocking'
  | 'report_shown'
  | 'claiming'
  | 'claim_complete'

interface ResearchChatProps {
  onConnectWallet: () => void
}

const ResearchChat: React.FC<ResearchChatProps> = ({ onConnectWallet }) => {
  const { activeAddress, signTransactions } = useWallet()
  const [query, setQuery] = useState(DEMO_QUESTION)
  const [phase, setPhase] = useState<ChatPhase>('idle')
  const [toolMatch, setToolMatch] = useState<ToolMatchResponse | null>(null)
  const [report, setReport] = useState<ResearchReport | null>(null)
  const [claim, setClaim] = useState<InsuranceClaimResponse | null>(null)
  const [reportPayment, setReportPayment] = useState<PaymentInfo | null>(null)
  const [claimPayment, setClaimPayment] = useState<PaymentInfo | null>(null)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [showWarning, setShowWarning] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = useCallback(() => {
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }, [])

  const handleSearch = async () => {
    if (!query.trim() || phase !== 'idle') return

    setError('')
    setToolMatch(null)
    setReport(null)
    setClaim(null)
    setReportPayment(null)
    setClaimPayment(null)
    setShowWarning(false)
    setPhase('searching')
    scrollToBottom()
  }

  const handleSearchComplete = async () => {
    try {
      const match = await matchTool(query)
      setToolMatch(match)
      setPhase('tool_found')
      scrollToBottom()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to match tool')
      setPhase('idle')
    }
  }

  const handleUnlockReport = async () => {
    if (!activeAddress || !signTransactions) {
      onConnectWallet()
      return
    }
    if (!toolMatch) return

    setError('')
    setStatusMessage('Authorizing TestNet USDC payment in Pera Wallet...')
    setPhase('unlocking')

    try {
      const signer = { address: activeAddress, signTransactions }
      const { data, payment } = await fetchResearchReport(query, toolMatch.tool_id, signer)
      setReport(data)
      setReportPayment(payment)
      setPhase('report_shown')
      setStatusMessage('')
      scrollToBottom()

      setTimeout(() => setShowWarning(true), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unlock report')
      setPhase('tool_found')
      setStatusMessage('')
    }
  }

  const handleFileClaim = async () => {
    if (!activeAddress || !signTransactions) {
      onConnectWallet()
      return
    }
    if (!report) return

    setError('')
    setStatusMessage('Authorizing TestNet USDC insurance payment in Pera Wallet...')
    setPhase('claiming')

    try {
      const signer = { address: activeAddress, signTransactions }
      const { data, payment } = await fileInsuranceClaim(
        report.report_id,
        'Report contains incorrect CPM and platform statistics',
        signer,
      )
      setClaim(data)
      setClaimPayment(payment)
      setPhase('claim_complete')
      setStatusMessage('')
      scrollToBottom()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to file claim')
      setPhase('report_shown')
      setStatusMessage('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSearch()
    }
  }

  const hasStarted = phase !== 'idle'

  return (
    <div className="flex flex-col h-full">
      {/* Chat messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[400px] max-h-[calc(100vh-280px)]">
        {/* Welcome message */}
        <ChatMessage role="assistant">
          <p className="text-sm">
            Hi! I&apos;m your research assistant. Ask me anything about content trends, and
            I&apos;ll find the best research tool for the job.
          </p>
        </ChatMessage>

        {/* User question */}
        {hasStarted && (
          <ChatMessage role="user">
            <p className="text-sm">{query}</p>
          </ChatMessage>
        )}

        {/* Tool search animation */}
        {phase === 'searching' && (
          <ChatMessage role="assistant">
            <ToolSearchAnimation onComplete={handleSearchComplete} />
          </ChatMessage>
        )}

        {/* Tool match result */}
        {toolMatch && (phase === 'tool_found' || phase === 'unlocking' || phase === 'report_shown' || phase === 'claiming' || phase === 'claim_complete') && (
          <ChatMessage role="assistant">
            <div className="space-y-3">
              <p className="text-sm font-medium">I found the best tool for your research:</p>
              <div className="bg-base-100 rounded-xl p-4 border border-base-300">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-base">{toolMatch.tool_name}</h3>
                    <p className="text-xs text-base-content/60 mt-1">{toolMatch.tool_description}</p>
                  </div>
                  <div className="badge badge-primary badge-sm">{toolMatch.confidence}% match</div>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span>Confidence</span>
                    <span>{toolMatch.confidence}%</span>
                  </div>
                  <progress
                    className="progress progress-primary w-full h-2"
                    value={toolMatch.confidence}
                    max={100}
                  />
                </div>
                {(phase === 'tool_found' || phase === 'unlocking') && (
                  <button
                    className={`btn btn-primary btn-sm w-full mt-4 gap-2 ${phase === 'unlocking' ? 'loading' : ''}`}
                    onClick={handleUnlockReport}
                    disabled={phase === 'unlocking'}
                  >
                    <Lock size={14} />
                    Unlock Full Report ({toolMatch.estimated_cost})
                  </button>
                )}
              </div>
            </div>
          </ChatMessage>
        )}

        {/* Status message */}
        {statusMessage && (
          <div className="flex justify-center">
            <span className="loading loading-dots loading-sm text-primary" />
            <span className="text-sm text-base-content/60 ml-2">{statusMessage}</span>
          </div>
        )}

        {/* Research report payment receipt */}
        {reportPayment && report && (
          <ChatMessage role="assistant">
            <PaymentReceipt
              payment={reportPayment}
              label="Research report payment"
              amount="$0.01 USDC"
            />
          </ChatMessage>
        )}

        {/* Research report */}
        {report && (phase === 'report_shown' || phase === 'claiming' || phase === 'claim_complete') && (
          <ChatMessage role="assistant">
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                <span className="font-semibold">Research Report</span>
                <span className="badge badge-ghost badge-xs">{report.report_id}</span>
              </div>

              <p className="text-base-content/80">{report.summary}</p>

              <div>
                <h4 className="font-medium mb-2">Top Trends</h4>
                <ul className="space-y-2">
                  {report.trends.map((t) => (
                    <li key={t.rank} className="bg-base-100 rounded-lg p-2 text-xs">
                      <span className="font-semibold">#{t.rank}</span> {t.topic}
                      <span className="text-success ml-2">{t.growth}</span>
                      <div className="text-base-content/50 mt-0.5">{t.platforms.join(', ')}</div>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-medium mb-2">Platform Insights</h4>
                <ul className="space-y-2">
                  {report.platform_insights.map((insight, i) => {
                    const isSuspicious =
                      insight.stat.includes('$0.12') || insight.stat.includes('#1 platform')
                    return (
                      <li
                        key={i}
                        className={`rounded-lg p-2 text-xs ${
                          isSuspicious && showWarning
                            ? 'bg-warning/10 border border-warning/30'
                            : 'bg-base-100'
                        }`}
                      >
                        <span className="font-semibold">{insight.platform}:</span> {insight.stat}
                        {isSuspicious && showWarning && (
                          <div className="flex items-center gap-1 mt-1 text-warning">
                            <AlertTriangle size={12} />
                            <span className="text-xs">This statistic looks questionable</span>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div>
                <h4 className="font-medium mb-1">Recommendations</h4>
                <ul className="list-disc list-inside text-xs space-y-0.5 text-base-content/70">
                  {report.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </ChatMessage>
        )}

        {/* Insurance CTA */}
        {report && phase === 'report_shown' && (
          <ChatMessage role="assistant">
            <div className="bg-info/10 border border-info/30 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Shield size={18} className="text-info" />
                <span className="font-semibold text-sm">CreatorGuard Insurance</span>
              </div>
              <p className="text-xs text-base-content/70">
                Notice an error in the report? File a claim with a real TestNet USDC payment ($0.005).
                Both payments will be refunded after verification.
              </p>
              <button className="btn btn-info btn-sm w-full gap-2" onClick={handleFileClaim}>
                <Shield size={14} />
                File Insurance Claim — Pay $0.005 USDC
              </button>
            </div>
          </ChatMessage>
        )}

        {/* Claim payment receipt */}
        {claimPayment && claim && (
          <ChatMessage role="assistant">
            <PaymentReceipt
              payment={claimPayment}
              label="Insurance claim payment"
              amount="$0.005 USDC"
            />
          </ChatMessage>
        )}

        {/* Claim result */}
        {claim && phase === 'claim_complete' && (
          <ChatMessage role="assistant">
            <div className="bg-success/10 border border-success/30 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Shield size={18} className="text-success" />
                <span className="font-semibold text-sm text-success">Claim Initiated</span>
                <span className="badge badge-success badge-xs">{claim.claim_id}</span>
              </div>
              <p className="text-xs">{claim.message}</p>
              <div className="bg-base-100 rounded-lg p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Tool payment refund</span>
                  <span className="font-mono">{claim.refund_breakdown.tool_payment}</span>
                </div>
                <div className="flex justify-between">
                  <span>Insurance fee refund</span>
                  <span className="font-mono">{claim.refund_breakdown.insurance_payment}</span>
                </div>
                <div className="divider my-1" />
                <div className="flex justify-between font-semibold">
                  <span>Total refund</span>
                  <span className="font-mono text-success">{claim.refund_breakdown.total}</span>
                </div>
              </div>
              <p className="text-xs text-base-content/50">
                Estimated verification: {claim.estimated_verification_hours} hours
              </p>
            </div>
          </ChatMessage>
        )}

        {error && (
          <div className="alert alert-error text-sm py-2">
            <span>{error}</span>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-base-300 p-4 bg-base-100">
        <div className="flex gap-2">
          <textarea
            className="textarea textarea-bordered flex-1 resize-none text-sm"
            rows={2}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about content trends, audience insights, platform data..."
            disabled={phase !== 'idle'}
          />
          <button
            className="btn btn-primary self-end"
            onClick={handleSearch}
            disabled={!query.trim() || phase !== 'idle'}
          >
            Search
          </button>
        </div>
        {phase !== 'idle' && phase !== 'claim_complete' && (
          <button
            className="btn btn-ghost btn-xs mt-2"
            onClick={() => {
              setPhase('idle')
              setToolMatch(null)
              setReport(null)
              setClaim(null)
              setReportPayment(null)
              setClaimPayment(null)
              setError('')
              setShowWarning(false)
            }}
          >
            Start new research
          </button>
        )}
      </div>
    </div>
  )
}

export default ResearchChat
