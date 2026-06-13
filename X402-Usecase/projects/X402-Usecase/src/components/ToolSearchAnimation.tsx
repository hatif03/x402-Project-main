import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle, Loader2, Search } from 'lucide-react'
import React, { useEffect, useState } from 'react'

const SCAN_TOOLS = [
  'Perplexity Research',
  'CreatorMetrics',
  'TrendScope AI',
  'TopicPulse API',
  'VidInsights Pro',
]

interface ToolSearchAnimationProps {
  onComplete: () => void
}

const ToolSearchAnimation: React.FC<ToolSearchAnimationProps> = ({ onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [phase, setPhase] = useState<'scanning' | 'selected'>('scanning')

  useEffect(() => {
    if (phase !== 'scanning') return

    const interval = setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= SCAN_TOOLS.length - 1) {
          clearInterval(interval)
          setPhase('selected')
          setTimeout(onComplete, 800)
          return prev
        }
        return prev + 1
      })
    }, 450)

    return () => clearInterval(interval)
  }, [phase, onComplete])

  return (
    <div className="bg-base-200 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium text-base-content/70">
        {phase === 'scanning' ? (
          <Loader2 size={16} className="animate-spin text-primary" />
        ) : (
          <CheckCircle size={16} className="text-success" />
        )}
        {phase === 'scanning' ? 'Finding the best tool for your research...' : 'Best tool identified!'}
      </div>

      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {SCAN_TOOLS.slice(0, currentIndex + 1).map((tool, i) => {
            const isSelected = phase === 'selected' && i === SCAN_TOOLS.length - 1
            const isActive = phase === 'scanning' && i === currentIndex

            return (
              <motion.div
                key={tool}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isSelected
                    ? 'bg-success/20 border border-success/40'
                    : isActive
                      ? 'bg-primary/10 border border-primary/30'
                      : 'bg-base-100 opacity-60'
                }`}
              >
                <Search size={14} className={isSelected ? 'text-success' : 'text-base-content/50'} />
                <span className={`text-sm ${isSelected ? 'font-semibold text-success' : ''}`}>
                  {tool}
                </span>
                {isActive && phase === 'scanning' && (
                  <Loader2 size={12} className="animate-spin ml-auto text-primary" />
                )}
                {isSelected && <CheckCircle size={14} className="ml-auto text-success" />}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default ToolSearchAnimation
