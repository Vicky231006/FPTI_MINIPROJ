import React, { useState } from 'react'
import Card from './Card'

interface Transaction {
  date: string
  amount: number
  description: string
  merchant: string
  category: string
  confidence: number
}

interface CSVUploadWithAIProps {
  onUpload?: (transactions: Transaction[]) => void
  onUploadComplete?: () => void
  userId?: string
  isDark?: boolean
}

// Simple AI categorization using merchant keywords
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Groceries': ['mart', 'bazar', 'grocery', 'food', 'store', 'market', 'supermarket', 'amazon fresh'],
  'Rent': ['landlord', 'rent', 'housing', 'property', 'lease'],
  'Utilities': ['electric', 'water', 'gas', 'internet', 'phone', 'mobile'],
  'Transportation': ['uber', 'cab', 'taxi', 'bus', 'metro', 'fuel', 'petrol'],
  'Entertainment': ['movie', 'cinema', 'streaming', 'spotify', 'netflix', 'game', 'concert'],
  'Dining': ['restaurant', 'cafe', 'pizza', 'burger', 'chaat', 'biryani', 'food court'],
  'Healthcare': ['hospital', 'doctor', 'clinic', 'pharmacy', 'medical'],
  'Shopping': ['clothing', 'apparel', 'mall', 'fashion', 'shoes', 'dress']
}

function categorizeTransaction(merchant: string, description: string): { category: string; confidence: number } {
  const text = `${merchant} ${description}`.toLowerCase()
  
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        return { category, confidence: 0.95 }
      }
    }
  }
  
  return { category: 'Other', confidence: 0.4 }
}

