import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (storedUser) {
      const userData = JSON.parse(storedUser)
      setUser(userData)
      axios.defaults.headers.common['Authorization'] = `Bearer ${userData.token}`
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const { data } = await axios.post('/api/auth/login', { email, password })
      setUser(data)
      localStorage.setItem('user', JSON.stringify(data))
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
      return data
    } catch (error) {
      if (error.code === 'ERR_NETWORK') {
        toast.error('Cannot connect to server. Please check if backend is running.')
      }
      throw error
    }
  }

  const register = async (name, email, password, role) => {
    try {
      const { data } = await axios.post('/api/auth/register', { name, email, password, role })
      setUser(data)
      localStorage.setItem('user', JSON.stringify(data))
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
      return data
    } catch (error) {
      if (error.code === 'ERR_NETWORK') {
        toast.error('Cannot connect to server. Please check if backend is running.')
      }
      throw error
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('user')
    delete axios.defaults.headers.common['Authorization']
  }

  const hasPermission = (permission) => {
    if (!user) return false
    if (user.role === 'admin') return true
    return user.permissions?.[permission] || false
  }

  const isAdmin = () => user?.role === 'admin'
  const isHR = () => user?.role === 'hr' || user?.role === 'admin'
  const isManager = () => ['admin', 'hr', 'manager'].includes(user?.role)

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      register, 
      logout, 
      loading,
      hasPermission,
      isAdmin,
      isHR,
      isManager
    }}>
      {children}
    </AuthContext.Provider>
  )
}
