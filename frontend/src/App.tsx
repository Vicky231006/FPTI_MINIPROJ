import React, { useEffect, useState } from 'react'
import Splash from './pages/Splash'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import BudgetSuggestion from './pages/BudgetSuggestion'
import Alerts from './pages/Alerts'

export default function App(){
  const [page, setPage] = useState('splash')
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null)
  const [isDark, setIsDark] = useState(true)

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUserId = localStorage.getItem('user_id')
    const savedName = localStorage.getItem('user_name')
    const savedEmail = localStorage.getItem('user_email')
    
    const savedTheme = localStorage.getItem('theme')
    const isDarkMode = savedTheme ? savedTheme === 'dark' : true // Default to dark mode
    setIsDark(isDarkMode)
    applyTheme(isDarkMode)

    if (savedUserId && savedName && savedEmail) {
      setUser({ id: savedUserId, name: savedName, email: savedEmail })
      setPage('dashboard')
    } else {
      // Auto-redirect splash after 1.8s
      const timer = setTimeout(() => setPage('splash'), 1800)
      return () => clearTimeout(timer)
    }
  }, [])

  const applyTheme = (dark: boolean) => {
    const html = document.documentElement
    if (dark) {
      html.classList.add('dark')
      document.body.classList.add('dark')
    } else {
      html.classList.remove('dark')
      document.body.classList.remove('dark')
    }
  }

  const toggleTheme = () => {
    const newDark = !isDark
    setIsDark(newDark)
    applyTheme(newDark)
    localStorage.setItem('theme', newDark ? 'dark' : 'light')
  }

  const handleRegister = (userData: { user_id: string; name: string; email: string }) => {
    setUser({ id: userData.user_id, name: userData.name, email: userData.email })
    setPage('dashboard')
  }

  const handleLogin = (userData: { user_id: string; name: string; email: string }) => {
    setUser({ id: userData.user_id, name: userData.name, email: userData.email })
    setPage('dashboard')
  }

  const handleLogout = () => {
    // Clear user auth
    localStorage.removeItem('user_id')
    localStorage.removeItem('user_name')
    localStorage.removeItem('user_email')
    localStorage.removeItem('auth_token')
    
    // Clear dashboard state for all users
    localStorage.removeItem('lastCSVUploadTime')
    // Note: Dashboard-specific keys use user.id, so they'll be gone when user logs out
    // But we can clear them explicitly if needed:
    if (user) {
      localStorage.removeItem(`dashboard_income_${user.id}`)
      localStorage.removeItem(`dashboard_savings_${user.id}`)
      localStorage.removeItem(`dashboard_spend_${user.id}`)
      localStorage.removeItem(`dashboard_categories_${user.id}`)
      localStorage.removeItem(`dashboard_csvUploaded_${user.id}`)
    }
    
    setUser(null)
    setPage('splash')
  }

  // Single render tree that responds to isDark prop
  return (
    <div className={isDark ? 'dark' : ''}>
      <div className={`min-h-screen font-sans ${isDark ? 'bg-nearblack text-white' : 'bg-white text-nearblack'}`}>
        {page === 'splash' && (
          <Splash 
            onLogin={() => setPage('login')} 
            onRegister={() => setPage('onboarding')} 
          />
        )}
        {page === 'login' && (
          <Login 
            onLogin={handleLogin} 
            onSwitchToRegister={() => setPage('onboarding')} 
          />
        )}
        {page === 'onboarding' && <Onboarding onRegister={handleRegister} />}
        {page === 'dashboard' && user && (
          <Dashboard 
            user={user} 
            onGotoBudget={() => setPage('budget')} 
            onGotoAlerts={() => setPage('alerts')}
            onLogout={handleLogout}
            onToggleTheme={toggleTheme}
            isDark={isDark}
          />
        )}
        {page === 'budget' && user && (
          <BudgetSuggestion 
            user={user} 
            onBack={() => setPage('dashboard')}
            onToggleTheme={toggleTheme}
            isDark={isDark}
          />
        )}
        {page === 'alerts' && user && (
          <Alerts
            user={user}
            onBack={() => setPage('dashboard')}
            onToggleTheme={toggleTheme}
            isDark={isDark}
          />
        )}
      </div>
    </div>
  )
}
