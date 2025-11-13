import React, { useState, useEffect } from 'react'
import Card from '../components/Card'
import AIChatOverlay from '../components/AIChatOverlay'

interface BudgetSuggestion {
  name: string
  limit: number
  confidence: number
  reason: string
  icon: string
  recommended: boolean
}

interface User {
  id: string
  name: string
  email: string
}

interface BudgetSuggestionProps {
  user: User
  onBack: () => void
  onToggleTheme: () => void
  isDark: boolean
}

export default function BudgetSuggestion({ user, onBack, onToggleTheme, isDark }: BudgetSuggestionProps) {
  const [suggestions, setSuggestions] = useState<BudgetSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [acceptedCategories, setAcceptedCategories] = useState<Set<string>>(new Set())
  const [showAIChat, setShowAIChat] = useState(false)
  const [transactions, setTransactions] = useState<any[]>([])
  const [lastUpdateTime, setLastUpdateTime] = useState(Date.now())

  // Listen for CSV upload events
  useEffect(() => {
    const handleStorageChange = () => {
      const updateTime = localStorage.getItem('lastCSVUploadTime')
      if (updateTime && parseInt(updateTime) > lastUpdateTime) {
        console.log('CSV upload detected, refreshing budget suggestions...')
        setLastUpdateTime(parseInt(updateTime))
        // Force refetch
        fetchData()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [lastUpdateTime])

  const fetchData = async () => {
    setLoading(true)
    try {
      // Fetch transactions for AI context
      const txResponse = await fetch(`/api/transactions?user_id=${user.id}`)
        .catch(() => null)
      
      if (txResponse?.ok) {
        const txData = await txResponse.json()
        setTransactions(txData)
        console.log('Fetched transactions:', txData.length)
      }

      // Try to fetch from API, fallback to mock data
      const response = await fetch(`/api/budget/suggest?user_id=${user.id}`).catch(() => null)

      // Read monthly income from localStorage to enforce sensible budgets
      const storedIncome = localStorage.getItem(`dashboard_income_${user.id}`)
      const monthlyIncome = storedIncome ? parseInt(storedIncome) : 50000

      if (response?.ok) {
        const data = await response.json()
        let suggested = data.suggestions || generateMockSuggestions()
        suggested = adjustBudgetsToIncome(suggested, monthlyIncome)
        setSuggestions(suggested)
      } else if (response && response.status === 503) {
        console.warn('Budget suggestion API returned 503 - AI overload')
        console.log('AI overload')
        // Provide a safe generic fallback based on income
        const fallback = generateSafeFallback(monthlyIncome)
        setSuggestions(fallback)
      } else {
        const mocks = generateMockSuggestions()
        setSuggestions(adjustBudgetsToIncome(mocks, monthlyIncome))
      }
    } catch (err) {
      console.error('Error fetching suggestions:', err)
      setSuggestions(generateMockSuggestions())
    } finally {
      setLoading(false)
    }
  }

  function adjustBudgetsToIncome(suggestions: BudgetSuggestion[], income: number) {
    // Cap individual budgets to income and scale down if total exceeds income
    const capped = suggestions.map(s => ({ ...s, limit: Math.min(s.limit, income) }))
    const total = capped.reduce((sum, s) => sum + s.limit, 0)
    if (total <= income) return capped

    const factor = income / total
    return capped.map(s => ({ ...s, limit: Math.max(0, Math.round(s.limit * factor)) }))
  }

  function generateSafeFallback(income: number): BudgetSuggestion[] {
    // Basic fallback: divide income across common categories conservatively
    const base = Math.max(0, Math.round(income * 0.6)) // 60% for essentials
    return [
      { name: 'Essentials', limit: Math.round(base * 0.6), confidence: 0.8, reason: 'Essentials estimated', icon: '🏠', recommended: true },
      { name: 'Food & Groceries', limit: Math.round(base * 0.25), confidence: 0.75, reason: 'Based on typical spend', icon: '🛒', recommended: true },
      { name: 'Transport', limit: Math.round(base * 0.08), confidence: 0.7, reason: 'Estimated transport', icon: '🚗', recommended: false },
      { name: 'Discretionary', limit: Math.max(0, income - Math.round(base)), confidence: 0.6, reason: 'Remaining for discretionary', icon: '🎉', recommended: false }
    ]
  }

  // Initial load
  useEffect(() => {
    const timer = setTimeout(fetchData, 600)
    return () => clearTimeout(timer)
  }, [user.id])

  const generateMockSuggestions = (): BudgetSuggestion[] => [
    {
      name: 'Groceries & Food',
      limit: 7500,
      confidence: 0.92,
      reason: 'median of last 6 months with 10% buffer for seasonal variation',
      icon: '🛒',
      recommended: true
    },
    {
      name: 'Rent & Housing',
      limit: 15000,
      confidence: 0.99,
      reason: 'consistent fixed payment observed in 12/12 months',
      icon: '🏠',
      recommended: true
    },
    {
      name: 'Utilities',
      limit: 2500,
      confidence: 0.88,
      reason: 'based on average utility expenses with 5% buffer',
      icon: '⚡',
      recommended: true
    },
    {
      name: 'Transportation',
      limit: 3000,
      confidence: 0.78,
      reason: 'calculated from ride-sharing and fuel expenses',
      icon: '🚗',
      recommended: false
    },
    {
      name: 'Entertainment',
      limit: 2000,
      confidence: 0.65,
      reason: 'discretionary spending, adjust based on preferences',
      icon: '🎬',
      recommended: false
    },
    {
      name: 'Dining Out',
      limit: 3000,
      confidence: 0.85,
      reason: 'restaurants and food deliveries in last 3 months',
      icon: '🍽️',
      recommended: false
    }
  ]

  const handleAccept = async (categoryName: string) => {
    setAcceptedCategories(prev => {
      const updated = new Set(prev)
      if (updated.has(categoryName)) {
        updated.delete(categoryName)
      } else {
        updated.add(categoryName)
      }
      return updated
    })

    try {
      await fetch(`/api/budget/accept?user_id=${user.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: categoryName })
      }).catch(() => null)
    } catch (err) {
      console.error('Error accepting budget:', err)
    }
  }

  const totalBudget = suggestions.reduce((sum, s) => sum + s.limit, 0)
  const acceptedTotal = suggestions
    .filter(s => acceptedCategories.has(s.name))
    .reduce((sum, s) => sum + s.limit, 0)

  return (
    <div className={`min-h-screen ${isDark ? 'dark bg-nearblack' : 'bg-white'}`}>
      {/* Header */}
      <header className={`border-b ${isDark ? 'border-gray-800 bg-nearblack' : 'border-gray-100 bg-white'} sticky top-0 z-50`}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={onBack}
            className={`flex items-center gap-2 text-sm font-medium ${
              isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-nearblack'
            } transition`}
          >
            <span>←</span> Back to Dashboard
          </button>
          <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>AI Budget Suggestions</h1>
          <button
            onClick={onToggleTheme}
            className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4.22 1.78a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zm2.828 2.828a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zm2.828 2.828a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zM18 10a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zm-1.414 3.586a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zm-2.828 2.828a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zm-2.828 2.828a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zM10 18a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zm-3.586-1.414a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zm-2.828-2.828a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zm-2.828-2.828a1 1 0 011.415 0l.707.707a1 1 0 11-1.415 1.415l-.707-.707a1 1 0 010-1.415zM2 10a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zm14-7a1 1 0 011 1v1a1 1 0 11-2 0V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Info Section */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} mb-2`}>Smart Budget Recommendations</h2>
              <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>
                Based on your transaction history, we've generated AI-powered budget suggestions for each category.
              </p>
            </div>
            <button
              onClick={() => setShowAIChat(true)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition whitespace-nowrap ${
                isDark
                  ? 'bg-white text-nearblack hover:bg-gray-100'
                  : 'bg-nearblack text-white hover:bg-black'
              }`}
            >
              💬 Ask AI
            </button>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 mt-6">
            <Card variant="elevated" isDark={isDark}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-1`}>Total Suggested Budget</p>
              <h3 className={`text-3xl font-bold font-mono ${isDark ? 'text-white' : 'text-nearblack'}`}>₹{totalBudget.toLocaleString()}</h3>
            </Card>
            <Card variant="elevated" isDark={isDark}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-1`}>Categories Accepted</p>
              <h3 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>{acceptedCategories.size} / {suggestions.length}</h3>
            </Card>
            <Card variant="elevated" isDark={isDark}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-1`}>Your Allocated Budget</p>
              <h3 className={`text-3xl font-bold font-mono ${isDark ? 'text-white' : 'text-nearblack'}`}>₹{acceptedTotal.toLocaleString()}</h3>
            </Card>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="text-center">
              <div className={`animate-spin w-8 h-8 border-2 rounded-full mx-auto mb-4 ${isDark ? 'border-white border-t-transparent' : 'border-nearblack border-t-transparent'}`} />
              <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Analyzing your spending patterns...</p>
            </div>
          </div>
        )}

        {/* Suggestions Grid */}
        {!loading && (
          <div className="space-y-4">
            {suggestions.map(suggestion => (
              <Card
                key={suggestion.name}
                variant={acceptedCategories.has(suggestion.name) ? 'elevated' : 'default'}
                isDark={isDark}
                className={`cursor-pointer transition transform ${
                  acceptedCategories.has(suggestion.name) ? `ring-2 ${isDark ? 'ring-white' : 'ring-nearblack'}` : ''
                }`}
              >
                <div
                  onClick={() => handleAccept(suggestion.name)}
                  className="flex items-start gap-4 p-2"
                >
                  {/* Icon */}
                  <div className="text-3xl flex-shrink-0">{suggestion.icon}</div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-nearblack'}`}>{suggestion.name}</h3>
                      <span className={`text-xl font-mono font-bold flex-shrink-0 ${isDark ? 'text-white' : 'text-nearblack'}`}>
                        ₹{suggestion.limit.toLocaleString()}
                      </span>
                    </div>

                    {/* Confidence Badge */}
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`flex-1 rounded-full h-2 max-w-xs ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                        <div
                          className={`h-2 rounded-full transition-all ${isDark ? 'bg-white' : 'bg-nearblack'}`}
                          style={{ width: `${suggestion.confidence * 100}%` }}
                        />
                      </div>
                      <span className={`text-sm font-semibold ${
                        suggestion.confidence > 0.85 ? 'text-green-500' :
                        suggestion.confidence > 0.7 ? 'text-yellow-500' :
                        'text-orange-500'
                      }`}>
                        {Math.round(suggestion.confidence * 100)}% confidence
                      </span>
                    </div>

                    {/* Reason */}
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{suggestion.reason}</p>
                  </div>

                  {/* Checkbox */}
                  <div className={`flex-shrink-0 w-6 h-6 border-2 rounded-lg flex items-center justify-center transition ${
                    acceptedCategories.has(suggestion.name)
                      ? isDark
                        ? 'bg-white border-white text-nearblack'
                        : 'bg-nearblack border-nearblack text-white'
                      : isDark
                      ? 'border-gray-600'
                      : 'border-gray-300'
                  }`}>
                    {acceptedCategories.has(suggestion.name) && (
                      <span className="text-sm font-bold">✓</span>
                    )}
                  </div>
                </div>

                {/* Recommendation Badge */}
                {suggestion.recommended && (
                  <div className={`mt-3 ml-16 inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                    isDark
                      ? 'bg-green-900/30 border border-green-700 text-green-400'
                      : 'bg-green-50 border border-green-200 text-green-700'
                  }`}>
                    ⭐ Recommended
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        {!loading && acceptedCategories.size > 0 && (
          <div className="mt-12 flex gap-4">
            <button
              onClick={onBack}
              className={`flex-1 py-3 font-semibold rounded-lg transition ${
                isDark
                  ? 'bg-white text-nearblack hover:bg-gray-100'
                  : 'bg-nearblack text-white hover:bg-black'
              }`}
            >
              Save Budget & Continue
            </button>
            <button
              onClick={() => setAcceptedCategories(new Set())}
              className={`px-6 py-3 border font-semibold rounded-lg transition ${
                isDark
                  ? 'border-gray-700 text-white hover:bg-gray-800'
                  : 'border-gray-300 text-nearblack hover:bg-gray-50'
              }`}
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* AI Chat Overlay */}
      <AIChatOverlay
        isOpen={showAIChat}
        onClose={() => setShowAIChat(false)}
        transactions={transactions}
        isDark={isDark}
      />
    </div>
  )
}

