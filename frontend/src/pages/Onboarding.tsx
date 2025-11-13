import React, { useState } from 'react'
import { motion } from 'framer-motion'
import Card from '../components/Card'

interface OnboardingProps {
  onRegister: (userData: { user_id: string; name: string; email: string }) => void
}

export default function Onboarding({ onRegister }: OnboardingProps) {
  const [step, setStep] = useState(1)
  const [isDark, setIsDark] = useState(true) // Get from parent or default to dark
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    contact: '',
    password: '',
    passwordConfirm: '',
    monthly_income: '',
    income_cadence: 'monthly',
    savings_goal_pct: '20',
    risk_tolerance: 'moderate'
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  // Detect dark mode from document
  React.useEffect(() => {
    const darkMode = document.documentElement.classList.contains('dark')
    setIsDark(darkMode)
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const validateStep1 = () => {
    if (!formData.name || !formData.email || !formData.contact) {
      setError('Please fill in all fields')
      return false
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Invalid email address')
      return false
    }
    setError('')
    return true
  }

  const validateStep2 = () => {
    if (!formData.password || formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return false
    }
    if (formData.password !== formData.passwordConfirm) {
      setError('Passwords do not match')
      return false
    }
    setError('')
    return true
  }

  const validateStep3 = () => {
    if (!formData.monthly_income || parseFloat(formData.monthly_income) <= 0) {
      setError('Please enter a valid income amount')
      return false
    }
    setError('')
    return true
  }

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2)
    else if (step === 2 && validateStep2()) setStep(3)
    else if (step === 3 && validateStep3()) setStep(4)
  }

  const handleSubmit = async () => {
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          contact: formData.contact,
          password: formData.password,
          monthly_income: parseFloat(formData.monthly_income),
          savings_goal_pct: parseInt(formData.savings_goal_pct),
          income_cadence: formData.income_cadence,
          risk_tolerance: formData.risk_tolerance
        })
      })

      if (response.ok) {
        const data = await response.json()
        // Save to localStorage
        localStorage.setItem('user_id', data.user_id)
        localStorage.setItem('user_email', data.email)
        localStorage.setItem('user_name', data.name)
        localStorage.setItem('auth_token', data.token)
        
        onRegister({ user_id: data.user_id, name: data.name, email: data.email })
      } else {
        const errData = await response.json()
        setError(errData.error || 'Registration failed')
      }
    } catch (err) {
      setError('Network error. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const bgGradient = isDark ? 'from-gray-900 to-nearblack' : 'from-gray-50 to-white'
  const headerBg = isDark ? 'bg-nearblack' : 'bg-white'
  const headerBorder = isDark ? 'border-gray-700' : 'border-gray-200'
  const headerText = isDark ? 'text-white' : 'text-nearblack'

  return (
    <div className={`min-h-screen bg-gradient-to-b ${bgGradient}`}>
      {/* Header */}
      <header className={`border-b ${headerBorder} ${headerBg}`}>
        <div className="max-w-2xl mx-auto px-6 py-4">
          <h1 className={`text-2xl font-bold ${headerText}`}>SaveMore</h1>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Progress Indicator */}
        <div className="mb-12">
          <div className="flex justify-between mb-4">
            {[1, 2, 3, 4].map(i => (
              <div
                key={i}
                className={`flex-1 h-1 mx-1 rounded-full transition-all ${
                  i <= step ? (isDark ? 'bg-white' : 'bg-nearblack') : (isDark ? 'bg-gray-600' : 'bg-gray-300')
                }`}
              />
            ))}
          </div>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} text-center`}>Step {step} of 4</p>
        </div>

        {/* Step Content */}
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
        >
          <Card variant="elevated">
            {/* Step 1: Personal Info */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} mb-2`}>Let's get started</h2>
                  <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Tell us about yourself</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="John Doe"
                      className={`w-full px-4 py-3 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                          : 'bg-white border-gray-300 text-nearblack placeholder-gray-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      className={`w-full px-4 py-3 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                          : 'bg-white border-gray-300 text-nearblack placeholder-gray-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Contact Number</label>
                    <input
                      type="tel"
                      name="contact"
                      value={formData.contact}
                      onChange={handleChange}
                      placeholder="+91 98765 43210"
                      className={`w-full px-4 py-3 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                          : 'bg-white border-gray-300 text-nearblack placeholder-gray-400'
                      }`}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Security */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} mb-2`}>Create Password</h2>
                  <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Secure your account</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className={`w-full px-4 py-3 pr-10 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                          isDark
                            ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                            : 'bg-white border-gray-300 text-nearblack placeholder-gray-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={`absolute right-3 top-3.5 transition ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-nearblack'}`}
                      >
                        {showPassword ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-4.803m5.596-3.856a3.375 3.375 0 11-4.753 4.753m4.753-4.753L3.596 3.596m16.807 16.807a9.96 9.96 0 01-1.563 4.803M12 5c4.478 0 8.268 2.943 9.543 7a10.05 10.05 0 01-.9 1.8" />
                          </svg>
                        )}
                      </button>
                    </div>
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>At least 6 characters</p>
                  </div>

                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Confirm Password</label>
                    <div className="relative">
                      <input
                        type={showPasswordConfirm ? "text" : "password"}
                        name="passwordConfirm"
                        value={formData.passwordConfirm}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className={`w-full px-4 py-3 pr-10 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                          isDark
                            ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                            : 'bg-white border-gray-300 text-nearblack placeholder-gray-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                        className={`absolute right-3 top-3.5 transition ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-nearblack'}`}
                      >
                        {showPasswordConfirm ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-4.803m5.596-3.856a3.375 3.375 0 11-4.753 4.753m4.753-4.753L3.596 3.596m16.807 16.807a9.96 9.96 0 01-1.563 4.803M12 5c4.478 0 8.268 2.943 9.543 7a10.05 10.05 0 01-.9 1.8" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Financial Info */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} mb-2`}>Your Financial Profile</h2>
                  <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Help us understand your finances</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Monthly Income (₹)</label>
                    <input
                      type="number"
                      name="monthly_income"
                      value={formData.monthly_income}
                      onChange={handleChange}
                      placeholder="50000"
                      className={`w-full px-4 py-3 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                          : 'bg-white border-gray-300 text-nearblack placeholder-gray-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Income Frequency</label>
                    <select
                      name="income_cadence"
                      value={formData.income_cadence}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white'
                          : 'bg-white border-gray-300 text-nearblack'
                      }`}
                    >
                      <option value="monthly">Monthly</option>
                      <option value="weekly">Weekly</option>
                      <option value="daily">Daily (Freelancer)</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'} mb-2`}>Savings Goal (%)</label>
                    <input
                      type="number"
                      name="savings_goal_pct"
                      value={formData.savings_goal_pct}
                      onChange={handleChange}
                      min="5"
                      max="50"
                      className={`w-full px-4 py-3 border rounded-lg focus:border-blue-500 focus:outline-none transition ${
                        isDark
                          ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                          : 'bg-white border-gray-300 text-nearblack placeholder-gray-400'
                      }`}
                    />
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                      You'll save ₹{Math.round((parseFloat(formData.monthly_income) || 0) * (parseInt(formData.savings_goal_pct) || 20) / 100)}/month
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Risk Tolerance */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-nearblack'} mb-2`}>Risk Profile</h2>
                  <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>How comfortable are you with spending variability?</p>
                </div>

                <div className="space-y-4">
                  {[
                    {
                      value: 'conservative',
                      title: '🛡️ Conservative',
                      desc: 'I prefer higher budgets with more buffer'
                    },
                    {
                      value: 'moderate',
                      title: '⚖️ Moderate',
                      desc: 'Balanced approach (Recommended)'
                    },
                    {
                      value: 'aggressive',
                      title: '🚀 Aggressive',
                      desc: 'I want tighter budgets to maximize savings'
                    }
                  ].map(option => (
                    <button
                      key={option.value}
                      onClick={() => setFormData(prev => ({ ...prev, risk_tolerance: option.value }))}
                      className={`w-full p-4 border-2 rounded-lg text-left transition ${
                        formData.risk_tolerance === option.value
                          ? isDark
                            ? 'border-white bg-white text-nearblack'
                            : 'border-nearblack bg-nearblack text-white'
                          : isDark
                          ? 'border-gray-600 text-white hover:border-gray-500'
                          : 'border-gray-300 text-nearblack hover:border-gray-400'
                      }`}
                    >
                      <p className="font-semibold">{option.title}</p>
                      <p className={`text-sm ${
                        formData.risk_tolerance === option.value 
                          ? (isDark ? 'text-gray-700' : 'text-gray-300')
                          : (isDark ? 'text-gray-400' : 'text-gray-600')
                      }`}>
                        {option.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className={`mt-6 p-3 border rounded-lg text-sm ${
                isDark
                  ? 'bg-red-900/30 border-red-800 text-red-300'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}>
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-8 flex gap-4">
              {step > 1 && (
                <button
                  onClick={() => setStep(step - 1)}
                  disabled={loading}
                  className={`flex-1 py-3 font-semibold rounded-lg transition disabled:opacity-50 ${
                    isDark
                      ? 'border border-gray-600 text-white hover:bg-gray-800'
                      : 'border border-gray-300 text-nearblack hover:bg-gray-50'
                  }`}
                >
                  Back
                </button>
              )}
              {step < 4 && (
                <button
                  onClick={handleNext}
                  disabled={loading}
                  className={`flex-1 py-3 font-semibold rounded-lg transition disabled:opacity-50 ${
                    isDark
                      ? 'bg-white text-nearblack hover:bg-gray-100'
                      : 'bg-nearblack text-white hover:bg-black'
                  }`}
                >
                  Continue
                </button>
              )}
              {step === 4 && (
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className={`flex-1 py-3 font-semibold rounded-lg transition disabled:opacity-50 ${
                    isDark
                      ? 'bg-white text-nearblack hover:bg-gray-100'
                      : 'bg-nearblack text-white hover:bg-black'
                  }`}
                >
                  {loading ? 'Creating Account...' : 'Create Account & Get Started'}
                </button>
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
