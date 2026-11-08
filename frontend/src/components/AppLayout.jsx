import Sidebar from './Sidebar.jsx'
import Header from './Header.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'

export default function AppLayout({ title, children, onSearch, onUpdate, planningWeekStart, showCreateTask = true }) {
  useScrollReveal()

  return (
    <div className="flex min-h-screen bg-dark text-white">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={title}
          onSearch={onSearch}
          onUpdate={onUpdate}
          planningWeekStart={planningWeekStart}
          showCreateTask={showCreateTask}
        />
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
