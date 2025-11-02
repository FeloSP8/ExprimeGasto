import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine
} from 'recharts'

interface Summary {
  totalExpenses: number
  monthExpenses: number
  yearExpenses: number
  totalIncome: number
  monthIncome: number
  yearIncome: number
  totalCount: number
  balance: number
  monthBalance: number
}

interface CategoryData {
  name: string
  total: number
}

interface MonthlyData {
  month: string
  monthName: string
  expenses: number
  income: number
  balance: number
}

interface TopExpense {
  id: string
  description: string
  amount: number
  date: string
  category: string
}

const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
  '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B739', '#52BE80'
]

const Dashboard = () => {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [categories, setCategories] = useState<CategoryData[]>([])
  const [monthly, setMonthly] = useState<MonthlyData[]>([])
  const [topExpenses, setTopExpenses] = useState<TopExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'all' | 'month' | 'year'>('all')
  const [selectedMonth, setSelectedMonth] = useState<string>('')
  const [selectedYear, setSelectedYear] = useState<string>('')

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5175'

  useEffect(() => {
    fetchData()
  }, [period, selectedMonth, selectedYear])

  const fetchData = async () => {
    setLoading(true)
    try {
      const categoryParams: any = { period }
      if (selectedMonth && selectedYear) {
        categoryParams.month = selectedMonth
        categoryParams.year = selectedYear
      }

      const [summaryRes, categoriesRes, monthlyRes, topRes] = await Promise.all([
        axios.get(`${apiUrl}/analytics/summary`),
        axios.get(`${apiUrl}/analytics/by-category`, { params: categoryParams }),
        axios.get(`${apiUrl}/analytics/monthly`, { params: { months: 12 } }),
        axios.get(`${apiUrl}/analytics/top-expenses`, { params: { limit: 5 } })
      ])

      setSummary(summaryRes.data)
      setCategories(categoriesRes.data)
      setMonthly(monthlyRes.data)
      setTopExpenses(topRes.data)
    } catch (error) {
      console.error('Error al cargar datos:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short'
    })
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">⏳</div>
        <p className="text-gray-600">Cargando análisis...</p>
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">📊</div>
        <p className="text-gray-600">No hay datos para analizar</p>
      </div>
    )
  }

  const topCategories = categories.slice(0, 5)
  const chartData = monthly.slice(-6) // Últimos 6 meses

  return (
    <div className="space-y-6">
      {/* Tarjetas de resumen */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-6 border border-red-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-700 font-medium">Gastos del Mes</p>
              <p className="text-3xl font-bold text-red-900 mt-2">
                {formatCurrency(summary.monthExpenses)}
              </p>
            </div>
            <div className="text-4xl">💸</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700 font-medium">Ingresos del Mes</p>
              <p className="text-3xl font-bold text-green-900 mt-2">
                {formatCurrency(summary.monthIncome)}
              </p>
            </div>
            <div className="text-4xl">💰</div>
          </div>
        </div>

        <div className={`bg-gradient-to-br rounded-lg p-6 border ${
          summary.monthBalance >= 0
            ? 'from-blue-50 to-blue-100 border-blue-200'
            : 'from-orange-50 to-orange-100 border-orange-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                summary.monthBalance >= 0 ? 'text-blue-700' : 'text-orange-700'
              }`}>
                Balance del Mes
              </p>
              <p className={`text-3xl font-bold mt-2 ${
                summary.monthBalance >= 0 ? 'text-blue-900' : 'text-orange-900'
              }`}>
                {formatCurrency(summary.monthBalance)}
              </p>
            </div>
            <div className="text-4xl">{summary.monthBalance >= 0 ? '📈' : '📉'}</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6 border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-purple-700 font-medium">Total Registros</p>
              <p className="text-3xl font-bold text-purple-900 mt-2">
                {summary.totalCount.toLocaleString('es-ES')}
              </p>
            </div>
            <div className="text-4xl">📋</div>
          </div>
        </div>
      </div>

      {/* Evolución mensual */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          📈 Evolución Mensual (Últimos 6 meses)
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <defs>
              <linearGradient id="negativeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEE2E2" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#FCA5A5" stopOpacity={0.5} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="monthName" />
            <YAxis />
            <ReferenceLine y={0} stroke="#DC2626" strokeWidth={2} strokeDasharray="5 5" />
            {(() => {
              // Encontrar el valor mínimo del balance para crear el área de zona negativa
              const minBalance = Math.min(...chartData.map(d => d.balance));
              if (minBalance < 0 && chartData.length > 0) {
                // Usar los valores del primer y último mes para cubrir todo el rango
                const firstMonth = chartData[0].monthName;
                const lastMonth = chartData[chartData.length - 1].monthName;
                return (
                  <ReferenceArea
                    key="negative-area"
                    x1={firstMonth}
                    x2={lastMonth}
                    y1={minBalance * 1.2} // Un poco más abajo del mínimo para cubrir bien
                    y2={0}
                    fill="url(#negativeGradient)"
                    stroke="#EF4444"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                );
              }
              return null;
            })()}
            <Tooltip 
              formatter={(value: number) => formatCurrency(value)}
              contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '8px' }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="expenses"
              stroke="#EF4444"
              strokeWidth={2}
              name="Gastos"
              dot={{ fill: '#EF4444', r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="income"
              stroke="#10B981"
              strokeWidth={2}
              name="Ingresos"
              dot={{ fill: '#10B981', r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="balance"
              stroke="#3B82F6"
              strokeWidth={3}
              name="Balance"
              dot={{ fill: '#3B82F6', r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
        {chartData.some(d => d.balance < 0) && (
          <div className="mt-2 text-sm text-red-600 flex items-center gap-2">
            <span className="w-4 h-4 bg-red-200 rounded"></span>
            <span>Área roja indica balance negativo</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gastos por categoría */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              🏷️ Gastos por Categoría
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={period}
                onChange={(e) => {
                  setPeriod(e.target.value as 'all' | 'month' | 'year')
                  if (e.target.value === 'all') {
                    setSelectedMonth('')
                    setSelectedYear('')
                  }
                }}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">Todo</option>
                <option value="year">Año</option>
                <option value="month">Mes</option>
              </select>
              {period === 'month' && (
                <>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">Todos</option>
                    <option value="1">Enero</option>
                    <option value="2">Febrero</option>
                    <option value="3">Marzo</option>
                    <option value="4">Abril</option>
                    <option value="5">Mayo</option>
                    <option value="6">Junio</option>
                    <option value="7">Julio</option>
                    <option value="8">Agosto</option>
                    <option value="9">Septiembre</option>
                    <option value="10">Octubre</option>
                    <option value="11">Noviembre</option>
                    <option value="12">Diciembre</option>
                  </select>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">Año</option>
                    {Array.from({ length: 5 }, (_, i) => {
                      const year = new Date().getFullYear() - i
                      return (
                        <option key={year} value={year.toString()}>
                          {year}
                        </option>
                      )
                    })}
                  </select>
                </>
              )}
              {period === 'year' && (
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Año actual</option>
                  {Array.from({ length: 5 }, (_, i) => {
                    const year = new Date().getFullYear() - i
                    return (
                      <option key={year} value={year.toString()}>
                        {year}
                      </option>
                    )
                  })}
                </select>
              )}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topCategories} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={120} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Bar dataKey="total" fill="#4ECDC4" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Distribución porcentual */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            🥧 Distribución por Categoría
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={topCategories}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="total"
              >
                {topCategories.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top gastos */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          🔥 Top 5 Gastos Más Altos
        </h2>
        <div className="space-y-3">
          {topExpenses.map((expense, index) => (
            <div
              key={expense.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="text-2xl font-bold text-gray-400">#{index + 1}</div>
                <div>
                  <p className="font-semibold text-gray-800">{expense.description}</p>
                  <p className="text-sm text-gray-500">
                    {expense.category} • {formatDate(expense.date)}
                  </p>
                </div>
              </div>
              <div className="text-xl font-bold text-red-600">
                {formatCurrency(expense.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Comparación ingresos vs gastos */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          💰 Comparación Ingresos vs Gastos (Últimos 6 meses)
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="monthName" />
            <YAxis />
            <Tooltip formatter={(value: number) => formatCurrency(value)} />
            <Legend />
            <Bar dataKey="income" fill="#10B981" name="Ingresos" />
            <Bar dataKey="expenses" fill="#EF4444" name="Gastos" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default Dashboard

