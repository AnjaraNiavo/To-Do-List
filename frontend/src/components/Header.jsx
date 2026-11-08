import { useState, useEffect } from 'react'
import { Search, Bell, Plus, X } from 'lucide-react'
import api from '../api/axios'

export default function Header({
  title = 'Dashboard',
  onSearch = () => {},
  onUpdate = () => {},
  planningWeekStart,
  showCreateTask = true,
}) {
  const [showModal, setShowModal] = useState(false)
  const [taskName, setTaskName] = useState('')
  const [selectedDay, setSelectedDay] = useState('0')
  const [loading, setLoading] = useState(false)
  const [createError, setCreateError] = useState('')
  
  const [user, setUser] = useState({ username: 'A' })

  useEffect(() => {
    fetchUser()
  }, [])

  const fetchUser = async () => {
    try {
      const res = await api.get('/auth/me/')
      setUser(res.data)
    } catch (err) {
      console.error('Erreur header:', err)
    }
  }

  const handleAddTask = async (e) => {
    e.preventDefault()
    if (!taskName) return
    setLoading(true)
    setCreateError('')
    try {
      const weekStart = planningWeekStart
        ? new Date(planningWeekStart)
        : new Date()
      weekStart.setHours(0, 0, 0, 0)
      weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
      weekStart.setDate(weekStart.getDate() + Number(selectedDay))
      const dueDate = [
        weekStart.getFullYear(),
        String(weekStart.getMonth() + 1).padStart(2, '0'),
        String(weekStart.getDate()).padStart(2, '0'),
      ].join('-')

      await api.post('/tasks/', { 
        title: taskName,
        due_date: dueDate,
      })
      setTaskName('')
      setSelectedDay('0')
      setShowModal(false)
      onUpdate() // Notifier le dashboard pour rafraîchir les stats et la liste
    } catch (err) {
      console.error('Erreur lors de la création de la tâche :', err)
      const responseData = err.response?.data
      const serverMessage = responseData?.due_date?.[0]
        || responseData?.title?.[0]
        || responseData?.error
      setCreateError(
        typeof serverMessage === 'string'
          ? serverMessage
          : 'La tâche n’a pas pu être créée. Vérifiez les informations et réessayez.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    
      <header className="sticky top-0 z-20 flex min-w-0 flex-wrap items-center justify-between gap-y-3 border-b border-dark bg-dark/80 px-3 py-3 backdrop-blur-xl md:flex-nowrap md:gap-y-0 md:px-8 md:py-4">
        

        <div className="relative order-3 mx-0 min-w-0 basis-full md:order-none md:mx-8 md:flex-1 md:basis-auto md:max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            type="text"
            placeholder="Rechercher une tâche..."
            onChange={(e) => onSearch(e.target.value)}
            className="w-full bg-surface-dark border border-dark rounded-full pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition-all"
          />
        </div>

        
      </header>

    
    
  )
}
