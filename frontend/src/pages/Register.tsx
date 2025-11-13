import React, { useState } from 'react'
import Card from '../components/Card'

interface RegisterProps {
  onRegister: (user: { id: string; name: string; email: string }) => void
}

export default function Register({ onRegister }: RegisterProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    contact: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Mock registration (in production, hit backend)
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      }).catch(() => null)

      if (response && response.ok) {
        const data = await response.json()
        onRegister({ id: data.user_id, name: formData.name, email: formData.email })
      } else {
        // Mock success
        const mockId = 'user_' + Math.random().toString(36).substr(2, 9)
        onRegister({ id: mockId, name: formData.name, email: formData.email })
      }
    } catch (err) {
      setError('Registration failed. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-nearblack mb-2">SaveMore</h1>
          <p className="text-gray-500 text-sm tracking-wide">Smart budgeting for everyone</p>
        </div>

        {/* Form Card */}
        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name */}
            <div>
              <label className="block text-sm font-semibold text-nearblack mb-2">Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="John Doe"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-nearblack placeholder-gray-400 focus:outline-none focus:border-nearblack transition"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-nearblack mb-2">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="you@example.com"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-nearblack placeholder-gray-400 focus:outline-none focus:border-nearblack transition"
              />
            </div>

            {/* Contact */}
            <div>
              <label className="block text-sm font-semibold text-nearblack mb-2">Contact Number</label>
              <input
                type="tel"
                name="contact"
                value={formData.contact}
                onChange={handleChange}
                required
                placeholder="+91 98765 43210"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-nearblack placeholder-gray-400 focus:outline-none focus:border-nearblack transition"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-nearblack mb-2">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder="••••••••"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-nearblack placeholder-gray-400 focus:outline-none focus:border-nearblack transition"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-nearblack text-white font-semibold rounded-lg hover:bg-black transition disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

            {/* Footer */}
            <p className="text-xs text-gray-500 text-center mt-6">
              By signing up, you agree to our Terms of Service and Privacy Policy
            </p>
          </form>
        </Card>
      </div>
    </div>
  )
}
