import { CirclePlayIcon } from "lucide-react"

const chartWidth = 600
const chartHeight = 300
const left = 60
const right = 18
const top = 20
const bottom = 38
const plotHeight = chartHeight - top - bottom
const plotWidth = chartWidth - left - right

function ChartPanel({ title, description, children }) {
  return (
    <section className="min-w-0  border border-dark  p-4 sm:p-2">
      <div className="mb-4">
        <h2 className="text-sm font-bold text-white">{title}</h2>
      </div>
      {children}
    </section>
  )
}

export default function DailyTaskCharts({ data }) {
  const maxTasks = Math.max(1, ...data.map(({ completed }) => completed))
  const taskAxisMax = Math.max(4, Math.ceil(maxTasks / 4) * 4)
  const taskTicks = Array.from({ length: 5 }, (_, index) => taskAxisMax * index / 4)
  const bars = data.map((day, index) => {
    const slotWidth = plotWidth / data.length
    const barHeight = (day.completed / taskAxisMax) * plotHeight
    const x = left + index * slotWidth + slotWidth * 0.25
    const y = top + plotHeight - barHeight
    return { ...day, x, y, width: slotWidth * 0.5, height: barHeight }
  })

  const points = data.map((day, index) => {
    const x = left + index * plotWidth / (data.length - 1)
    const y = top + plotHeight - (day.performance / 100) * plotHeight
    return { ...day, x, y }
  })
  const linePoints = points.map(({ x, y }) => `${x},${y}`).join(' ')
  const areaPoints = `${left},${top + plotHeight} ${linePoints} ${left + plotWidth},${top + plotHeight}`

  return (
    <div className="grid min-w-0 gap-3 lg:grid-cols-2">
      <ChartPanel
        title="Tâches terminées par jour"
        
       
      >
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          role="img"
          className="h-auto w-full"
        >
          {taskTicks.map((tick) => {
            const y = top + plotHeight - (tick / taskAxisMax) * plotHeight
            return (
              <g key={tick}>
              
                <text x={left - 10} y={y + 4} textAnchor="end" fill="#ddddee" fontSize="16">
                  {Math.round(tick)}
                </text>
              </g>
            )
          })}
          {bars.map((bar) => (
            <g key={bar.key}>
              <title>{bar.fullLabel} : {bar.completed} tâche{bar.completed === 1 ? '' : 's'} terminée{bar.completed === 1 ? '' : 's'}</title>
              <rect
                x={bar.x}
                y={bar.y}
                width={bar.width + 10}
                height={Math.max(bar.height, 2)}
                fill="#2ab9dd"
                fillOpacity="0.99"
              />
              <text
                x={bar.x + bar.width}
                textAnchor="middle"
                fill="#d7ccff"
                fontSize="16"
              >
                {bar.completed}
              </text>
              <text
                x={bar.x + bar.width / 2}
                y={chartHeight - 12}
                textAnchor="middle"
                fill="#e7e7f0"
                fontSize="16"
              >
                {bar.label}
              </text>
            </g>
          ))}
        </svg>
      </ChartPanel>

      <ChartPanel
        title="Performance"
        
      >
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          role="img"
          className="h-auto w-full"
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = top + plotHeight - (tick / 100) * plotHeight
            return (
              <g key={tick}>
                
                <text x={left - 10} y={y + 4} textAnchor="end" fill="#e9e9f5" fontSize="11">
                  {tick}%
                </text>
              </g>
            )
          })}
          <polygon points={areaPoints} fill="#6ab992" fillOpacity="0.05" />
          <poline
            points={linePoints}
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            
            
          />
          {points.map((point) => (
            <g key={point.key}>
              <title>{point.fullLabel} : {point.performance}% terminé</title>
              <circle cx={point.x} cy={point.y} r="5" fill="#34d399" stroke="#121214" strokeWidth="2" />
              <text
                x={point.x}
                y={chartHeight - 12}
                textAnchor="middle"
                fill="#f2f2f8"
                fontSize="11"
              >
                {point.label}
              </text>
            </g>
          ))}
        </svg>
      </ChartPanel>
    </div>
  )
}
