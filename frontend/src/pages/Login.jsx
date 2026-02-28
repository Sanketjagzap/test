import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import {
  HiOutlineMail, HiOutlineLockClosed,
  HiOutlineEye, HiOutlineEyeOff,
  HiOutlineUsers, HiOutlineClipboardCheck, HiOutlineCurrencyRupee,
  HiOutlineChartBar, HiOutlineArrowRight, HiOutlineSparkles,
  HiOutlineCheck
} from 'react-icons/hi'

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [activeFeature, setActiveFeature] = useState(0)
  const { login } = useAuth()
  const navigate = useNavigate()

  const features = [
    { icon: HiOutlineUsers, title: 'Employee Management', desc: 'Complete lifecycle management from onboarding to exit', color: 'from-blue-500 to-cyan-400' },
    { icon: HiOutlineClipboardCheck, title: 'Attendance & Leave', desc: 'Smart tracking with auto-calculations and approvals', color: 'from-emerald-500 to-teal-400' },
    { icon: HiOutlineCurrencyRupee, title: 'Payroll Processing', desc: 'Automated salary with PF, ESI, TDS compliance', color: 'from-violet-500 to-purple-400' },
    { icon: HiOutlineChartBar, title: 'Reports & Analytics', desc: 'Real-time dashboards with actionable insights', color: 'from-orange-500 to-amber-400' },
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature(prev => (prev + 1) % features.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.email || !formData.password) {
      toast.error('Please fill all required fields')
      return
    }
    setLoading(true)
    try {
      await login(formData.email, formData.password)
      toast.success('Login successful!')
      navigate('/')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Authentication failed. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex relative overflow-hidden">

      {/* ── LEFT PANEL (branding) ── */}
      <div className="hidden lg:flex lg:w-[55%] relative bg-gradient-to-br from-primary-700 via-primary-800 to-primary-900 flex-col justify-between p-12 overflow-hidden">

        {/* Animated floating shapes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-white/5 rounded-full animate-float-slow" />
          <div className="absolute top-1/3 -right-16 w-56 h-56 bg-white/5 rounded-full animate-float-medium" />
          <div className="absolute -bottom-24 left-1/4 w-96 h-96 bg-white/[0.03] rounded-full animate-float-slow" />
          <div className="absolute top-2/3 left-10 w-32 h-32 bg-primary-400/10 rounded-2xl rotate-12 animate-float-medium" />
          <div className="absolute top-16 right-1/4 w-20 h-20 bg-primary-300/10 rounded-xl rotate-45 animate-float-fast" />
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-[0.02]" style={{backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px'}} />
        </div>

        {/* Top: Logo */}
        <div className="relative z-10 animate-fade-in">
          <div className="flex items-center gap-4">
            <div className="bg-white/10 backdrop-blur-sm p-3 rounded-2xl border border-white/10">
              <img src="/vanwa.png" alt="Vanavya" className="w-10 h-10 object-contain" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Vanavya</h1>
              <span className="text-primary-300 text-xs font-medium tracking-widest uppercase">HRMS Platform</span>
            </div>
          </div>
        </div>

        {/* Center: Hero text + feature carousel */}
        <div className="relative z-10 space-y-10 my-auto">
          <div className="animate-slide-up">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur px-4 py-1.5 rounded-full mb-6 border border-white/10">
              <HiOutlineSparkles className="w-4 h-4 text-amber-300" />
              <span className="text-xs text-primary-100 font-medium">All-in-one HR solution</span>
            </div>
            <h2 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight mb-4">
              Simplify your<br />
              <span className="bg-gradient-to-r from-cyan-300 to-blue-300 bg-clip-text text-transparent">
                HR Operations
              </span>
            </h2>
            <p className="text-primary-200 text-lg max-w-md leading-relaxed">
              Manage employees, attendance, payroll, and compliance — all from one powerful dashboard.
            </p>
          </div>

          {/* Feature cards carousel */}
          <div className="space-y-3">
            {features.map((feat, idx) => {
              const isActive = idx === activeFeature
              return (
                <button
                  key={idx}
                  onClick={() => setActiveFeature(idx)}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-500 text-left group ${
                    isActive
                      ? 'bg-white/[0.12] backdrop-blur-md border border-white/20 shadow-lg shadow-black/10 scale-[1.02]'
                      : 'bg-transparent border border-transparent hover:bg-white/[0.06]'
                  }`}
                >
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feat.color} flex items-center justify-center flex-shrink-0 shadow-lg transition-transform duration-500 ${isActive ? 'scale-110' : 'scale-100 opacity-60'}`}>
                    <feat.icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className={`font-semibold text-sm transition-colors ${isActive ? 'text-white' : 'text-primary-200'}`}>{feat.title}</p>
                    <p className={`text-xs leading-relaxed transition-all duration-500 ${isActive ? 'text-primary-200 max-h-10 opacity-100 mt-0.5' : 'max-h-0 opacity-0 overflow-hidden'}`}>{feat.desc}</p>
                  </div>
                  {isActive && <HiOutlineArrowRight className="w-4 h-4 text-primary-300 ml-auto flex-shrink-0 animate-fade-in" />}
                </button>
              )
            })}
          </div>

          {/* Progress dots */}
          <div className="flex gap-2">
            {features.map((_, idx) => (
              <div key={idx} className={`h-1 rounded-full transition-all duration-500 ${idx === activeFeature ? 'w-8 bg-white' : 'w-3 bg-white/20'}`} />
            ))}
          </div>
        </div>

        {/* Bottom: Trust badges */}
        <div className="relative z-10">
          <div className="flex items-center gap-6 text-primary-300 text-xs">
            <div className="flex items-center gap-1.5"><HiOutlineCheck className="w-4 h-4 text-emerald-400" /> 256-bit SSL</div>
            <div className="flex items-center gap-1.5"><HiOutlineCheck className="w-4 h-4 text-emerald-400" /> GDPR Ready</div>
            <div className="flex items-center gap-1.5"><HiOutlineCheck className="w-4 h-4 text-emerald-400" /> 99.9% Uptime</div>
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL (form) ── */}
      <div className="flex-1 flex items-center justify-center bg-gray-50 relative p-6 sm:p-10">
        {/* Subtle corner accents */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary-100/40 to-transparent rounded-bl-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-primary-50/60 to-transparent rounded-tr-full pointer-events-none" />

        <div className="w-full max-w-[420px] relative z-10">

          {/* Mobile logo (hidden on lg+) */}
          <div className="lg:hidden text-center mb-8 animate-fade-in">
            <div className="inline-flex items-center gap-3 mb-3">
              <div className="bg-primary-600 p-2.5 rounded-2xl shadow-lg shadow-primary-600/30">
                <img src="/vanwa.png" alt="Vanavya" className="w-9 h-9 object-contain brightness-0 invert" />
              </div>
              <div className="text-left">
                <span className="text-2xl font-bold text-gray-800 block">Vanavya</span>
                <span className="text-primary-500 text-xs font-medium tracking-wider">HRMS</span>
              </div>
            </div>
          </div>

          {/* Welcome text */}
          <div className="mb-8 animate-fade-in">
            <h3 className="text-2xl font-bold text-gray-800">Welcome back</h3>
            <p className="text-gray-500 mt-1.5">
              Enter your credentials to access your account
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
              <div className="relative group">
                <HiOutlineMail className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all hover:border-gray-300"
                  placeholder="you@company.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative group">
                <HiOutlineLockClosed className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-11 pr-12 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all hover:border-gray-300"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-0.5"
                >
                  {showPassword ? <HiOutlineEyeOff className="w-5 h-5" /> : <HiOutlineEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-5 h-5 rounded-md border-2 border-gray-300 peer-checked:bg-primary-600 peer-checked:border-primary-600 transition-all flex items-center justify-center">
                      {rememberMe && <HiOutlineCheck className="w-3.5 h-3.5 text-white" />}
                    </div>
                  </div>
                  <span className="text-sm text-gray-600">Remember me</span>
                </label>
                <button type="button" className="text-sm text-primary-600 hover:text-primary-700 font-medium hover:underline underline-offset-2">
                  Forgot password?
                </button>
              </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-xl shadow-lg shadow-primary-600/30 hover:shadow-primary-700/40 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2 text-[15px] active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  Sign In
                  <HiOutlineArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <p className="text-center text-gray-400 text-xs mt-8">
            © 2026 Vanavya Technologies. All rights reserved.
          </p>
        </div>
      </div>

      {/* Inline keyframes for floating animation */}
      <style>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(3deg); }
        }
        @keyframes float-medium {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(-2deg); }
        }
        @keyframes float-fast {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(5deg); }
        }
        .animate-float-slow { animation: float-slow 8s ease-in-out infinite; }
        .animate-float-medium { animation: float-medium 6s ease-in-out infinite; }
        .animate-float-fast { animation: float-fast 4s ease-in-out infinite; }
      `}</style>
    </div>
  )
}
