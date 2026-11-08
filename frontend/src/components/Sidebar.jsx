import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, CheckSquare, Table, MessageCircle,
  Settings, Plus, LogOut, Star, ShieldCheck,
} from 'lucide-react'
import Logo from './Logo.jsx'
import api from '../api/axios'

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard',  to: '/dashboard' },
  { icon: CheckSquare,      label: 'Toutes les tâches',   to: '/tasks' },
  { icon: Table,            label: 'Planning',     to: '/calendar' },
  { icon: MessageCircle,    label: 'Messages',    to: '/messages' },
]

export default function Sidebar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [user, setUser] = useState({ username: '...', email: '...' })
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [countdown, setCountdown] = useState(15)

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get('/auth/me/')
        setUser(res.data)
      } catch (err) {
        console.error('Erreur profil:', err)
      }
    }
    fetchUser()
  }, [])

  const handleLogout = () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    
    let timeLeft = 10
    const interval = setInterval(() => {
      timeLeft -= 1
      setCountdown(timeLeft)
      
      if (timeLeft <= 0) {
        clearInterval(interval)
        performLogout()
      }
    }, 1000)
  }

  const performLogout = async () => {
    try {
      await api.post('/auth/logout/')
      navigate('/login')
    } catch (err) {
      console.error(err)
      navigate('/login')
    }
  }

  return (
    <aside className="flex min-h-screen w-14 flex-shrink-0 flex-col border-r border-dark bg-surface-dark px-1 py-4 md:w-60 md:px-4 md:py-6">
      <div className="mb-8 hidden px-2 md:block">
        <Logo size="md" variant="light" />
      </div>

      <nav className="flex flex-col items-center gap-1 md:items-stretch">
        {NAV.map(({ icon: Icon, label, to }) => {
          const active = pathname === to
          return (
            <Link
              key={to}
              to={to}
              title={label}
              className={`flex items-center justify-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 group md:justify-start
                ${active
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-900/40'
                  : 'text-white/50 hover:bg-white/5 hover:text-violet-400'
                }`}
            >
              <Icon size={18} strokeWidth={active ? 2.5 : 1.8} />
              <span className="hidden md:inline">{label}</span>
            </Link>
          )
        })}
      </nav>
        
      {/* Section TEAMS supprimée */}


      {/* Footer utilisateur */}
      <div className="relative mt-auto border-t border-dark px-0 pt-4 md:px-2 md:pt-6">
        {showProfileMenu && (
          <div className="absolute bottom-full left-0 z-30 mb-2 w-52 rounded-2xl border border-dark bg-[#1a1a1e] p-2 shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-200 md:w-full">
            <Link 
              to="/settings"
              onClick={() => setShowProfileMenu(false)}
              className="flex items-center gap-3 px-3 py-2.5 text-white/70 hover:bg-violet-500/10 hover:text-violet-400 rounded-xl text-sm font-medium transition-colors"
            >
              <Settings size={16} />
              Modifier profil
            </Link>
            <button 
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors mt-1
                ${isLoggingOut 
                  ? 'bg-white/5 text-white/30 cursor-wait' 
                  : 'text-rose-400 hover:bg-rose-500/10'}`}
            >
              <LogOut size={16} className={isLoggingOut ? 'animate-spin' : ''} />
              {isLoggingOut ? `Déconnexion` : 'Déconnexion'}
            </button>
          </div>
        )}

        <button 
          onClick={() => setShowProfileMenu(!showProfileMenu)}
          aria-label="Ouvrir le menu du profil"
          className={`flex w-full items-center justify-center gap-3 rounded-2xl p-1 transition-all duration-200 md:justify-start md:p-2
            ${showProfileMenu ? 'bg-white/5' : 'hover:bg-white/5'}`}
        >
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-sm font-bold uppercase text-white shadow-sm md:h-9 md:w-9">
            {user.username[0]}
          </div>
          <div className="hidden min-w-0 flex-1 text-left md:block">
            <p className="text-sm font-semibold text-white truncate">{user.username}</p>
          </div>
        </button>
      </div>
    </aside>
  )
}
