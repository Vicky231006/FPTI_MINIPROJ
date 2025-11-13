import React from 'react'

interface CardProps {
  children: React.ReactNode
  variant?: 'default' | 'elevated' | 'flat'
  className?: string
  isDark?: boolean
}

export default function Card({ children, variant = 'default', className = '', isDark = false }: CardProps) {
  const baseStyles = 'rounded-xl p-6 transition-all duration-200'
  
  const variants = {
    default: isDark 
      ? 'bg-gray-900 border border-gray-800 shadow-sm hover:shadow-md' 
      : 'bg-white border border-gray-100 shadow-sm hover:shadow-md',
    elevated: isDark
      ? 'bg-gray-900 border border-gray-800 shadow-md hover:shadow-lg'
      : 'bg-white border border-gray-100 shadow-md hover:shadow-lg',
    flat: isDark
      ? 'bg-gray-800 border border-gray-800'
      : 'bg-gray-50 border border-gray-100'
  }

  return (
    <div className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </div>
  )
}

