import { useState, useEffect } from 'react'
import { MessageCircle, Check, Clock, Pencil, Trash2, Play, X } from 'lucide-react'
import api from '../api/axios'
import { CATEGORIES } from '../data/data'

export default function TodayTasks({ search = '', onUpdate = () => {}, refreshKey }) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [runningTaskId, setRunningTaskId] = useState(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const [editingTask, setEditingTask] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDueDate, setEditDueDate] = useState('')
  const [editError, setEditError] = useState('')
  const [savingTask, setSavingTask] = useState(false)

  // Parsing duration (ex: "30 min", "1h", "45")
  const parseDuration = (duration) => {
    if (!duration) return 0
    const val = parseInt(duration)
    if (isNaN(val)) return 0
    
    if (duration.toLowerCase().includes('h')) return val * 3600
    if (duration.toLowerCase().includes('min') || duration.toLowerCase().includes('m')) return val * 60
    return val * 60 // Par défaut en minutes si pas d'unité précisée
  }

  // Timer interval
  useEffect(() => {
    let interval = null
    if (runningTaskId && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (runningTaskId && timeLeft === 0) {
      // Temps écoulé -> Marquer comme terminée
      const task = tasks.find(t => t.id === runningTaskId)
      if (task && task.status !== 'done') {
        const markAsDone = async () => {
          try {
            await api.patch(`/tasks/${task.id}/`, { status: 'done' })
            setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: 'done' } : t))
            onUpdate() // Mettre à jour les stats
          } catch (err) {
            console.error('Erreur auto-complete:', err)
          }
        }
        markAsDone()
      }
      setRunningTaskId(null)
      clearInterval(interval)
    }
    return () => clearInterval(interval)
  }, [runningTaskId, timeLeft, tasks, onUpdate])

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hrs.toString().padStart(2, '0')}: ${mins.toString().padStart(2, '0')} : ${secs.toString().padStart(2, '0')}`
  }

  const startTimer = (task) => {
    const seconds = parseDuration(task.estimated_time)
    if (seconds > 0) {
      setRunningTaskId(task.id)
      setTimeLeft(seconds)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [refreshKey])

  const fetchTasks = async () => {
    try {
      const res = await api.get('/tasks/')
      setTasks(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const toggle = async (task) => {
    const newStatus = task.status === 'done' ? 'pending' : 'done'
    try {
      await api.patch(`/tasks/${task.id}/`, { status: newStatus })
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t))
      onUpdate() // Notifier le dashboard
    } catch (err) {
      console.error(err)
      alert('Erreur lors de la mise à jour')
    }
  }

  const deleteTask = async (id) => {
    if (!window.confirm('Supprimer cette tâche ?')) return
    try {
      await api.delete(`/tasks/${id}/`)
      setTasks(prev => prev.filter(t => t.id !== id))
      onUpdate() // Notifier le dashboard
    } catch (err) {
      console.error(err)
      alert('Erreur lors de la suppression')
    }
  }

  const startEditingTask = (task) => {
    setEditingTask(task)
    setEditTitle(task.title)
    setEditDueDate(task.due_date ? task.due_date.slice(0, 10) : '')
    setEditError('')
  }

  const saveTask = async (event) => {
    event.preventDefault()
    if (!editingTask) return

    setSavingTask(true)
    setEditError('')
    try {
      const updates = { title: editTitle.trim() }
      if (!editingTask.repeat_daily) updates.due_date = editDueDate || null
      const response = await api.patch(`/tasks/${editingTask.id}/`, updates)
      setTasks((current) => current.map((task) =>
        task.id === editingTask.id ? { ...task, ...response.data } : task
      ))
      setEditingTask(null)
      onUpdate()
    } catch (err) {
      console.error('Erreur lors de la modification de la tâche :', err)
      setEditError('La tâche n’a pas pu être modifiée. Vérifiez les informations et réessayez.')
    } finally {
      setSavingTask(false)
    }
  }

  const filteredTasks = tasks.filter(t => 
    t.title.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="card animate-pulse h-64 bg-white/5"></div>

  return (
    <div className="card fade-in">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-bold text-white">Toutes les tâches</h2>
        <span className="text-xs text-white/40 font-medium">
          {filteredTasks.filter(t => t.status !== 'done').length} missions en cours
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {filteredTasks.length === 0 && (
          <p className="text-center text-sm text-white/40 py-8">
            {search ? 'Aucun résultat pour cette recherche.' : 'Aucune tâche enregistrée.'}
          </p>
        )}
        {filteredTasks.map(task => {
          const isDone = task.status === 'done'
          const categoryData = CATEGORIES.find(c => c.value === task.category) || CATEGORIES[3]
          
          return (
            <div
              key={task.id}
              className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-200 group
                ${isDone ? 'opacity-60 bg-white/5' : 'hover:bg-violet-500/10'}`}
            >
              {/* Checkbox */}
              <button
                onClick={() => toggle(task)}
                className={`w-5.5 h-5.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-200
                  ${isDone
                    ? 'bg-violet-600 border-violet-600'
                    : 'border-white/20 hover:border-violet-400'
                  }`}
              >
                {isDone && <Check size={12} className="text-white" strokeWidth={3} />}
              </button>

              {/* Titre et temps */}
              <div className="flex-1 flex flex-col min-w-0">
                <span className={`text-sm font-medium transition-all ${isDone ? 'line-through text-white/30' : 'text-white/90'}`}>
                  {task.title}
                </span>
                {task.estimated_time && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="flex items-center gap-1 text-[10px] text-white/40 font-medium">
                      <Clock size={10} />
                      <span>{task.estimated_time}</span>
                    </div>
                    
                    {!isDone && (
                      <div className="flex items-center gap-2">
                        {runningTaskId === task.id ? (
                          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 px-1.5 py-0.5 rounded animate-pulse">
                            {formatTime(timeLeft)}
                          </span>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              startTimer(task)
                            }}
                            className="flex items-center gap-1 text-[10px] font-bold text-violet-400 hover:text-violet-300 transition-colors"
                          >
                            <Play size={10} fill="currentColor" />
                            <span>COMMENCER</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Commentaires */}
              <div className="flex items-center gap-1 text-white/30 text-xs px-2">
                <MessageCircle size={13} />
                <span>{task.comment_count || 0}</span>
              </div>

              {/* Tags */}
              <div className="hidden md:flex gap-1.5 ml-2">
                {task.tags?.map(t => (
                  <span key={t.id} className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-white/50">
                    {t.name.toUpperCase()}
                  </span>
                ))}
              </div>

              {/* Tag Catégorie */}
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ml-2 ${categoryData.color}`}>
                {categoryData.label.toUpperCase()}
              </span>

              <button
                type="button"
                onClick={() => startEditingTask(task)}
                aria-label={`Modifier ${task.title}`}
                title="Modifier la tâche"
                className="p-1.5 text-white/20 hover:text-violet-300 hover:bg-violet-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                aria-label={`Supprimer ${task.title}`}
                title="Supprimer la tâche"
                className="p-1.5 text-white/20 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </div>
          )
        })}
      </div>
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-dark bg-surface-dark p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Modifier la tâche</h2>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                aria-label="Fermer"
                className="rounded-full p-2 text-white/40 transition-colors hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveTask} className="space-y-4">
              {editError && (
                <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                  {editError}
                </p>
              )}
              <div>
                <label htmlFor="all-task-title" className="mb-2 block text-xs font-bold uppercase tracking-widest text-white/40">
                  Titre de la tâche
                </label>
                <input
                  id="all-task-title"
                  autoFocus
                  required
                  maxLength={255}
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                  className="auth-input"
                />
              </div>
              {!editingTask.repeat_daily && (
                <div>
                  <label htmlFor="all-task-date" className="mb-2 block text-xs font-bold uppercase tracking-widest text-white/40">
                    Échéance
                  </label>
                  <input
                    id="all-task-date"
                    type="date"
                    value={editDueDate}
                    onChange={(event) => setEditDueDate(event.target.value)}
                    className="auth-input"
                  />
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="btn-secondary flex-1 justify-center py-3"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingTask || !editTitle.trim()}
                  className="btn-primary flex-1 justify-center py-3 disabled:opacity-50"
                >
                  {savingTask ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
