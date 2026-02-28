import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineUser, HiOutlineEye, HiOutlineEyeOff, HiOutlineShieldCheck } from 'react-icons/hi'

export default function Login() {
  const [isRegister, setIsRegister] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'employee' })
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.email || !formData.password) {
      toast.error('Please fill all required fields')
      return
    }
    if (isRegister && !formData.name) {
      toast.error('Please enter your name')
      return
    }
    setLoading(true)
    try {
      if (isRegister) {
        await register(formData.name, formData.email, formData.password, formData.role)
        toast.success('Account created successfully!')
      } else {
        await login(formData.email, formData.password)
        toast.success('Login successful!')
      }
      navigate('/')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Authentication failed. Please try again.')
    }
    setLoading(false)
  }

  const handleDemoLogin = async (role) => {
    const credentials = {
      admin: { email: 'admin@vanavya.com', password: 'admin123' },
      hr: { email: 'hr@vanavya.com', password: 'hr123' },
      employee: { email: 'employee@vanavya.com', password: 'emp123' }
    }
    setFormData({ ...formData, ...credentials[role] })
    setLoading(true)
    try {
      await login(credentials[role].email, credentials[role].password)
      toast.success(`Logged in as ${role.toUpperCase()}`)
      navigate('/')
    } catch (error) {
      toast.error('Demo login failed. Please start the backend server.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-40 h-40 bg-white rounded-full -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute top-1/4 right-0 w-60 h-60 bg-white rounded-full translate-x-1/3"></div>
        <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-white rounded-full translate-y-1/2"></div>
      </div>
      
      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-3 mb-3">
            <div className="bg-white p-2 rounded-2xl shadow-lg">
              <img src="/vanwa.png" alt="Vanavya" className="w-12 h-12 object-contain" />
            </div>
            <div className="text-left">
              <span className="text-3xl font-bold text-white block">Vanavya</span>
              <span className="text-primary-200 text-sm">HRMS</span>
            </div>
          </div>
          <p className="text-primary-200">Human Resource Management System</p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header tabs */}
          <div className="flex border-b border-gray-100">
            <button
              onClick={() => setIsRegister(false)}
              className={`flex-1 py-4 text-center font-medium transition-all ${!isRegister ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsRegister(true)}
              className={`flex-1 py-4 text-center font-medium transition-all ${isRegister ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Register
            </button>
          </div>

          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {isRegister && (
                <div className="animate-slide-down">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <div className="relative">
                    <HiOutlineUser className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input pl-10"
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                  <HiOutlineMail className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input pl-10"
                    placeholder="you@company.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <HiOutlineLockClosed className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="input pl-10 pr-10"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <HiOutlineEyeOff className="w-5 h-5" /> : <HiOutlineEye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {isRegister && (
                <div className="animate-slide-down">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <div className="relative">
                    <HiOutlineShieldCheck className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="input pl-10"
                    >
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      <option value="hr">HR</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
              )}

              {!isRegister && (
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-600">Remember me</span>
                  </label>
                  <button type="button" className="text-sm text-primary-600 hover:underline">
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn btn-primary py-3 justify-center text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Processing...
                  </span>
                ) : (isRegister ? 'Create Account' : 'Sign In')}
              </button>
            </form>

            {/* Quick Demo Access */}
            {!isRegister && (
              <div className="mt-6 pt-6 border-t border-gray-100">
                <p className="text-xs text-gray-500 text-center mb-3">Quick Demo Access</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleDemoLogin('admin')}
                    disabled={loading}
                    className="py-2 px-3 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                  >
                    Admin
                  </button>
                  <button
                    onClick={() => handleDemoLogin('hr')}
                    disabled={loading}
                    className="py-2 px-3 text-xs font-medium rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                  >
                    HR
                  </button>
                  <button
                    onClick={() => handleDemoLogin('employee')}
                    disabled={loading}
                    className="py-2 px-3 text-xs font-medium rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
                  >
                    Employee
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-primary-200 text-sm mt-6">
          © 2026 Vanavya Technologies. All rights reserved.
        </p>
      </div>
    </div>
  )
}
