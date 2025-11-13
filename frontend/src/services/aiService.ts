// AI Service using Gemini API

export interface AIResponse {
  suggestions: string
  analysis: string
  recommendations: string[]
}

export async function callGeminiAPI(
  prompt: string,
  transactionContext: string
): Promise<AIResponse> {
  // Get API key from environment
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || ''

  if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey === 'your_actual_key_here') {
    console.warn('VITE_GEMINI_API_KEY not configured or using placeholder', { apiKey })
    return {
      suggestions: 'Please configure your Gemini API key',
      analysis: 'Add your Gemini API key to frontend/.env as VITE_GEMINI_API_KEY',
      recommendations: ['1. Visit https://ai.google.dev', '2. Get your API key', '3. Add it to frontend/.env', '4. Restart the dev server']
    }
  }

  try {
    // Only proceed if we have transaction context
    if (transactionContext.includes('No transactions') || !transactionContext.trim()) {
      return {
        suggestions: 'Please upload transaction data first to get AI insights',
        analysis: 'No transaction data available. Upload a CSV file to see spending analysis.',
        recommendations: ['1. Go to Dashboard', '2. Click "Import Transactions"', '3. Upload your CSV file', '4. Then ask questions about your spending']
      }
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are a financial advisor analyzing real transaction data.

IMPORTANT: The user has provided actual transaction data below. Analyze this data and respond directly to their question.

TRANSACTION DATA:
${transactionContext}

USER QUESTION: ${prompt}

Provide a helpful response based on the transaction data above. Be specific and reference amounts, categories, and patterns from the data and no need to use any markdown formatting in the response.`
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
          }
        })
      }
    )

    // Handle non-OK responses gracefully. If model is overloaded, provide a generic fallback.
    if (!response.ok) {
      const status = response.status
      const errorData = await response.json().catch(() => ({}))
      console.error('Gemini API error response:', { status, data: errorData })
      if (status === 503 || status === 429) {
        console.warn('Gemini API overloaded (status ' + status + '). Returning generic advice.')
        // Attempt to extract total spend from transactionContext for a contextual fallback
        const totalMatch = transactionContext.match(/\*\*Total Spend\*\*: ₹?([0-9,\.]+)/)
        const total = totalMatch ? parseFloat(totalMatch[1].replace(/,/g, '')) : null
        const generic = generateGenericAdvice(total)
        console.log('AI overload')
        return generic
      }
      throw new Error(`API returned ${status}: ${JSON.stringify(errorData)}`)
    }

    const data = await response.json()
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    
    console.log('Raw AI response:', content)
    
    // Try to parse as JSON if it looks like JSON, otherwise return as text
    if (content.includes('{') && content.includes('}')) {
      try {
        const parsed = JSON.parse(content)
        return {
          suggestions: typeof parsed.suggestions === 'string' ? parsed.suggestions : JSON.stringify(parsed.suggestions),
          analysis: parsed.analysis || content,
          recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [content]
        }
      } catch {
        // If JSON parsing fails, return the content as is
        return {
          suggestions: content,
          analysis: content,
          recommendations: []
        }
      }
    }
    
    // If not JSON, just return the content directly
    return {
      suggestions: content,
      analysis: content,
      recommendations: []
    }
  } catch (error) {
    console.error('Gemini API error:', error)
    // If network or other error (including occasional model overload), return fallback advice
    console.log('AI overload')
    // Try to extract total from context
    const totalMatch = transactionContext.match(/\*\*Total Spend\*\*: ₹?([0-9,\.]+)/)
    const total = totalMatch ? parseFloat(totalMatch[1].replace(/,/g, '')) : null
    return generateGenericAdvice(total)
  }
}

export function formatTransactionsForContext(transactions: any[]): string {
  if (!transactions.length) return 'No transactions available'

  const byCategory = transactions.reduce((acc: any, tx: any) => {
    const cat = tx.category || 'Other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(tx)
    return acc
  }, {})

  let context = '# Transaction Summary\n\n'
  
  for (const [category, txs] of Object.entries(byCategory)) {
    const total = (txs as any[]).reduce((sum, tx) => sum + (tx.amount || 0), 0)
    const count = (txs as any[]).length
    context += `**${category}**: ₹${total.toFixed(2)} (${count} transactions)\n`
  }

  const total = transactions.reduce((sum, tx) => sum + (tx.amount || 0), 0)
  context += `\n**Total Spend**: ₹${total.toFixed(2)}\n`
  
  return context
}

function generateGenericAdvice(total: number | null) {
  const spendText = total ? `Your reported total spend is ₹${Math.round(total).toLocaleString()}.` : 'No total spend available.'
  const suggestions = `AI is currently unavailable. ${spendText} Here are some generic recommendations:\n1) Review top 3 categories and trim discretionary spend by 10-20%.\n2) Prioritize essential bills (rent, utilities).\n3) Set an emergency buffer of at least one month of expenses.`
  return {
    suggestions,
    analysis: suggestions,
    recommendations: [
      'Reduce discretionary spending by 10%',
      'Prioritize essential bills (rent, utilities)',
      'Build emergency buffer of one month expenses'
    ]
  }
}
