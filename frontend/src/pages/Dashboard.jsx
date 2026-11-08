import { useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import CalendarPage from './Calendar.jsx'

export default function Dashboard({ refreshKey: initialRefreshKey }) {
  const [search, setSearch] = useState('')
  const [refreshKey, setRefreshKey] = useState(initialRefreshKey || 0)
  const [planningWeekStart, setPlanningWeekStart] = useState(() => {
    const monday = new Date()
    monday.setHours(0, 0, 0, 0)
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    return monday
  })

  const handleUpdate = () => setRefreshKey(prev => prev + 1)

  return (
    <AppLayout
      title="Dashboard"
      onSearch={setSearch}
      onUpdate={handleUpdate}
      planningWeekStart={planningWeekStart}
      showCreateTask={false}
    >
      <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6">
        <CalendarPage
          embedded
          search={search}
          refreshKey={refreshKey}
          onUpdate={handleUpdate}
          onWeekStartChange={setPlanningWeekStart}
        />
      </div>
    </AppLayout>
  )
}
