import React, { useState } from 'react'
import { motion } from 'framer-motion'
import Card from '../components/Card'

interface LoginProps {
  onLogin: (userData: { user_id: string; name: string; email: string }) => void
  onSwitchToRegister: () => void
}

export default function Login({ onLogin, onSwitchToRegister }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // For now, we'll verify against registered users
      // In a real app, this would be a proper login endpoint
      const response = await fetch('/api/user-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('user_id', data.user_id)
        localStorage.setItem('user_email', data.email)
        localStorage.setItem('user_name', data.name)
        localStorage.setItem('auth_token', data.token)
        
        onLogin({ user_id: data.user_id, name: data.name, email: data.email })
      } else {
        const errData = await response.json()
        setError(errData.error || 'Login failed')
      }
    } catch (err) {
      setError('Network error. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-nearblack dark:from-gray-900 dark:to-nearblack flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-700 bg-nearblack dark:bg-gray-900">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-white">SaveMore</h1>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <Card variant="elevated">
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl font-bold text-white dark:text-white mb-2">Welcome Back</h2>
                <p className="text-gray-300 dark:text-gray-400">Sign in to your account</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-white dark:text-gray-200 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-4 py-3 border border-gray-600 dark:border-gray-600 bg-gray-800 dark:bg-gray-800 text-white dark:text-white placeholder-gray-500 dark:placeholder-gray-500 rounded-lg focus:border-white focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white dark:text-gray-200 mb-2">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-4 py-3 pr-10 border border-gray-600 dark:border-gray-600 bg-gray-800 dark:bg-gray-800 text-white dark:text-white placeholder-gray-500 dark:placeholder-gray-500 rounded-lg focus:border-white focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3.5 text-gray-400 hover:text-white transition"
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
                </div>

                {error && (
                  <div className="p-3 bg-red-900 border border-red-700 rounded-lg text-red-200 text-sm dark:bg-red-900 dark:border-red-700 dark:text-red-200">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-white dark:bg-white text-nearblack dark:text-nearblack font-semibold rounded-lg hover:bg-gray-100 dark:hover:bg-gray-100 transition disabled:opacity-50"
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-600"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-gray-800 text-gray-400">or</span>
                </div>
              </div>

              <button
                onClick={onSwitchToRegister}
                className="w-full py-3 border border-gray-600 dark:border-gray-600 text-white dark:text-white font-semibold rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800 transition"
              >
                Create New Account
              </button>

              <p className="text-center text-sm text-gray-400 dark:text-gray-500">
                Demo: Use any registered email and password to sign in
              </p>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
