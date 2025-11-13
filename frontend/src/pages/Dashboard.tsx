import React, { useState, useEffect } from 'react'
import Card from '../components/Card'
import CSVUploadWithAI from '../components/CSVUploadWithAI'

interface User {
  id: string
  name: string
  email: string
}

interface DashboardProps {
  user: User
  onGotoBudget: () => void
  onGotoAlerts: () => void
  onLogout: () => void
  onToggleTheme: () => void
  isDark: boolean
}

export default function Dashboard({ user, onGotoBudget, onGotoAlerts, onLogout, onToggleTheme, isDark }: DashboardProps) {
  // Initialize from localStorage to preserve state across navigation
  const [monthlyIncome, setMonthlyIncome] = useState(() => {
    const stored = localStorage.getItem(`dashboard_income_${user.id}`)
    return stored ? parseInt(stored) : 50000
  })
  const [savingsGoal, setSavingsGoal] = useState(() => {
    const stored = localStorage.getItem(`dashboard_savings_${user.id}`)
    return stored ? parseInt(stored) : 20
  })
  const [alertCount, setAlertCount] = useState(0)
  const [showCSV, setShowCSV] = useState(false)
  const [totalSpend, setTotalSpend] = useState(() => {
    const stored = localStorage.getItem(`dashboard_spend_${user.id}`)
    return stored ? parseInt(stored) : 0
  })
  const [refreshKey, setRefreshKey] = useState(0)
  const [hasUploadedCSV, setHasUploadedCSV] = useState(() => {
    return localStorage.getItem(`dashboard_csvUploaded_${user.id}`) === 'true'
  })
  const [categorySpends, setCategorySpends] = useState<Record<string, number>>(() => {
    const stored = localStorage.getItem(`dashboard_categories_${user.id}`)
    return stored ? JSON.parse(stored) : {}
  })

  const handleCSVUploadComplete = async () => {
    // Trigger a refresh of all dashboard data after CSV upload
    console.log('CSV upload complete, refreshing dashboard data...')
    
    // Signal to other pages (like BudgetSuggestion) that CSV was uploaded
    localStorage.setItem('lastCSVUploadTime', Date.now().toString())
    
    // Fetch updated transactions total
    try {
      const response = await fetch(`/api/transactions?user_id=${user.id}`)
      if (response.ok) {
        const txs = await response.json()
        const total = txs.reduce((sum: number, tx: any) => sum + (tx.amount || 0), 0)
        
        // Calculate category breakdown
        const byCategory: Record<string, number> = {}
        txs.forEach((tx: any) => {
          const cat = tx.category || 'Other'
          byCategory[cat] = (byCategory[cat] || 0) + (tx.amount || 0)
        })
        
        setTotalSpend(total)
        setCategorySpends(byCategory)
        setHasUploadedCSV(true)
        
        // Persist to localStorage
        localStorage.setItem(`dashboard_spend_${user.id}`, total.toString())
        localStorage.setItem(`dashboard_categories_${user.id}`, JSON.stringify(byCategory))
        localStorage.setItem(`dashboard_csvUploaded_${user.id}`, 'true')
        
        console.log('Updated total spend:', total)
        console.log('Categories:', byCategory)
      }
    } catch (err) {
      console.error('Error fetching transactions:', err)
    }
    
    // Force re-render of child components
    setRefreshKey(prev => prev + 1)
    
    // Optionally hide CSV upload section after brief delay
    setTimeout(() => setShowCSV(false), 1000)
  }

  useEffect(() => {
    // Fetch user profile if available
    const fetchProfile = async () => {
      try {
        const response = await fetch(`/api/user/${user.id}`)
        if (response.ok) {
          const data = await response.json()
          setMonthlyIncome(data.monthly_income || 50000)
          setSavingsGoal(data.savings_goal_pct || 20)
          
          // Persist to localStorage
          localStorage.setItem(`dashboard_income_${user.id}`, (data.monthly_income || 50000).toString())
          localStorage.setItem(`dashboard_savings_${user.id}`, (data.savings_goal_pct || 20).toString())
        }
      } catch (err) {
        console.error('Error fetching profile:', err)
      }
    }

    // Fetch alert count
    const fetchAlerts = async () => {
      try {
        const response = await fetch(`/api/alerts/project?user_id=${user.id}`)
        if (response.ok) {
          const data = await response.json()
          setAlertCount(data.alert_count || 0)
        }
      } catch (err) {
        console.error('Error fetching alerts:', err)
      }
    }

    fetchProfile()
    fetchAlerts()
  }, [user.id])

  const recommendedSavings = (monthlyIncome * savingsGoal) / 100

  return (
    <div className={`min-h-screen ${isDark ? 'dark bg-nearblack' : 'bg-white'}`}>
      {/* Header */}
      <header className={`border-b ${isDark ? 'border-gray-800 bg-nearblack/95' : 'border-gray-100 bg-white/95'} sticky top-0 backdrop-blur-sm z-50`}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>SaveMore</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className={`text-right hidden sm:block ${isDark ? 'text-gray-400' : 'text-gray-700'}`}>
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs">{user.email}</p>
            </div>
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
            <button
              onClick={onLogout}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition ${
                isDark
                  ? 'text-gray-300 border border-gray-700 hover:bg-gray-800'
                  : 'text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Welcome Section */}
        <div className="mb-12">
          <h2 className={`text-4xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} mb-2`}>Welcome back, {user.name}! 👋</h2>
          <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Here's your financial snapshot for this month</p>
        </div>

        {/* Stats Grid - Show real data after CSV upload */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {hasUploadedCSV ? (
            <>
              {/* Total Spend Card */}
              <Card variant="elevated" isDark={isDark}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Total Spend This Month</p>
                    <h3 className={`text-3xl font-bold font-mono ${isDark ? 'text-white' : 'text-nearblack'}`}>₹{totalSpend.toLocaleString()}</h3>
                    <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{Object.keys(categorySpends).length} categories</p>
                  </div>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-red-900/30' : 'bg-red-50'}`}>
                    <span className="text-lg">📊</span>
                  </div>
                </div>
              </Card>

              {/* Remaining Budget */}
              <Card variant="elevated" isDark={isDark}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Remaining Budget</p>
                    <h3 className={`text-3xl font-bold font-mono ${isDark ? 'text-white' : 'text-nearblack'}`}>₹{Math.max(0, monthlyIncome - totalSpend).toLocaleString()}</h3>
                    <p className={`text-xs mt-2 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{((monthlyIncome - totalSpend) / monthlyIncome * 100).toFixed(1)}% left</p>
                  </div>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-green-900/30' : 'bg-green-50'}`}>
                    <span className="text-lg">💚</span>
                  </div>
                </div>
              </Card>

              {/* Top Category */}
              <Card variant="elevated" isDark={isDark}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Top Spending Category</p>
                    {Object.keys(categorySpends).length > 0 ? (
                      <>
                        <h3 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>
                          {Object.entries(categorySpends).sort(([,a], [,b]) => b - a)[0]?.[0]}
                        </h3>
                        <p className={`text-sm font-mono mt-1 ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                          ₹{Object.entries(categorySpends).sort(([,a], [,b]) => b - a)[0]?.[1].toLocaleString()}
                        </p>
                      </>
                    ) : (
                      <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>No data</p>
                    )}
                  </div>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-blue-900/30' : 'bg-blue-50'}`}>
                    <span className="text-lg">📈</span>
                  </div>
                </div>
              </Card>
            </>
          ) : (
            <>
              {/* Monthly Income Card */}
              <Card variant="elevated" isDark={isDark}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Monthly Income</p>
                    <h3 className={`text-3xl font-bold font-mono ${isDark ? 'text-white' : 'text-nearblack'}`}>₹{monthlyIncome.toLocaleString()}</h3>
                  </div>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                    <span className="text-lg">💰</span>
                  </div>
                </div>
              </Card>

              {/* Recommended Savings Card */}
              <Card variant="elevated" isDark={isDark}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Recommended Savings ({savingsGoal}%)</p>
                    <h3 className={`text-3xl font-bold font-mono ${isDark ? 'text-white' : 'text-nearblack'}`}>₹{recommendedSavings.toLocaleString()}</h3>
                  </div>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                    <span className="text-lg">🎯</span>
                  </div>
                </div>
              </Card>

              {/* Alerts Card */}
              <Card variant="elevated" isDark={isDark}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Spending Alerts</p>
                    <h3 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>{alertCount}</h3>
                    <button
                      onClick={onGotoAlerts}
                      className={`mt-3 w-full py-2 font-semibold rounded-lg transition text-sm ${
                        isDark
                          ? 'bg-white text-nearblack hover:bg-gray-100'
                          : 'bg-nearblack text-white hover:bg-black'
                      }`}
                    >
                      View Details →
                    </button>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <button
            onClick={onGotoBudget}
            className={`p-6 rounded-xl border-2 transition text-left ${
              isDark
                ? 'border-gray-700 hover:bg-gray-800'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <p className="text-2xl mb-2">📊</p>
            <h3 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-nearblack'}`}>Generate AI Budget</h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Get smart spending recommendations</p>
          </button>

          <button
            onClick={() => setShowCSV(prev => !prev)}
            className={`p-6 rounded-xl border-2 transition text-left ${
              isDark
                ? 'border-gray-700 hover:bg-gray-800'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <p className="text-2xl mb-2">📁</p>
            <h3 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-nearblack'}`}>Import Transactions</h3>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Upload CSV with auto-categorization</p>
          </button>
        </div>

        {/* CSV Upload Section */}
        {showCSV && (
          <div className="mb-12">
            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} mb-6`}>Import Transactions</h2>
            <CSVUploadWithAI 
              userId={user.id} 
              isDark={isDark} 
              onUploadComplete={handleCSVUploadComplete}
              key={refreshKey}
            />
          </div>
        )}

        {/* AI Features Info - Only show before CSV upload */}
        {!hasUploadedCSV && (
          <Card isDark={isDark}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex gap-4">
                <div className="text-2xl">🤖</div>
                <div>
                  <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-nearblack'}`}>AI Categorization</h4>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Automatically categorizes transactions with high accuracy</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="text-2xl">📈</div>
                <div>
                  <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-nearblack'}`}>Smart Budgeting</h4>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>AI suggests budgets based on your spending patterns</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="text-2xl">⚡</div>
                <div>
                  <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-nearblack'}`}>Real-time Insights</h4>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Get instant recommendations to optimize spending</p>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

