import React, { useState, useEffect } from 'react'
import Card from '../components/Card'

interface User {
  id: string
  name: string
  email: string
}

interface Alert {
  id: string
  type: string
  severity?: string
  category?: string
  message: string
  spent?: number
  budget?: number
  percentage?: number
  projected_savings?: number
  savings_goal?: number
  created_at: string
}

interface AlertsProps {
  user: User
  onBack: () => void
  onToggleTheme: () => void
  isDark: boolean
}

export default function Alerts({ user, onBack, onToggleTheme, isDark }: AlertsProps) {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [projectedMetrics, setProjectedMetrics] = useState<any>(null)

  useEffect(() => {
    // Initial load
    fetchAlerts()

    // Re-fetch when CSV upload happens in another tab/component
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'lastCSVUploadTime') {
        console.log('Detected CSV upload, refreshing alerts...')
        fetchAlerts()
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [user.id])

  const fetchAlerts = async () => {
    setLoading(true)
    try {
      // Fetch transactions
      const txResponse = await fetch(`/api/transactions?user_id=${user.id}`)
      if (!txResponse.ok) throw new Error('Failed to fetch transactions')
      
      const transactions = await txResponse.json()
      
      if (!Array.isArray(transactions) || transactions.length === 0) {
        setAlerts([])
        setProjectedMetrics(null)
        setLoading(false)
        return
      }

      // Generate alerts from transaction data
      const generatedAlerts = generateAlertsFromTransactions(transactions)
      setAlerts(generatedAlerts)
      
      // Calculate projected metrics
      const metrics = calculateMetrics(transactions)
      setProjectedMetrics(metrics)

      // Also try to fetch from API
      const projResponse = await fetch(`/api/alerts/project?user_id=${user.id}`)
      if (projResponse.ok) {
        const projData = await projResponse.json()
        if (projData && projData.alerts) {
          setAlerts(prev => [...prev, ...projData.alerts].slice(0, 20))
        }
      }
    } catch (err) {
      console.error('Error fetching alerts:', err)
      setAlerts([])
    } finally {
      setLoading(false)
    }
  }

  const generateAlertsFromTransactions = (transactions: any[]): Alert[] => {
    const alerts: Alert[] = []
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    // Group transactions by category
    const categorySpends: Record<string, { total: number; count: number }> = {}
    transactions.forEach(tx => {
      const txDate = new Date(tx.date)
      if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
        const category = tx.category || 'Other'
        if (!categorySpends[category]) {
          categorySpends[category] = { total: 0, count: 0 }
        }
        categorySpends[category].total += tx.amount || 0
        categorySpends[category].count += 1
      }
    })

    // Set default budgets for categories
    const categoryBudgets: Record<string, number> = {
      'Food': 8000,
      'Transport': 5000,
      'Entertainment': 3000,
      'Utilities': 4000,
      'Shopping': 10000,
      'Other': 5000
    }

    // Generate budget alerts
    Object.entries(categorySpends).forEach(([category, data], idx) => {
      const budget = categoryBudgets[category] || 5000
      const percentage = Math.round((data.total / budget) * 100)

      let severity = 'info'
      let message = `${category} spending is normal`

      if (percentage >= 100) {
        severity = 'critical'
        message = `⚠️ ${category} budget EXCEEDED! You've spent ₹${data.total.toLocaleString()} of ₹${budget.toLocaleString()}`
      } else if (percentage >= 80) {
        severity = 'warning'
        message = `📊 ${category} is at ${percentage}% of budget (₹${data.total.toLocaleString()} / ₹${budget.toLocaleString()})`
      } else if (percentage >= 50) {
        message = `💡 ${category} spending: ₹${data.total.toLocaleString()} / ₹${budget.toLocaleString()}`
      }

      alerts.push({
        id: `budget-${category}-${idx}`,
        type: 'budget_warning',
        severity,
        category,
        message,
        spent: data.total,
        budget,
        percentage,
        created_at: now.toISOString()
      })
    })

    // High transaction alert
    const highestTx = transactions.reduce((max, tx) => {
      const amount = tx.amount || 0
      return amount > max.amount ? { ...tx, amount } : max
    }, { amount: 0 })

    if (highestTx.amount > 5000) {
      alerts.push({
        id: `high-tx-${highestTx.id}`,
        type: 'high_transaction',
        severity: 'warning',
        message: `💸 Largest purchase: ₹${highestTx.amount?.toLocaleString()} on ${new Date(highestTx.date).toLocaleDateString()} (${highestTx.category})`,
        spent: highestTx.amount,
        created_at: new Date(highestTx.date).toISOString()
      })
    }

    // Savings projection
    const monthlyTotal = Object.values(categorySpends).reduce((sum, cat) => sum + cat.total, 0)
    const savingsGoal = 50000
    const projectedSavings = Math.max(0, savingsGoal - monthlyTotal)
    
    alerts.push({
      id: 'savings-projection',
      type: 'savings_projection',
      severity: projectedSavings === 0 ? 'warning' : 'info',
      message: projectedSavings === 0 
        ? '🔴 Savings goal at risk!' 
        : `✅ On track for savings: ₹${projectedSavings.toLocaleString()} remaining`,
      projected_savings: projectedSavings,
      savings_goal: savingsGoal,
      created_at: now.toISOString()
    })

    return alerts.sort((a, b) => {
      const severityOrder = { critical: 0, warning: 1, info: 2 }
      return (severityOrder[a.severity as keyof typeof severityOrder] || 2) - 
             (severityOrder[b.severity as keyof typeof severityOrder] || 2)
    })
  }

  const calculateMetrics = (transactions: any[]) => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    let totalSpent = 0
    transactions.forEach(tx => {
      const txDate = new Date(tx.date)
      if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
        totalSpent += tx.amount || 0
      }
    })

    return {
      total_spent: totalSpent,
      alert_count: 0,
      last_updated: new Date().toISOString()
    }
  }

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'critical':
        return isDark ? 'bg-red-900 border-red-700 text-red-100' : 'bg-red-50 border-red-200 text-red-900'
      case 'warning':
        return isDark ? 'bg-yellow-900 border-yellow-700 text-yellow-100' : 'bg-yellow-50 border-yellow-200 text-yellow-900'
      case 'info':
      default:
        return isDark ? 'bg-blue-900 border-blue-700 text-blue-100' : 'bg-blue-50 border-blue-200 text-blue-900'
    }
  }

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
          <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>Spending Alerts & Projections</h1>
          <button
            onClick={onToggleTheme}
            className={`px-3 py-1 rounded font-medium transition ${
              isDark
                ? 'bg-gray-800 text-yellow-400 hover:bg-gray-700'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
            }`}
          >
            {isDark ? '☀️ Light' : '🌙 Dark'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Summary Cards */}
        {projectedMetrics && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <Card variant="elevated" isDark={isDark}>
              <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                Current Month
              </p>
              <h3 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} font-mono`}>
                ₹{projectedMetrics.total_spent?.toLocaleString() || '0'}
              </h3>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'} mt-1`}>
                Total spent so far
              </p>
            </Card>

            <Card variant="elevated" isDark={isDark}>
              <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                Active Alerts
              </p>
              <h3 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>
                {projectedMetrics.alert_count || 0}
              </h3>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'} mt-1`}>
                Categories needing attention
              </p>
            </Card>

            <Card variant="elevated" isDark={isDark}>
              <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                Last Updated
              </p>
              <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-nearblack'}`}>
                Just now
              </h3>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'} mt-1`}>
                Real-time monitoring
              </p>
            </Card>
          </div>
        )}

        {/* Alerts List */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="text-center">
              <div className={`animate-spin w-8 h-8 border-2 rounded-full mx-auto mb-4 ${
                isDark ? 'border-white border-t-transparent' : 'border-nearblack border-t-transparent'
              }`} />
              <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Loading alerts...</p>
            </div>
          </div>
        ) : alerts && alerts.length > 0 ? (
          <div className="space-y-4">
            {alerts.map(alert => (
              <Card key={alert.id} variant="default">
                <div className={`p-1 border-l-4 ${
                  alert.type === 'budget_warning' && alert.severity === 'critical' ? 'border-red-500' :
                  alert.type === 'budget_warning' ? 'border-yellow-500' :
                  'border-blue-500'
                }`}>
                  <div className="flex items-start justify-between gap-4">
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-nearblack'} mb-1`}>
                        {alert.message}
                      </h3>

                      {/* Budget Alert Details */}
                      {alert.type === 'budget_warning' && alert.percentage !== undefined && (
                        <div className="mt-3 space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>
                              ₹{alert.spent?.toLocaleString()} / ₹{alert.budget?.toLocaleString()}
                            </span>
                            <span className={`font-bold ${
                              alert.percentage! >= 100 ? 'text-red-600' : 'text-yellow-600'
                            }`}>
                              {alert.percentage}%
                            </span>
                          </div>
                          <div className={`w-full h-2 rounded-full overflow-hidden ${
                            isDark ? 'bg-gray-700' : 'bg-gray-200'
                          }`}>
                            <div
                              className={`h-full ${
                                alert.percentage! >= 100 ? 'bg-red-500' : 'bg-yellow-500'
                              }`}
                              style={{ width: `${Math.min(alert.percentage!, 100)}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Savings Alert Details */}
                      {alert.type === 'savings_projection' && (
                        <div className="mt-3 text-sm space-y-1">
                          <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>
                            Projected: ₹{alert.projected_savings?.toLocaleString()} • Goal: ₹{alert.savings_goal?.toLocaleString()}
                          </p>
                        </div>
                      )}

                      {/* Timestamp */}
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'} mt-2`}>
                        {new Date(alert.created_at).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>

                    {/* Severity Badge */}
                    <div className={`flex-shrink-0 px-3 py-1 rounded text-xs font-semibold ${getSeverityColor(alert.severity)}`}>
                      {alert.severity === 'critical' ? '🚨 Critical' :
                       alert.severity === 'warning' ? '⚠️ Warning' :
                       '💡 Info'}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card variant="flat" isDark={isDark}>
            <div className="text-center py-12">
              <p className={`text-lg font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                ✅ No alerts
              </p>
              <p className={isDark ? 'text-gray-500' : 'text-gray-600'}>
                You're within budget! Keep up the good spending habits.
              </p>
            </div>
          </Card>
        )}

        {/* Refresh Button */}
        <div className="mt-8 flex justify-center">
          <button
            onClick={fetchAlerts}
            disabled={loading}
            className={`px-6 py-2 font-semibold rounded-lg transition ${
              isDark
                ? 'bg-white text-nearblack hover:bg-gray-100 disabled:opacity-50'
                : 'bg-nearblack text-white hover:bg-black disabled:opacity-50'
            }`}
          >
            {loading ? 'Refreshing...' : 'Refresh Alerts'}
          </button>
        </div>
      </div>
    </div>
  )
}
