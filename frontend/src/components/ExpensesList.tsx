import { useState, useEffect } from 'react'
import axios from 'axios'
import EditExpenseModal from './EditExpenseModal'

interface Category {
  id: string
  name: string
  icon?: string
  color?: string
}

interface Expense {
  id: string
  date: string
  valueDate?: string
  description: string
  amount: number
  currency: string
  source: string
  balance?: number
  category?: Category
  isAdjusted?: boolean
  adjustedById?: string
  categoryId?: string
  notes?: string
  expenseType?: string | null
}

interface PaginationInfo {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface Filters {
  type?: 'gastos' | 'ingresos' | 'all'
  source?: 'pendiente' | 'contabilizado' | 'all'
  categoryId?: string
  month?: string
  year?: string
  startDate?: string
  endDate?: string
  minAmount?: string
  maxAmount?: string
  search?: string
  expenseType?: 'obligatorio' | 'capricho' | 'all'
}

const ExpensesList = () => {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [totalAmount, setTotalAmount] = useState<number>(0)
  const [totalExpenses, setTotalExpenses] = useState<number>(0)
  const [totalIncome, setTotalIncome] = useState<number>(0)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [filters, setFilters] = useState<Filters>({
    type: 'all',
    source: 'all',
    expenseType: 'all'
  })

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5175'

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    fetchExpenses()
    fetchTotalAmount()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page, filters])

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${apiUrl}/categories`)
      setCategories(response.data)
    } catch (err) {
      console.error('Error al cargar categorías:', err)
    }
  }

  const buildFilterParams = () => {
    const params: any = {}
    
    // Añadir filtros al request
    if (filters.type && filters.type !== 'all') {
      params.type = filters.type
    }
    if (filters.source && filters.source !== 'all') {
      params.source = filters.source
    }
    if (filters.categoryId) {
      params.categoryId = filters.categoryId
    }
    if (filters.month) {
      params.month = filters.month
    }
    if (filters.year) {
      params.year = filters.year
    }
    if (filters.startDate) {
      params.startDate = filters.startDate
    }
    if (filters.endDate) {
      params.endDate = filters.endDate
    }
    if (filters.minAmount) {
      params.minAmount = parseFloat(filters.minAmount)
    }
    if (filters.maxAmount) {
      params.maxAmount = parseFloat(filters.maxAmount)
    }
    if (filters.search && filters.search.trim()) {
      params.search = filters.search.trim()
    }
    if (filters.expenseType && filters.expenseType !== 'all') {
      params.expenseType = filters.expenseType
    }
    if (filters.categoryId === 'null') {
      params.categoryId = 'null'
    }
    
    return params
  }

  const fetchExpenses = async () => {
    setLoading(true)
    setError(null)

    try {
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
        ...buildFilterParams()
      }

      const response = await axios.get(`${apiUrl}/expenses`, { params })

      setExpenses(response.data.expenses)
      setPagination(response.data.pagination)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al cargar los gastos')
      console.error('Error en fetchExpenses:', err)
      // No resetear expenses en caso de error, mantener lo que había
    } finally {
      setLoading(false)
    }
  }

  // Función helper para convertir amount a número
  const toNumber = (value: any): number => {
    if (value === null || value === undefined) return 0
    if (typeof value === 'number') return value
    if (typeof value === 'object' && 'toNumber' in value) {
      return (value as any).toNumber()
    }
    const parsed = Number(value)
    return isNaN(parsed) ? 0 : parsed
  }

  const fetchTotalAmount = async () => {
    try {
      // Obtener todos los gastos que coinciden con los filtros (sin paginación)
      const params: any = {
        limit: 10000, // Límite alto para obtener todos
        ...buildFilterParams()
      }

      const response = await axios.get(`${apiUrl}/expenses`, { params })
      const allExpenses = response.data.expenses || []
      
      // Calcular totales convirtiendo los amounts correctamente
      let total = 0
      let expensesTotal = 0
      let incomeTotal = 0
      
      allExpenses.forEach((expense: Expense | any) => {
        const amount = toNumber(expense.amount)
        
        total += amount
        
        if (amount < 0) {
          // Es un gasto (negativo)
          expensesTotal += Math.abs(amount)
        } else if (amount > 0) {
          // Es un ingreso (positivo)
          incomeTotal += amount
        }
      })
      
      setTotalAmount(total || 0)
      setTotalExpenses(expensesTotal || 0)
      setTotalIncome(incomeTotal || 0)
    } catch (err: any) {
      console.error('Error al calcular total:', err)
      // Si falla, calcular con los gastos visibles como fallback
      let visibleTotal = 0
      let visibleExpenses = 0
      let visibleIncome = 0
      
      expenses.forEach(expense => {
        const amount = toNumber(expense.amount)
        visibleTotal += amount
        
        if (amount < 0) {
          visibleExpenses += Math.abs(amount)
        } else if (amount > 0) {
          visibleIncome += amount
        }
      })
      
      setTotalAmount(visibleTotal || 0)
      setTotalExpenses(visibleExpenses || 0)
      setTotalIncome(visibleIncome || 0)
    }
  }

  const handleFilterChange = (key: keyof Filters, value: string | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPagination(prev => ({ ...prev, page: 1 })) // Resetear a primera página
    // El useEffect se encargará de recargar datos y recalcular totales
  }

  const clearFilters = () => {
    setFilters({
      type: 'all',
      source: 'all',
      expenseType: 'all'
    })
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const handleDeleteAll = async () => {
    if (!confirm('¿Estás SEGURO de que quieres eliminar TODOS los gastos? Esta acción no se puede deshacer.')) {
      return
    }

    if (!confirm('Última confirmación: ¿Realmente quieres borrar TODOS los gastos de la base de datos?')) {
      return
    }

    setLoading(true)
    try {
      await axios.delete(`${apiUrl}/expenses?confirm=true`)
      alert('✅ Todos los gastos han sido eliminados')
      setFilters({
        type: 'all',
        source: 'all',
        expenseType: 'all'
      })
      setPagination(prev => ({ ...prev, page: 1 }))
      await fetchExpenses()
      await fetchTotalAmount()
    } catch (err: any) {
      alert(err.response?.data?.error || 'Error al eliminar gastos')
      console.error(err)
    } finally {
      setLoading(false)
      setShowDeleteConfirm(false)
    }
  }

  const activeFiltersCount = Object.values(filters).filter(
    v => v && v !== 'all' && v !== '' && v !== undefined
  ).length

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatAmount = (amount: number) => {
    const formatted = new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(Math.abs(amount))

    return amount < 0 ? `-${formatted}` : formatted
  }

  // No retornar early, mantener la estructura completa con filtros

  // Obtener años y meses únicos para los selectores
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)
  const months = [
    { value: '1', label: 'Enero' },
    { value: '2', label: 'Febrero' },
    { value: '3', label: 'Marzo' },
    { value: '4', label: 'Abril' },
    { value: '5', label: 'Mayo' },
    { value: '6', label: 'Junio' },
    { value: '7', label: 'Julio' },
    { value: '8', label: 'Agosto' },
    { value: '9', label: 'Septiembre' },
    { value: '10', label: 'Octubre' },
    { value: '11', label: 'Noviembre' },
    { value: '12', label: 'Diciembre' }
  ]

  return (
    <div className="bg-white rounded-lg shadow-lg">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            📋 Gastos e Ingresos
            <span className="text-sm font-normal text-gray-500">
              ({pagination.total} registros)
            </span>
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2 bg-limon-500 text-white rounded-md hover:bg-limon-600 font-medium text-sm flex items-center gap-2"
            >
              🔍 Filtros
              {activeFiltersCount > 0 && (
                <span className="bg-limon-700 text-white text-xs px-2 py-0.5 rounded-full">
                  {activeFiltersCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 font-medium text-sm"
              title="Eliminar todos los gastos"
            >
              🗑️ Borrar Todo
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="bg-gray-50 rounded-lg p-4 space-y-4 border border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Buscar en descripción */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  🔎 Buscar
                </label>
                <input
                  type="text"
                  value={filters.search || ''}
                  onChange={(e) => handleFilterChange('search', e.target.value || undefined)}
                  placeholder="Buscar en descripción..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>

              {/* Tipo: Gastos/Ingresos */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  💰 Tipo
                </label>
                <select
                  value={filters.type || 'all'}
                  onChange={(e) => handleFilterChange('type', e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="all">Todos</option>
                  <option value="gastos">Solo Gastos</option>
                  <option value="ingresos">Solo Ingresos</option>
                </select>
              </div>

              {/* Fuente: Pendiente/Contabilizado */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  📄 Fuente
                </label>
                <select
                  value={filters.source || 'all'}
                  onChange={(e) => handleFilterChange('source', e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="all">Todas</option>
                  <option value="pendiente">Pendientes</option>
                  <option value="contabilizado">Contabilizados</option>
                </select>
              </div>

              {/* Categoría */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  🏷️ Categoría
                </label>
                <select
                  value={filters.categoryId || ''}
                  onChange={(e) => handleFilterChange('categoryId', e.target.value || undefined)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Todas las categorías</option>
                  <option value="null">Sin categoría</option>
                  {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  📅 Mes
                </label>
                <select
                  value={filters.month || ''}
                  onChange={(e) => handleFilterChange('month', e.target.value || undefined)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Todos los meses</option>
                  {months.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Año */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  📆 Año
                </label>
                <select
                  value={filters.year || ''}
                  onChange={(e) => handleFilterChange('year', e.target.value || undefined)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Todos los años</option>
                  {years.map((y) => (
                    <option key={y} value={y.toString()}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Importe mínimo */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  💵 Importe Mínimo (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={filters.minAmount || ''}
                  onChange={(e) => handleFilterChange('minAmount', e.target.value || undefined)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>

              {/* Importe máximo */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  💵 Importe Máximo (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={filters.maxAmount || ''}
                  onChange={(e) => handleFilterChange('maxAmount', e.target.value || undefined)}
                  placeholder="999999.99"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>

              {/* Tipo de gasto */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  🏷️ Tipo de Gasto
                </label>
                <select
                  value={filters.expenseType || 'all'}
                  onChange={(e) => handleFilterChange('expenseType', e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="all">Todos</option>
                  <option value="obligatorio">🔄 Obligatorios</option>
                  <option value="capricho">✨ Caprichos</option>
                </select>
              </div>

            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900 underline"
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800 font-semibold">❌ {error}</p>
            <button
              onClick={fetchExpenses}
              className="mt-2 text-sm text-red-700 hover:text-red-900 underline"
            >
              Reintentar
            </button>
          </div>
        )}

        {showDeleteConfirm && (
          <div className="mt-4 bg-red-50 border-2 border-red-300 rounded-lg p-4">
            <p className="text-red-800 font-bold mb-2">⚠️ Advertencia: Acción Destructiva</p>
            <p className="text-sm text-red-700 mb-4">
              Esta acción eliminará <strong>TODOS</strong> los gastos e ingresos de la base de datos.
              Esta acción <strong>NO se puede deshacer</strong>.
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleDeleteAll}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 font-medium text-sm"
              >
                Sí, eliminar TODO
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 font-medium text-sm"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {loading && expenses.length === 0 ? (
        <div className="p-8 text-center">
          <div className="text-6xl mb-4">⏳</div>
          <p className="text-gray-600">Cargando gastos...</p>
        </div>
      ) : expenses.length === 0 ? (
        <div className="p-8 text-center">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-gray-600 font-medium">No hay gastos que coincidan con los filtros</p>
          <p className="text-sm text-gray-500 mt-2">
            {activeFiltersCount > 0 
              ? 'Intenta ajustar los filtros para ver más resultados'
              : 'Sube tu Excel del banco para comenzar a exprimir tus gastos'}
          </p>
        </div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Fecha
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Descripción
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Categoría
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Importe
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tipo
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {expenses.map((expense) => (
              <tr 
                key={expense.id} 
                className={`hover:bg-gray-50 transition-colors ${
                  expense.isAdjusted ? 'opacity-50 bg-gray-100' : ''
                }`}
              >
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {formatDate(expense.date)}
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {expense.description}
                        {expense.isAdjusted && (
                          <span className="text-xs text-gray-500" title="Ajustado/Compensado">
                            ✓
                          </span>
                        )}
                        {expense.notes && (
                          <span className="text-xs text-blue-500" title={expense.notes}>
                            📝
                          </span>
                        )}
                        {expense.expenseType && (
                          <span 
                            className={`text-xs px-1.5 py-0.5 rounded ${
                              expense.expenseType === 'obligatorio' 
                                ? 'bg-blue-100 text-blue-700' 
                                : 'bg-purple-100 text-purple-700'
                            }`}
                            title={expense.expenseType === 'obligatorio' ? 'Gasto obligatorio/recurrente' : 'Capricho/discrecional'}
                          >
                            {expense.expenseType === 'obligatorio' ? '🔄' : '✨'}
                          </span>
                        )}
                      </div>
                      {expense.notes && (
                        <p className="text-xs text-gray-500 italic mt-1">{expense.notes}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <select
                    value={expense.categoryId || ''}
                    onChange={async (e) => {
                      const newCategoryId = e.target.value || null
                      try {
                        await axios.patch(`${apiUrl}/expenses/${expense.id}`, {
                          categoryId: newCategoryId
                        })
                        // Refrescar la lista y totales
                        await fetchExpenses()
                        await fetchTotalAmount()
                      } catch (err) {
                        console.error('Error al actualizar categoría:', err)
                        alert('Error al actualizar la categoría')
                      }
                    }}
                    className="text-xs border border-gray-300 rounded-md px-2 py-1 focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
                    style={expense.category ? {
                      backgroundColor: expense.category.color + '20',
                      color: expense.category.color,
                      borderColor: expense.category.color + '40'
                    } : {}}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="">Sin categoría</option>
                    {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.icon} {cat.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium">
                  <span
                    className={
                      expense.amount < 0 ? 'text-red-600' : 'text-green-600'
                    }
                  >
                    {formatAmount(expense.amount)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-xs">
                  <span
                    className={`inline-flex px-2 py-1 rounded-full font-semibold ${
                      expense.source === 'pendiente'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {expense.source}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                  <button
                    onClick={() => setEditingExpense(expense)}
                    className="text-limon-600 hover:text-limon-800 font-medium"
                  >
                    ✏️ Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {/* Sumatorio total */}
        <div className="border-t-2 border-gray-300 bg-gray-50">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-gray-700">
                Total de gastos filtrados:
              </span>
              <span className="text-sm text-gray-500">
                {pagination.total} {pagination.total === 1 ? 'registro' : 'registros'}
              </span>
            </div>
            <div className="flex items-center gap-6">
              {/* Total de gastos (negativos) */}
              <div className="text-right">
                <div className="text-xs text-gray-500 mb-1">Total Gastos</div>
                <div className="text-lg font-bold text-red-600">
                  {formatAmount((totalExpenses || 0) * -1)}
                </div>
              </div>
              {/* Total de ingresos (positivos) */}
              <div className="text-right">
                <div className="text-xs text-gray-500 mb-1">Total Ingresos</div>
                <div className="text-lg font-bold text-green-600">
                  {formatAmount(totalIncome || 0)}
                </div>
              </div>
              {/* Balance neto */}
              <div className="text-right border-l-2 border-gray-300 pl-6">
                <div className="text-xs text-gray-500 mb-1">Balance Neto</div>
                <div className={`text-xl font-bold ${
                  (totalAmount || 0) < 0 ? 'text-red-600' : (totalAmount || 0) > 0 ? 'text-green-600' : 'text-gray-600'
                }`}>
                  {formatAmount(totalAmount || 0)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
            }
            disabled={pagination.page === 1}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ← Anterior
          </button>
          <span className="text-sm text-gray-700">
            Página {pagination.page} de {pagination.totalPages}
          </span>
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
            }
            disabled={pagination.page === pagination.totalPages}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Siguiente →
          </button>
        </div>
      )}

      {editingExpense && (
        <EditExpenseModal
          expense={editingExpense}
          onClose={() => setEditingExpense(null)}
          onSave={() => {
            setEditingExpense(null)
            fetchExpenses()
            fetchTotalAmount()
          }}
        />
      )}
    </div>
  )
}

export default ExpensesList