export default function CSVUploadWithAI({ onUpload, onUploadComplete, userId, isDark }: CSVUploadWithAIProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [preview, setPreview] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)
  const [fileName, setFileName] = useState<string>('')
  const [showAllTransactions, setShowAllTransactions] = useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setLoading(true)
    setFileName(file.name)

    try {
      const text = await file.text()
      const lines = text.trim().split('\n').slice(1) // Skip header

      const parsed: Transaction[] = lines
        .filter(line => line.trim())
        .map((line, idx) => {
          const [date, amount, description] = line.split(',').map(s => s.trim())
          const merchant = description.split(' ')[0] || 'Unknown'
          const { category, confidence } = categorizeTransaction(merchant, description)

          return {
            date,
            amount: parseFloat(amount),
            description,
            merchant,
            category,
            confidence
          }
        })

      setTransactions(parsed)
      setPreview(parsed.slice(0, 5))
      setShowAllTransactions(false)
    } catch (err) {
      console.error('CSV parse error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async () => {
    if (!transactions.length) return

    setLoading(true)
    try {
      const response = await fetch('/api/transactions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, transactions })
      }).catch(() => null)

      if (response?.ok) {
        const data = await response.json()
        console.log('Uploaded:', data)
      }

      onUpload?.(transactions)
      
      // Reset form
      setTransactions([])
      setPreview([])
      setFileName('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      
      // Notify parent that upload is complete - they should refetch data
      onUploadComplete?.()
    } catch (err) {
      console.error('Upload error:', err)
    } finally {
      setLoading(false)
    }
  }

  const totalSpend = transactions.reduce((sum, tx) => sum + tx.amount, 0)
  const categoryStats = transactions.reduce((acc: Record<string, number>, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.amount
    return acc
  }, {})

  const bgClass = isDark ? 'bg-gray-800' : 'bg-gray-50'
  const textClass = isDark ? 'text-white' : 'text-nearblack'
  const subTextClass = isDark ? 'text-gray-400' : 'text-gray-600'
  const borderClass = isDark ? 'border-gray-700' : 'border-gray-200'
  const hoverClass = isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <Card variant="elevated" isDark={isDark}>
        <h3 className={`text-lg font-semibold ${textClass} mb-4`}>Import Transactions</h3>
        
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition group ${borderClass} ${isDark ? 'hover:border-gray-600' : 'hover:border-nearblack'}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload CSV file"
          />
          
          <div className="flex flex-col items-center gap-3">
            <svg className={`w-12 h-12 transition ${isDark ? 'text-gray-600 group-hover:text-gray-500' : 'text-gray-400 group-hover:text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <div>
              <p className={`text-sm font-medium ${textClass}`}>Click to upload CSV</p>
              <p className={`text-xs ${subTextClass} mt-1`}>or drag and drop</p>
            </div>
            {fileName && (
              <p className="text-xs text-green-600 font-medium mt-2">✓ {fileName}</p>
            )}
          </div>
        </div>

        {transactions.length > 0 && (
          <div className={`mt-4 p-3 rounded-lg border ${isDark ? 'bg-blue-900/30 border-blue-800 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
            <p className="text-sm">
              📊 <strong>{transactions.length}</strong> transactions detected and auto-categorized
            </p>
          </div>
        )}
      </Card>

      {/* Stats Section */}
      {transactions.length > 0 && (
        <Card isDark={isDark}>
          <h3 className={`text-lg font-semibold ${textClass} mb-4`}>Transaction Summary</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className={`p-4 rounded-lg ${bgClass}`}>
              <p className={`text-sm ${subTextClass}`}>Total Spend</p>
              <p className={`text-2xl font-bold font-mono ${textClass}`}>₹{totalSpend.toLocaleString()}</p>
            </div>
            <div className={`p-4 rounded-lg ${bgClass}`}>
              <p className={`text-sm ${subTextClass}`}>Number of Transactions</p>
              <p className={`text-2xl font-bold ${textClass}`}>{transactions.length}</p>
            </div>
          </div>

          <div className={`p-4 rounded-lg ${bgClass}`}>
            <p className={`text-sm font-semibold ${textClass} mb-3`}>By Category</p>
            <div className="space-y-2">
              {Object.entries(categoryStats).map(([cat, amount]) => (
                <div key={cat} className="flex justify-between items-center">
                  <span className={`text-sm ${subTextClass}`}>{cat}</span>
                  <span className={`font-mono font-medium ${textClass}`}>₹{(amount as number).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Preview Section */}
      {preview.length > 0 && !showAllTransactions && (
        <Card isDark={isDark}>
          <h3 className={`text-lg font-semibold ${textClass} mb-4`}>Preview (First 5 of {transactions.length})</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${borderClass}`}>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Date</th>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Amount</th>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Merchant</th>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Category</th>
                  <th className={`text-center py-2 px-2 font-semibold ${textClass}`}>AI Confidence</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((tx, idx) => (
                  <tr key={idx} className={`border-b ${borderClass} ${hoverClass}`}>
                    <td className={`py-3 px-2 ${subTextClass}`}>{tx.date}</td>
                    <td className={`py-3 px-2 font-mono ${textClass}`}>₹{tx.amount.toFixed(2)}</td>
                    <td className={`py-3 px-2 ${subTextClass} text-xs`}>{tx.merchant}</td>
                    <td className="py-3 px-2">
                      <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${isDark ? 'bg-white text-nearblack' : 'bg-nearblack text-white'}`}>
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span className={`text-xs font-semibold ${
                        tx.confidence > 0.8 ? 'text-green-600' : tx.confidence > 0.5 ? 'text-yellow-600' : 'text-orange-600'
                      }`}>
                        {Math.round(tx.confidence * 100)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6">
            {transactions.length > 5 && (
              <button
                onClick={() => setShowAllTransactions(true)}
                className={`flex-1 py-2 font-semibold rounded-lg transition border ${isDark ? 'border-gray-600 text-white hover:bg-gray-800' : 'border-gray-300 text-nearblack hover:bg-gray-50'}`}
              >
                View All {transactions.length} Transactions →
              </button>
            )}
            <button
              onClick={handleUpload}
              disabled={loading}
              className={`flex-1 py-2 font-semibold rounded-lg transition ${isDark ? 'bg-white text-nearblack hover:bg-gray-100' : 'bg-nearblack text-white hover:bg-black'} disabled:opacity-50`}
            >
              {loading ? 'Uploading...' : 'Upload All'}
            </button>
          </div>
        </Card>
      )}

      {/* All Transactions View */}
      {showAllTransactions && (
        <Card isDark={isDark}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-lg font-semibold ${textClass}`}>All {transactions.length} Transactions</h3>
            <button
              onClick={() => setShowAllTransactions(false)}
              className={`text-sm font-medium ${subTextClass} hover:${isDark ? 'text-white' : 'text-nearblack'}`}
            >
              ← Back to Preview
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${borderClass}`}>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Date</th>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Amount</th>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Description</th>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Merchant</th>
                  <th className={`text-left py-2 px-2 font-semibold ${textClass}`}>Category</th>
                  <th className={`text-center py-2 px-2 font-semibold ${textClass}`}>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx, idx) => (
                  <tr key={idx} className={`border-b ${borderClass} ${hoverClass}`}>
                    <td className={`py-2 px-2 ${subTextClass}`}>{tx.date}</td>
                    <td className={`py-2 px-2 font-mono font-semibold ${textClass}`}>₹{tx.amount.toFixed(2)}</td>
                    <td className={`py-2 px-2 ${subTextClass} text-xs max-w-xs truncate`}>{tx.description}</td>
                    <td className={`py-2 px-2 ${subTextClass} text-xs`}>{tx.merchant}</td>
                    <td className="py-2 px-2">
                      <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${isDark ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-700'}`}>
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span className={`text-xs font-semibold ${
                        tx.confidence > 0.8 ? 'text-green-600' : tx.confidence > 0.5 ? 'text-yellow-600' : 'text-orange-600'
                      }`}>
                        {Math.round(tx.confidence * 100)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => setShowAllTransactions(false)}
              className={`flex-1 py-2 font-semibold rounded-lg transition border ${isDark ? 'border-gray-600 text-white hover:bg-gray-800' : 'border-gray-300 text-nearblack hover:bg-gray-50'}`}
            >
              ← Back
            </button>
            <button
              onClick={handleUpload}
              disabled={loading}
              className={`flex-1 py-2 font-semibold rounded-lg transition ${isDark ? 'bg-white text-nearblack hover:bg-gray-100' : 'bg-nearblack text-white hover:bg-black'} disabled:opacity-50`}
            >
              {loading ? 'Uploading...' : 'Upload to Dashboard'}
            </button>
            <button
              onClick={() => {
                setTransactions([])
                setPreview([])
                setFileName('')
                setShowAllTransactions(false)
                if (fileInputRef.current) fileInputRef.current.value = ''
              }}
              className={`flex-1 py-2 font-semibold rounded-lg transition border ${isDark ? 'border-red-700 text-red-400 hover:bg-red-900/20' : 'border-red-200 text-red-700 hover:bg-red-50'}`}
            >
              Clear
            </button>
          </div>
        </Card>
      )}
    </div>
  )
}

