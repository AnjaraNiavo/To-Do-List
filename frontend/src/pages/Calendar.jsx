import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CalendarCheck, Check, ChevronLeft, ChevronRight, ListTodo, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import DailyTaskCharts from '../components/DailyTaskCharts.jsx'
import api from '../api/axios'

const dateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getWeekStart = (date) => {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return monday
}

const formatDate = (date, options) => new Intl.DateTimeFormat('fr-FR', options).format(date)

function PlannerPageWrapper({ embedded, children, ...layoutProps }) {
  return embedded ? children : <AppLayout {...layoutProps}>{children}</AppLayout>
}

export default function CalendarPage({
  embedded = false,
  search: externalSearch,
  refreshKey: externalRefreshKey,
  onUpdate,
  onWeekStartChange,
}) {
  const [tasks, setTasks] = useState([])
  const [dailyCompletions, setDailyCompletions] = useState(() => new Set())
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))
  const [internalSearch, setInternalSearch] = useState('')
  const [internalRefreshKey, setInternalRefreshKey] = useState(0)
  const [todayKey, setTodayKey] = useState(() => dateKey(new Date()))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingTaskId, setUpdatingTaskId] = useState(null)
  const [taskActionId, setTaskActionId] = useState(null)
  const [editingTask, setEditingTask] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDueDate, setEditDueDate] = useState('')
  const [editError, setEditError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskDay, setNewTaskDay] = useState('0')
  const [createError, setCreateError] = useState('')
  const [creatingTask, setCreatingTask] = useState(false)
  const search = externalSearch ?? internalSearch
  const refreshKey = externalRefreshKey ?? internalRefreshKey
  const refreshTasks = () => {
    if (externalRefreshKey === undefined) setInternalRefreshKey((key) => key + 1)
    onUpdate?.()
  }

  useEffect(() => {
    onWeekStartChange?.(weekStart)
  }, [weekStart, onWeekStartChange])

  useEffect(() => {
    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timeout = setTimeout(() => setTodayKey(dateKey(new Date())), nextMidnight - now + 50)
    return () => clearTimeout(timeout)
  }, [todayKey])

  useEffect(() => {
    let active = true

    const fetchTasks = async () => {
      setLoading(true)
      setError('')
      try {
        const weekEnd = new Date(weekStart)
        weekEnd.setDate(weekEnd.getDate() + 6)
        const todayIsInWeek = todayKey >= dateKey(weekStart) && todayKey <= dateKey(weekEnd)
        const [tasksResponse, completionsResponse, todayCompletionsResponse] = await Promise.all([
          api.get('/tasks/'),
          api.get('/tasks/daily-completions/', {
            params: { start: dateKey(weekStart), end: dateKey(weekEnd) },
          }),
          todayIsInWeek
            ? Promise.resolve(null)
            : api.get('/tasks/daily-completions/', {
              params: { start: todayKey, end: todayKey },
            }),
        ])
        if (active) {
          setTasks(tasksResponse.data)
          setDailyCompletions(new Set(
            [
              ...completionsResponse.data.completions,
              ...(todayCompletionsResponse?.data.completions ?? []),
            ].map(({ task_id, date }) => `${task_id}:${date}`)
          ))
        }
      } catch (err) {
        console.error('Erreur lors du chargement des tâches du planning :', err)
        if (active) setError('Impossible de charger les tâches. Vérifiez votre connexion puis réessayez.')
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchTasks()
    return () => { active = false }
  }, [refreshKey, todayKey, weekStart])

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(date.getDate() + index)
    return date
  }), [weekStart])

  const visibleTasks = useMemo(() => tasks.filter((task) =>
    task.title.toLowerCase().includes(search.toLowerCase())
  ), [tasks, search])

  const tasksByDay = useMemo(() => {
    const grouped = new Map(days.map((day) => [dateKey(day), []]))
    const unscheduled = []

    visibleTasks.forEach((task) => {
      if (task.repeat_daily) {
        grouped.forEach((dayTasks) => dayTasks.push(task))
        return
      }
      if (!task.due_date) {
        unscheduled.push(task)
        return
      }
      const key = task.due_date.slice(0, 10)
      if (grouped.has(key)) grouped.get(key).push(task)
    })

    grouped.forEach((dayTasks) => {
      dayTasks.sort((a, b) => a.title.localeCompare(b.title, 'fr'))
    })
    unscheduled.sort((a, b) => a.title.localeCompare(b.title, 'fr'))
    return { grouped, unscheduled }
  }, [days, visibleTasks])

  const dailyChartData = days.map((day) => {
    const key = dateKey(day)
    const scheduledTasks = tasks.filter((task) =>
      task.repeat_daily || task.due_date?.slice(0, 10) === key
    )
    const completed = scheduledTasks.filter((task) =>
      task.repeat_daily
        ? dailyCompletions.has(`${task.id}:${key}`)
        : task.status === 'done'
    ).length

    return {
      key,
      label: formatDate(day, { weekday: 'short' }),
      fullLabel: formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' }),
      completed,
      performance: scheduledTasks.length
        ? Math.round((completed / scheduledTasks.length) * 100)
        : 0,
    }
  })

  const weekEnd = days[6]
  const weekLabel = `${formatDate(weekStart, { day: 'numeric', month: 'short' })} – ${formatDate(weekEnd, { day: 'numeric', month: 'long', year: 'numeric' })}`
  const completedTodayCount = tasks.filter((task) =>
    task.repeat_daily
      ? dailyCompletions.has(`${task.id}:${todayKey}`)
      : task.status === 'done'
        && task.completed_at
        && dateKey(new Date(task.completed_at)) === todayKey
  ).length
  const weekStartKey = dateKey(weekStart)
  const weekEndKey = dateKey(weekEnd)
  const completedRecurringThisWeek = [...dailyCompletions].filter((completion) => {
    const completionDate = completion.slice(completion.lastIndexOf(':') + 1)
    return completionDate >= weekStartKey && completionDate <= weekEndKey
  }).length
  const completedNonRecurringThisWeek = tasks.filter((task) =>
    !task.repeat_daily
      && task.status === 'done'
      && task.completed_at
      && dateKey(new Date(task.completed_at)) >= weekStartKey
      && dateKey(new Date(task.completed_at)) <= weekEndKey
  ).length
  const completedThisWeekCount = completedRecurringThisWeek + completedNonRecurringThisWeek

  const changeWeek = (offset) => {
    setWeekStart((current) => {
      const next = new Date(current)
      next.setDate(next.getDate() + offset * 7)
      return next
    })
  }

  const createTask = async (event) => {
    event.preventDefault()
    const title = newTaskTitle.trim()
    if (!title) return

    setCreatingTask(true)
    setCreateError('')
    try {
      const dueDate = new Date(weekStart)
      dueDate.setDate(dueDate.getDate() + Number(newTaskDay))
      await api.post('/tasks/', { title, due_date: dateKey(dueDate) })
      setNewTaskTitle('')
      setNewTaskDay('0')
      setShowCreateModal(false)
      refreshTasks()
    } catch (err) {
      console.error('Erreur lors de la création de la tâche :', err)
      const responseData = err.response?.data
      const serverMessage = responseData?.due_date?.[0]
        || responseData?.title?.[0]
        || responseData?.error
      setCreateError(typeof serverMessage === 'string'
        ? serverMessage
        : 'La tâche n’a pas pu être créée. Vérifiez les informations et réessayez.')
    } finally {
      setCreatingTask(false)
    }
  }

  const toggleTask = async (task, date) => {
    const completionKey = `${task.id}:${date}`
    setUpdatingTaskId(completionKey)
    setError('')
    try {
      if (task.repeat_daily) {
        const completed = !dailyCompletions.has(completionKey)
        await api.put(`/tasks/${task.id}/daily-completion/`, { date, completed })
        setDailyCompletions((current) => {
          const next = new Set(current)
          if (completed) next.add(completionKey)
          else next.delete(completionKey)
          return next
        })
      } else {
        const status = task.status === 'done' ? 'pending' : 'done'
        await api.patch(`/tasks/${task.id}/`, { status })
        setTasks((current) => current.map((item) =>
          item.id === task.id ? { ...item, status } : item
        ))
      }
    } catch (err) {
      console.error('Erreur lors de la mise à jour de la tâche :', err)
      setError('La tâche n’a pas pu être mise à jour. Réessayez.')
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const startEditingTask = (task) => {
    setEditingTask(task)
    setEditTitle(task.title)
    setEditDueDate(task.due_date ? task.due_date.slice(0, 10) : '')
    setEditError('')
    setError('')
  }

  const saveTask = async (event) => {
    event.preventDefault()
    if (!editingTask) return

    setTaskActionId(editingTask.id)
    setEditError('')
    setError('')
    try {
      const updates = { title: editTitle.trim() }
      if (!editingTask.repeat_daily) updates.due_date = editDueDate || null
      const response = await api.patch(`/tasks/${editingTask.id}/`, updates)
      setTasks((current) => current.map((task) =>
        task.id === editingTask.id ? { ...task, ...response.data } : task
      ))
      setEditingTask(null)
      refreshTasks()
    } catch (err) {
      console.error('Erreur lors de la modification de la tâche :', err)
      setEditError('La tâche n’a pas pu être modifiée. Vérifiez les informations et réessayez.')
    } finally {
      setTaskActionId(null)
    }
  }

  const deleteTask = async (task) => {
    if (!window.confirm(`Supprimer la tâche « ${task.title} » ?`)) return

    setTaskActionId(task.id)
    setError('')
    try {
      await api.delete(`/tasks/${task.id}/`)
      setTasks((current) => current.filter((item) => item.id !== task.id))
      refreshTasks()
    } catch (err) {
      console.error('Erreur lors de la suppression de la tâche :', err)
      setError('La tâche n’a pas pu être supprimée. Réessayez.')
    } finally {
      setTaskActionId(null)
    }
  }

  const renderTaskCard = (task, day) => {
    const date = dateKey(day)
    const completionKey = `${task.id}:${date}`
    const isCompleted = task.repeat_daily
      ? dailyCompletions.has(completionKey)
      : task.status === 'done'

    return (
    <article key={task.id} className={`min-w-0 overflow-hidden rounded-none border p-1 transition-colors sm:p-3 ${
      isCompleted
        ? 'border-violet-500/20 bg-violet-500/[0.06]'
        : 'border-white/5 bg-white/[0.025] hover:border-violet-500/30'
    }`}>
      <div className="flex min-w-0 flex-col items-center gap-1 sm:flex-row sm:items-start sm:gap-2">
        <button
          type="button"
          onClick={() => toggleTask(task, date)}
          disabled={updatingTaskId === completionKey}
          aria-label={isCompleted ? `Rouvrir ${task.title}` : `Terminer ${task.title}`}
          className={`mt-0.5 inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-none border transition-colors disabled:opacity-40 sm:h-5 sm:w-5 ${
            isCompleted
              ? 'border-violet-500 bg-violet-600 text-white'
              : 'border-white/15 text-transparent hover:border-violet-400 hover:text-violet-300'
          }`}
        >
          <Check size={10} className="sm:hidden" />
          <Check size={12} className="hidden sm:block" />
        </button>
        <span className={`w-full min-w-0 break-all text-center text-[10px] font-medium leading-tight sm:break-words sm:text-left sm:text-xs sm:leading-5 ${
          isCompleted ? 'text-white/35 line-through' : 'text-white/90'
        }`}>
          {task.title}
        </span>
      </div>
      {task.project_name && (
        <p className="mt-2 hidden truncate pl-7 text-[10px] text-white/40 sm:block">{task.project_name}</p>
      )}
      {!embedded && (
        <div className="mt-2 flex justify-end gap-1">
          <button
            type="button"
            onClick={() => startEditingTask(task)}
            disabled={taskActionId === task.id}
            aria-label={`Modifier ${task.title}`}
            title="Modifier la tâche"
            className="rounded-none p-1 text-white/35 transition-colors hover:bg-white/5 hover:text-violet-300 disabled:opacity-40"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            onClick={() => deleteTask(task)}
            disabled={taskActionId === task.id}
            aria-label={`Supprimer ${task.title}`}
            title="Supprimer la tâche"
            className="rounded-none p-1 text-white/35 transition-colors hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}
    </article>
    )
  }

  const renderDayColumn = (day) => {
    const key = dateKey(day)
    const dayTasks = tasksByDay.grouped.get(key)
    const isToday = key === todayKey

    return (
      <div key={key} className="flex min-h-[180px] min-w-0 flex-col border-r border-dark last:border-r-0 sm:min-h-[220px]">
        <div className={`border-b border-dark px-0.5 py-2 text-center sm:px-3 sm:py-3 ${
          isToday ? 'bg-violet-500/10' : 'bg-[#121214]'
        }`}>
          <p className={`text-[9px] font-bold uppercase tracking-tight sm:hidden ${isToday ? 'text-violet-300' : 'text-white/65'}`}>
            {formatDate(day, { weekday: 'short' })}
          </p>
          <p className={`hidden text-xs font-bold uppercase tracking-wider sm:block ${isToday ? 'text-violet-300' : 'text-white/65'}`}>
            {formatDate(day, { weekday: 'long' })}
          </p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1 p-0.5 sm:gap-2 sm:p-2">
          {dayTasks.length
            ? dayTasks.map((task) => renderTaskCard(task, day))
            : <p className="py-3 text-center text-[9px] text-white/25 sm:py-5 sm:text-[11px]">—<span className="hidden sm:inline"> Aucune tâche</span></p>}
        </div>
      </div>
    )
  }

  const renderUnscheduledTask = (task) => (
    <div key={task.id} className="flex min-w-0 items-center gap-2 rounded-none border border-white/5 bg-white/[0.025] px-3 py-2">
      <button
        type="button"
        onClick={() => toggleTask(task, dateKey(new Date()))}
        disabled={updatingTaskId === `${task.id}:${dateKey(new Date())}`}
        aria-label={task.status === 'done' ? `Rouvrir ${task.title}` : `Terminer ${task.title}`}
        className={`inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-none border transition-colors disabled:opacity-40 ${
          task.status === 'done'
            ? 'border-violet-500 bg-violet-600 text-white'
            : 'border-white/15 text-transparent hover:border-violet-400 hover:text-violet-300'
        }`}
      >
        <Check size={12} />
      </button>
      <span className={`truncate text-xs ${task.status === 'done' ? 'text-white/35 line-through' : 'text-white/80'}`}>
        {task.title}
      </span>
      {!embedded && (
        <>
          <button
            type="button"
            onClick={() => startEditingTask(task)}
            disabled={taskActionId === task.id}
            aria-label={`Modifier ${task.title}`}
            title="Modifier la tâche"
            className="ml-auto rounded-none p-1 text-white/35 transition-colors hover:bg-white/5 hover:text-violet-300 disabled:opacity-40"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            onClick={() => deleteTask(task)}
            disabled={taskActionId === task.id}
            aria-label={`Supprimer ${task.title}`}
            title="Supprimer la tâche"
            className="rounded-none p-1 text-white/35 transition-colors hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
          >
            <Trash2 size={13} />
          </button>
        </>
      )}
    </div>
  )

  return (
    <PlannerPageWrapper
      embedded={embedded}
      title="Planning"
      onSearch={setInternalSearch}
      onUpdate={refreshTasks}
      planningWeekStart={weekStart}
      showCreateTask={false}
    >
      <section className="reveal mx-auto w-full min-w-0 max-w-7xl space-y-5">
        {embedded && (
          <div className="grid min-w-0 gap-3 sm:grid-cols-3">
            <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-dark bg-surface-dark p-4 sm:gap-4 sm:p-5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                <ListTodo size={21} />
              </span>
              <div className="min-w-0">
                <p className="break-words text-xs font-medium text-white/45">Nombre total de tâches</p>
                <p className="mt-1 text-2xl font-bold text-white">{tasks.length}</p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-dark bg-surface-dark p-4 sm:gap-4 sm:p-5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
                <CalendarCheck size={21} />
              </span>
              <div className="min-w-0">
                <p className="break-words text-xs font-medium text-white/45">Terminées aujourd’hui</p>
                <p className="mt-1 text-2xl font-bold text-white">{completedTodayCount}</p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-dark bg-surface-dark p-4 sm:gap-4 sm:p-5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-300">
                <CalendarCheck size={21} />
              </span>
              <div className="min-w-0">
                <p className="break-words text-xs font-medium text-white/45">Terminées cette semaine</p>
                <p className="mt-1 text-2xl font-bold text-white">{completedThisWeekCount}</p>
              </div>
            </div>
          </div>
        )}
        {!embedded && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Feuille des tâches</h2>
              <p className="mt-1 text-sm text-white/40">Les jours sont alignés horizontalement, comme dans un tableau de planning.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreateError('')
                  setShowCreateModal(true)
                }}
                className="btn-primary px-3 py-2 text-xs"
              >
                <Plus size={15} />
                Nouvelle tâche
              </button>
              <button
                type="button"
                onClick={() => setWeekStart(getWeekStart(new Date()))}
                className="rounded-none border border-dark px-3 py-2 text-xs font-semibold text-white/60 transition-colors hover:bg-white/5 hover:text-white"
              >
                Aujourd’hui
              </button>
              <div className="flex items-center gap-3 rounded-none border border-dark bg-surface-dark px-2 py-1.5">
                <button type="button" aria-label="Semaine précédente" onClick={() => changeWeek(-1)} className="rounded-none p-1.5 text-white/50 hover:bg-white/5 hover:text-white">
                  <ChevronLeft size={17} />
                </button>
                <span className="min-w-[150px] text-center text-xs font-semibold capitalize text-white/80">{weekLabel}</span>
                <button type="button" aria-label="Semaine suivante" onClick={() => changeWeek(1)} className="rounded-none p-1.5 text-white/50 hover:bg-white/5 hover:text-white">
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-none border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            <AlertCircle size={16} />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={refreshTasks} className="inline-flex items-center gap-1 font-semibold hover:text-white">
              <RotateCcw size={14} /> Réessayer
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-none border border-dark bg-surface-dark">
          {loading ? (
            <div className="px-4 py-16 text-center text-sm text-white/40">Chargement des tâches…</div>
          ) : (
            <div className="grid w-full min-w-0 grid-cols-7 divide-x divide-[#1F1F23]">
              {days.map(renderDayColumn)}
            </div>
          )}
        </div>

        {embedded && !loading && !error && (
          <DailyTaskCharts data={dailyChartData} />
        )}

        {!embedded && !loading && (
          <section className="rounded-none border border-dark bg-surface-dark p-4">
            <div className="mb-3 flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white/55">Sans échéance</h3>
              <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-white/45">{tasksByDay.unscheduled.length}</span>
            </div>
            {tasksByDay.unscheduled.length
              ? <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{tasksByDay.unscheduled.map(renderUnscheduledTask)}</div>
              : <p className="text-xs text-white/30">Aucune tâche sans échéance.</p>}
          </section>
        )}

        {!loading && !error && visibleTasks.length === 0 && (
          <p className="text-center text-sm text-white/40">
            {search ? 'Aucune tâche ne correspond à la recherche.' : 'Aucune tâche pour le moment. Ajoutez-en une avec le bouton « Nouvelle tâche ».'}
          </p>
        )}
      </section>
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
                <label htmlFor="edit-task-title" className="mb-2 block text-xs font-bold uppercase tracking-widest text-white/40">
                  Titre de la tâche
                </label>
                <input
                  id="edit-task-title"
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
                  <label htmlFor="edit-task-date" className="mb-2 block text-xs font-bold uppercase tracking-widest text-white/40">
                    Échéance
                  </label>
                  <input
                    id="edit-task-date"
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
                  disabled={taskActionId === editingTask.id || !editTitle.trim()}
                  className="btn-primary flex-1 justify-center py-3 disabled:opacity-50"
                >
                  {taskActionId === editingTask.id ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-md rounded-2xl border border-dark bg-surface-dark p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Nouvelle tâche</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fermer"
                className="rounded-full p-2 text-white/40 transition-colors hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={createTask} className="space-y-4">
              {createError && (
                <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                  {createError}
                </p>
              )}
              <div>
                <label htmlFor="new-planning-task-title" className="mb-2 block text-xs font-bold uppercase tracking-widest text-white/40">
                  Titre de la tâche
                </label>
                <input
                  id="new-planning-task-title"
                  autoFocus
                  required
                  maxLength={255}
                  value={newTaskTitle}
                  onChange={(event) => setNewTaskTitle(event.target.value)}
                  placeholder="Qu'y a-t-il à faire ?"
                  className="auth-input"
                />
              </div>
              <div>
                <label htmlFor="new-planning-task-day" className="mb-2 block text-xs font-bold uppercase tracking-widest text-white/40">
                  Jour de la semaine affichée
                </label>
                <select
                  id="new-planning-task-day"
                  value={newTaskDay}
                  onChange={(event) => setNewTaskDay(event.target.value)}
                  className="auth-input"
                >
                  {days.map((day, index) => (
                    <option key={dateKey(day)} value={index}>
                      {formatDate(day, { weekday: 'long' })}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary flex-1 justify-center py-3"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creatingTask || !newTaskTitle.trim()}
                  className="btn-primary flex-1 justify-center py-3 disabled:opacity-50"
                >
                  {creatingTask ? 'Création…' : 'Créer la tâche'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PlannerPageWrapper>
  )
}
