import { useState, useEffect } from 'react'
import axios from 'axios'

interface Category {
  id: string
  name: string
  icon?: string
  color?: string
}

interface Expense {
  id: string
  date: string
  description: string
  amount: number
  categoryId?: string
  category?: Category
  isAdjusted?: boolean
  notes?: string
  expenseType?: string | null
}

interface EditExpenseModalProps {
  expense: Expense | null
  onClose: () => void
  onSave: () => void
}

const EditExpenseModal = ({ expense, onClose, onSave }: EditExpenseModalProps) => {
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('')
  const [matchingExpenses, setMatchingExpenses] = useState<Expense[]>([])
  const [selectedAdjustmentId, setSelectedAdjustmentId] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [expenseType, setExpenseType] = useState<string>('')
  const [expenseDate, setExpenseDate] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryIcon, setNewCategoryIcon] = useState('')
  const [newCategoryColor, setNewCategoryColor] = useState('#4ECDC4')
  const [creatingCategory, setCreatingCategory] = useState(false)

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5175'

  useEffect(() => {
    if (expense) {
      setSelectedCategoryId(expense.categoryId || '')
      setSelectedAdjustmentId(expense.adjustedById || '')
      setNotes(expense.notes || '')
      setExpenseType(expense.expenseType || '')
      // Convertir fecha a formato YYYY-MM-DD para el input date
      const date = new Date(expense.date)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      setExpenseDate(`${year}-${month}-${day}`)
      fetchCategories()
    }
  }, [expense])

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${apiUrl}/categories`)
      setCategories(response.data)
    } catch (error) {
      console.error('Error al cargar categorías:', error)
    }
  }

  const searchMatchingExpenses = async () => {
    if (!expense) return

    setSearching(true)
    try {
      // Buscar gastos/ingresos que puedan ajustar este gasto
      const targetAmount = Math.abs(expense.amount)
      const response = await axios.get(`${apiUrl}/expenses`, {
        params: {
          page: 1,
          limit: 100
        }
      })

      // Filtrar: buscar ingresos (positivos) o gastos negativos del mismo importe
      // y que no estén ya ajustados
      const matching = response.data.expenses.filter((e: Expense) => {
        if (e.id === expense.id) return false // Excluir el mismo
        if (e.isAdjusted) return false // Excluir ya ajustados
        const amount = typeof e.amount === 'number' ? e.amount : Number(e.amount)
        // Buscar ingresos positivos o gastos negativos del mismo importe (aproximado)
        return (amount > 0 || amount < 0) && Math.abs(Math.abs(amount) - targetAmount) < 0.01
      })

      setMatchingExpenses(matching)
    } catch (error) {
      console.error('Error al buscar gastos:', error)
    } finally {
      setSearching(false)
    }
  }

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      alert('El nombre de la categoría es requerido')
      return
    }

    setCreatingCategory(true)
    try {
      const response = await axios.post(`${apiUrl}/categories`, {
        name: newCategoryName.trim(),
        icon: newCategoryIcon.trim() || null,
        color: newCategoryColor || null
      })

      await fetchCategories()
      setSelectedCategoryId(response.data.id)
      setShowNewCategoryForm(false)
      setNewCategoryName('')
      setNewCategoryIcon('')
      setNewCategoryColor('#4ECDC4')
    } catch (error: any) {
      alert(error.response?.data?.error || 'Error al crear categoría')
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleSave = async () => {
    if (!expense) return

    setLoading(true)
    try {
      const updateData: any = {
        categoryId: selectedCategoryId || null,
        notes: notes.trim() || null,
        expenseType: expenseType || null
      }

      // Si se cambió la fecha, incluirla en el update
      if (expenseDate) {
        updateData.date = new Date(expenseDate)
      }

      // Si se seleccionó un ajuste, marcar ambos como ajustados
      if (selectedAdjustmentId) {
        updateData.isAdjusted = true
        updateData.adjustedById = selectedAdjustmentId

        // También marcar el gasto/ingreso relacionado como ajustado
        await axios.patch(`${apiUrl}/expenses/${selectedAdjustmentId}`, {
          isAdjusted: true,
          adjustedById: expense.id
        })
      } else if (expense.adjustedById) {
        // Si se quita el ajuste, desmarcar ambos
        updateData.isAdjusted = false
        updateData.adjustedById = null

        await axios.patch(`${apiUrl}/expenses/${expense.adjustedById}`, {
          isAdjusted: false,
          adjustedById: null
        })
      }

      await axios.patch(`${apiUrl}/expenses/${expense.id}`, updateData)
      onSave()
      onClose()
    } catch (error) {
      console.error('Error al guardar:', error)
      alert('Error al guardar los cambios')
    } finally {
      setLoading(false)
    }
  }

  if (!expense) return null

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(Math.abs(amount))
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">✏️ Editar Gasto</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          {/* Información del gasto */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <p className="font-semibold text-gray-700 mb-2">{expense.description}</p>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span className={`font-bold ${expense.amount < 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatAmount(expense.amount)}
              </span>
            </div>
          </div>

          {/* Fecha */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              📅 Fecha
            </label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              Fecha contable del movimiento
            </p>
          </div>

          {/* Categoría */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                🏷️ Categoría
              </label>
              <button
                onClick={() => setShowNewCategoryForm(!showNewCategoryForm)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                {showNewCategoryForm ? '✖️ Cancelar' : '+ Nueva categoría'}
              </button>
            </div>

            {showNewCategoryForm && (
              <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="text-sm font-semibold text-blue-900 mb-3">Nueva Categoría</h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Nombre de la categoría"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="w-full px-3 py-2 border border-blue-300 rounded-md text-sm"
                  />
                  <div className="flex gap-3">
                    <input
                      type="text"
                      placeholder="Icono (ej: 🍕)"
                      value={newCategoryIcon}
                      onChange={(e) => setNewCategoryIcon(e.target.value)}
                      className="flex-1 px-3 py-2 border border-blue-300 rounded-md text-sm"
                    />
                    <input
                      type="color"
                      value={newCategoryColor}
                      onChange={(e) => setNewCategoryColor(e.target.value)}
                      className="w-16 h-10 border border-blue-300 rounded-md"
                    />
                  </div>
                  <button
                    onClick={handleCreateCategory}
                    disabled={creatingCategory || !newCategoryName.trim()}
                    className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 text-sm"
                  >
                    {creatingCategory ? 'Creando...' : '✓ Crear categoría'}
                  </button>
                </div>
              </div>
            )}

            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
            >
              <option value="">Sin categoría</option>
              {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon || ''} {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tipo de gasto */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🏷️ Tipo de gasto
            </label>
            <select
              value={expenseType}
              onChange={(e) => setExpenseType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
            >
              <option value="">Sin clasificar</option>
              <option value="obligatorio">🔄 Obligatorio (recurrente/inevitable)</option>
              <option value="capricho">✨ Capricho (discrecional)</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Marca los gastos recurrentes e inevitables vs. los discrecionales
            </p>
          </div>

          {/* Notas */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              📝 Notas
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Añade notas adicionales sobre este gasto..."
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500 resize-none"
            />
          </div>

          {/* Ajuste con otro gasto/ingreso */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🔗 Ajustar con otro movimiento
            </label>
            <p className="text-xs text-gray-500 mb-3">
              Si este gasto fue compensado por un ingreso (ej: transferencia), selecciona el movimiento que lo anula
            </p>

            {!selectedAdjustmentId && !expense.adjustedById && (
              <button
                onClick={searchMatchingExpenses}
                disabled={searching}
                className="mb-3 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
              >
                {searching ? 'Buscando...' : '🔍 Buscar movimientos relacionados'}
              </button>
            )}

            {matchingExpenses.length > 0 && (
              <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-md">
                {matchingExpenses.map((match) => (
                  <div
                    key={match.id}
                    onClick={() => setSelectedAdjustmentId(match.id)}
                    className={`p-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 ${
                      selectedAdjustmentId === match.id ? 'bg-blue-50 border-blue-300' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{match.description}</p>
                        <p className="text-xs text-gray-500">
                          {formatDate(match.date)} • {formatAmount(match.amount)}
                        </p>
                      </div>
                      <span className={`text-sm font-bold ${
                        match.amount > 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatAmount(match.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedAdjustmentId && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-700">
                  ✅ Este gasto se marcará como ajustado/compensado
                </p>
                <button
                  onClick={() => setSelectedAdjustmentId('')}
                  className="mt-2 text-xs text-green-600 hover:text-green-800 underline"
                >
                  Cancelar ajuste
                </button>
              </div>
            )}

            {expense.adjustedById && (
              <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-700">
                  ⚠️ Este gasto ya está ajustado con otro movimiento
                </p>
              </div>
            )}
          </div>

          {/* Botones */}
          <div className="flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-4 py-2 bg-limon-500 text-white rounded-md hover:bg-limon-600 disabled:opacity-50"
            >
              {loading ? 'Guardando...' : '💾 Guardar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EditExpenseModal

