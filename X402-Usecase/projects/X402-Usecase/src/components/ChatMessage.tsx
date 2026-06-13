import { motion } from 'framer-motion'
import { Bot, User } from 'lucide-react'
import React from 'react'

interface ChatMessageProps {
  role: 'user' | 'assistant' | 'system'
  children: React.ReactNode
  className?: string
}

const ChatMessage: React.FC<ChatMessageProps> = ({ role, children, className = '' }) => {
  const isUser = role === 'user'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} ${className}`}
    >
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser ? 'bg-primary text-primary-content' : 'bg-secondary text-secondary-content'
        }`}
      >
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-primary text-primary-content rounded-tr-sm'
            : 'bg-base-200 text-base-content rounded-tl-sm'
        }`}
      >
        {children}
      </div>
    </motion.div>
  )
}

export default ChatMessage
