import React from 'react'
import { motion } from 'framer-motion'

interface SplashProps {
  onLogin: () => void
  onRegister: () => void
}

export default function Splash({ onLogin, onRegister }: SplashProps){
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-gray-900 to-nearblack dark:from-gray-900 dark:to-nearblack">
      <motion.div 
        initial={{ opacity: 0, scale: 0.85 }} 
        animate={{ opacity: 1, scale: 1 }} 
        transition={{ duration: 1, ease: 'easeOut' }}
        className="text-center px-4"
      >
        {/* Logo/Wordmark */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="mb-8"
        >
          <h1 className="text-6xl md:text-7xl font-bold text-white tracking-tight">
            SaveMore
          </h1>
        </motion.div>

        {/* Subtitle with animated line */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="space-y-4 mb-12"
        >
          <p className="text-lg text-gray-300 tracking-wide font-light">
            Smart budgeting powered by AI
          </p>
          <div className="w-12 h-1 bg-white mx-auto rounded-full" />
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="space-y-3"
        >
          <button
            onClick={onRegister}
            className="w-48 py-3 bg-white text-nearblack font-semibold rounded-lg hover:bg-gray-100 transition"
          >
            Create New Account
          </button>
          <button
            onClick={onLogin}
            className="w-48 py-3 border border-white text-white font-semibold rounded-lg hover:bg-white hover:text-nearblack transition"
          >
            Sign In
          </button>
        </motion.div>
      </motion.div>
    </div>
  )
}
