import { ExternalLink } from 'lucide-react'
import React from 'react'
import type { PaymentInfo } from '../utils/x402Api'
import { getTestNetExplorerUrl } from '../utils/x402Api'

interface PaymentReceiptProps {
  payment: PaymentInfo
  label: string
  amount: string
}

const PaymentReceipt: React.FC<PaymentReceiptProps> = ({ payment, label, amount }) => {
  if (!payment.success || !payment.transaction) {
    return (
      <div className="alert alert-warning text-xs py-2">
        <span>Payment status could not be confirmed on-chain.</span>
      </div>
    )
  }

  const explorerUrl = getTestNetExplorerUrl(payment.transaction)

  return (
    <div className="bg-success/10 border border-success/30 rounded-lg p-3 text-xs space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-success">{label} — TestNet USDC paid</span>
        <span className="badge badge-success badge-sm">{amount}</span>
      </div>
      <div className="font-mono text-[11px] break-all text-base-content/80">
        {payment.transaction}
      </div>
      <a
        href={explorerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-ghost btn-xs gap-1 text-primary px-0"
      >
        <ExternalLink size={12} />
        View on AlgoExplorer (TestNet)
      </a>
    </div>
  )
}

export default PaymentReceipt
