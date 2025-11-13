import React, { useState, useRef, useEffect } from 'react'
import { callGeminiAPI, formatTransactionsForContext } from '../services/aiService'

interface AIChatOverlayProps {
  isOpen: boolean
  onClose: () => void
  transactions: any[]
  isDark: boolean
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export default function AIChatOverlay({ isOpen, onClose, transactions, isDark }: AIChatOverlayProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hi! I\'m your AI financial advisor. I\'ve analyzed your transaction data. What would you like to know about your spending patterns or budget recommendations?',
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const context = formatTransactionsForContext(transactions)
      const response = await callGeminiAPI(input, context)
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.suggestions || response.analysis || 'I couldn\'t generate a response. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, aiMessage])
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Failed to get AI response'}. Make sure you've configured VITE_GEMINI_API_KEY in your .env file.`,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const bgClass = isDark ? 'bg-gray-900' : 'bg-white'
  const textClass = isDark ? 'text-white' : 'text-nearblack'
  const borderClass = isDark ? 'border-gray-700' : 'border-gray-200'
  const inputBgClass = isDark ? 'bg-gray-800 text-white' : 'bg-white text-nearblack'

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-end md:justify-center z-50">
      <div className={`${bgClass} w-full md:w-96 h-[600px] md:h-[700px] rounded-t-2xl md:rounded-2xl border ${borderClass} flex flex-col shadow-2xl`}>
        {/* Header */}
        <div className={`border-b ${borderClass} p-4 flex items-center justify-between`}>
          <div>
            <h3 className={`text-lg font-bold ${textClass}`}>💡 AI Financial Advisor</h3>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Ask me anything about your spending</p>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-xs px-4 py-2 rounded-lg ${
                  msg.role === 'user'
                    ? isDark
                      ? 'bg-white text-nearblack'
                      : 'bg-nearblack text-white'
                    : isDark
                    ? 'bg-gray-800 text-gray-100'
                    : 'bg-gray-100 text-nearblack'
                }`}
              >
                <p className="text-sm">{msg.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className={`px-4 py-2 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-gray-500 animate-bounce"></div>
                  <div className="w-2 h-2 rounded-full bg-gray-500 animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 rounded-full bg-gray-500 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSendMessage} className={`border-t ${borderClass} p-4 flex gap-2`}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your budget..."
            disabled={loading}
            className={`flex-1 px-3 py-2 rounded-lg border ${borderClass} ${inputBgClass} placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50`}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              isDark
                ? 'bg-white text-nearblack hover:bg-gray-100 disabled:opacity-50'
                : 'bg-nearblack text-white hover:bg-black disabled:opacity-50'
            }`}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  )
}
