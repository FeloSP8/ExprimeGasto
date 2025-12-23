import { useState, useEffect } from 'react'
import axios from 'axios'

interface CategorizationRule {
  id: string
  match: string
  category: string
  order: number
}

interface Category {
  id: string
  name: string
  icon: string | null
  color: string | null
}

const CategorizationRulesManager = () => {
  const [rules, setRules] = useState<CategorizationRule[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingRule, setEditingRule] = useState<CategorizationRule | null>(null)
  const [formData, setFormData] = useState({
    match: '',
    category: '',
    order: 0,
    applyToExisting: false
  })
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [showRegexAssistant, setShowRegexAssistant] = useState(false)
  const [regexAssistantMode, setRegexAssistantMode] = useState<'simple' | 'advanced'>('simple')
  const [regexAssistantData, setRegexAssistantData] = useState({
    searchType: 'contains' as 'contains' | 'starts' | 'ends' | 'exact' | 'any',
    searchText: '',
    multipleWords: '',
    caseSensitive: false
  })
  const [testTexts, setTestTexts] = useState<string[]>([''])
  const [testResults, setTestResults] = useState<boolean[]>([])
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    icon: '',
    color: '#6b7280'
  })

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5175'

  useEffect(() => {
    fetchRules()
    fetchCategories()
  }, [])

  const fetchRules = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${apiUrl}/categorization-rules`)
      setRules(response.data)
    } catch (error) {
      console.error('Error al cargar reglas:', error)
      alert('Error al cargar reglas')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${apiUrl}/categories`)
      setCategories(response.data)
    } catch (error) {
      console.error('Error al cargar categorías:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.match.trim() || !formData.category.trim()) {
      alert('El patrón y la categoría son requeridos')
      return
    }

    // Validar regex
    try {
      new RegExp(formData.match, 'i')
    } catch (error) {
      alert('Patrón regex inválido')
      return
    }

    try {
      if (editingRule) {
        // Al editar, no aplicamos a existentes (solo al crear)
        const { applyToExisting, ...dataToSend } = formData
        await axios.patch(`${apiUrl}/categorization-rules/${editingRule.id}`, dataToSend)
        alert('✅ Regla actualizada correctamente')
      } else {
        // Al crear, incluir el flag de aplicar a existentes
        const response = await axios.post(`${apiUrl}/categorization-rules`, formData)
        
        // Mostrar mensaje con información sobre cuántos gastos se actualizaron
        if (formData.applyToExisting && response.data.updatedExpensesCount !== undefined) {
          const count = response.data.updatedExpensesCount
          if (count > 0) {
            alert(`✅ Regla creada y aplicada a ${count} ${count === 1 ? 'gasto existente' : 'gastos existentes'}`)
          } else {
            alert('✅ Regla creada (no se encontraron gastos que coincidan con el patrón)')
          }
        } else {
          alert('✅ Regla creada correctamente')
        }
      }

      await fetchRules()
      resetForm()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Error al guardar regla')
    }
  }

  const handleEdit = (rule: CategorizationRule) => {
    setEditingRule(rule)
    setFormData({
      match: rule.match,
      category: rule.category,
      order: rule.order,
      applyToExisting: false // Al editar, no mostrar esta opción
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta regla?')) return

    try {
      await axios.delete(`${apiUrl}/categorization-rules/${id}`)
      await fetchRules()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Error al eliminar regla')
    }
  }

  const resetForm = () => {
    setFormData({ match: '', category: '', order: 0, applyToExisting: false })
    setEditingRule(null)
    setShowForm(false)
  }

  const testPattern = (pattern: string) => {
    try {
      const regex = new RegExp(pattern, 'i')
      const testString = prompt('Introduce un texto para probar el patrón:')
      if (testString) {
        const matches = regex.test(testString)
        alert(matches ? '✅ Coincide' : '❌ No coincide')
      }
    } catch (error) {
      alert('⚠️ Patrón regex inválido')
    }
  }

  const generateRegexFromAssistant = (): string => {
    const { searchType, searchText, multipleWords, caseSensitive } = regexAssistantData

    if (searchType === 'contains') {
      // Contiene texto: simplemente buscar el texto
      return searchText.trim()
    } else if (searchType === 'starts') {
      // Empieza con: usar ^
      return `^${searchText.trim()}`
    } else if (searchType === 'ends') {
      // Termina con: usar $
      return `${searchText.trim()}$`
    } else if (searchType === 'exact') {
      // Coincidencia exacta
      return `^${searchText.trim()}$`
    } else if (searchType === 'any') {
      // Cualquiera de varias palabras (separadas por comas)
      const words = multipleWords.split(',').map(w => w.trim()).filter(w => w)
      if (words.length === 0) return ''
      // Escapar caracteres especiales y unir con |
      return words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
    }
    return ''
  }

  const testGeneratedRegex = () => {
    const pattern = generateRegexFromAssistant()
    if (!pattern) {
      alert('Por favor, completa los campos del asistente')
      return
    }

    try {
      const regex = new RegExp(pattern, regexAssistantData.caseSensitive ? '' : 'i')
      const results = testTexts
        .filter(t => t.trim())
        .map(text => regex.test(text))
      
      setTestResults(results)
      
      // Actualizar el campo de match en el formulario
      setFormData(prev => ({ ...prev, match: pattern }))
    } catch (error) {
      alert('⚠️ Error al generar la expresión regular')
      setTestResults([])
    }
  }

  const applyRegexFromAssistant = () => {
    const pattern = generateRegexFromAssistant()
    if (pattern) {
      setFormData(prev => ({ ...prev, match: pattern }))
      setShowRegexAssistant(false)
    }
  }

  const regexTemplates = [
    { name: 'Contiene palabra', example: 'mercadona', regex: 'mercadona', desc: 'Busca cualquier descripción que contenga esta palabra' },
    { name: 'Empieza con', example: 'EXP', regex: '^EXP', desc: 'Busca descripciones que empiecen con estas letras' },
    { name: 'Termina con', example: 'S.L.', regex: 'S\\.L\\.$', desc: 'Busca descripciones que terminen con esto' },
    { name: 'Cualquiera de varias', example: 'mercadona|carrefour', regex: 'mercadona|carrefour', desc: 'Busca cualquiera de estas palabras separadas por |' },
    { name: 'Con número', example: 'licencia 123', regex: 'licencia\\s+\\d+', desc: 'Busca texto seguido de espacios y números' },
  ]

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!categoryForm.name.trim()) {
      alert('El nombre de la categoría es requerido')
      return
    }

    try {
      await axios.post(`${apiUrl}/categories`, {
        name: categoryForm.name.trim(),
        icon: categoryForm.icon.trim() || null,
        color: categoryForm.color || null
      })
      alert('✅ Categoría creada correctamente')
      setCategoryForm({ name: '', icon: '', color: '#6b7280' })
      setShowCategoryModal(false)
      // Refrescar categorías para que aparezca en el select
      await fetchCategories()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Error al crear categoría')
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">⏳</div>
        <p className="text-gray-600">Cargando reglas...</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          🔧 Reglas de Categorización
        </h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-limon-500 text-white rounded-md hover:bg-limon-600 font-medium"
        >
          {showForm ? '✖️ Cancelar' : '+ Nueva Regla'}
        </button>
      </div>

      <p className="text-sm text-gray-600 mb-6">
        Define reglas regex para categorizar automáticamente tus gastos. Las reglas se aplican en orden.
        {' '}
        <button
          onClick={() => setShowCategoryModal(true)}
          className="text-xs text-gray-500 hover:text-gray-700 underline underline-offset-2"
          title="Crear nueva categoría"
        >
          Gestionar categorías
        </button>
      </p>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <h3 className="font-semibold text-gray-800 mb-4">
            {editingRule ? '✏️ Editar Regla' : '+ Nueva Regla'}
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Patrón Regex *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.match}
                  onChange={(e) => setFormData({ ...formData, match: e.target.value })}
                  placeholder="Ej: licencia\\s+\\d+"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => {
                    setShowRegexAssistant(true)
                    // Resetear el asistente cuando se abre
                    setRegexAssistantData({
                      searchType: 'contains',
                      searchText: '',
                      multipleWords: '',
                      caseSensitive: false
                    })
                    setTestTexts([''])
                    setTestResults([])
                    setRegexAssistantMode('simple')
                  }}
                  className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 text-sm whitespace-nowrap"
                  title="Asistente de expresiones regulares"
                >
                  ✨ Asistente
                </button>
                <button
                  type="button"
                  onClick={() => testPattern(formData.match)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm"
                  disabled={!formData.match.trim()}
                >
                  🧪 Probar
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Usa regex o haz clic en "Asistente" para crear patrones fácilmente. Ejemplos: <code>mercadona|carrefour</code>, <code>^exp[a-z]+</code>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Categoría *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
                required
              >
                <option value="">Selecciona una categoría</option>
                {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.icon || ''} {cat.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Selecciona una categoría existente. Si necesitas crear una nueva, usa "Gestionar categorías"
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Orden (0 = primero)
              </label>
              <input
                type="number"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
                min="0"
              />
              <p className="text-xs text-gray-500 mt-1">
                Las reglas se aplican en orden ascendente
              </p>
            </div>

            {!editingRule && (
              <div className="bg-limon-50 border border-limon-200 rounded-lg p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.applyToExisting}
                    onChange={(e) => setFormData({ ...formData, applyToExisting: e.target.checked })}
                    className="mt-1 w-5 h-5 text-limon-600 border-gray-300 rounded focus:ring-limon-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      ✨ Aplicar esta regla a gastos existentes
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      Si está marcado, la regla se aplicará a todos los gastos existentes (tengan categoría o no) que coincidan con el patrón. Esto puede actualizar categorías ya asignadas.
                    </p>
                  </div>
                </label>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-limon-500 text-white rounded-md hover:bg-limon-600 font-medium"
              >
                {editingRule ? '💾 Actualizar' : '✓ Crear'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {rules.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p className="mb-2">No hay reglas definidas</p>
            <p className="text-sm">Las reglas por defecto se usarán automáticamente</p>
          </div>
        ) : (
          rules.map((rule) => (
            <div
              key={rule.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
            >
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-xs font-semibold text-gray-500">Orden: {rule.order}</span>
                  <code className="text-sm bg-white px-2 py-1 rounded border">{rule.match}</code>
                </div>
                <p className="text-sm text-gray-700">
                  <span className="font-medium">→</span> {rule.category}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => testPattern(rule.match)}
                  className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  🧪 Probar
                </button>
                <button
                  onClick={() => handleEdit(rule)}
                  className="px-3 py-1 text-sm bg-yellow-500 text-white rounded hover:bg-yellow-600"
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDelete(rule.id)}
                  className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal asistente de regex */}
      {showRegexAssistant && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50" onClick={() => setShowRegexAssistant(false)}>
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">✨ Asistente de Expresiones Regulares</h3>
              <button
                onClick={() => setShowRegexAssistant(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              {/* Tabs: Simple / Avanzado */}
              <div className="flex gap-2 border-b border-gray-200">
                <button
                  onClick={() => setRegexAssistantMode('simple')}
                  className={`px-4 py-2 text-sm font-medium ${
                    regexAssistantMode === 'simple'
                      ? 'text-limon-600 border-b-2 border-limon-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  🎯 Modo Simple
                </button>
                <button
                  onClick={() => setRegexAssistantMode('advanced')}
                  className={`px-4 py-2 text-sm font-medium ${
                    regexAssistantMode === 'advanced'
                      ? 'text-limon-600 border-b-2 border-limon-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  🔧 Plantillas
                </button>
              </div>

              {regexAssistantMode === 'simple' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ¿Qué tipo de búsqueda quieres hacer?
                    </label>
                    <select
                      value={regexAssistantData.searchType}
                      onChange={(e) => setRegexAssistantData(prev => ({ ...prev, searchType: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="contains">📝 Contiene este texto</option>
                      <option value="starts">🚀 Empieza con este texto</option>
                      <option value="ends">🏁 Termina con este texto</option>
                      <option value="exact">🎯 Coincidencia exacta</option>
                      <option value="any">🔀 Cualquiera de varias palabras (separadas por comas)</option>
                    </select>
                  </div>

                  {regexAssistantData.searchType === 'any' ? (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Palabras a buscar (separadas por comas)
                      </label>
                      <input
                        type="text"
                        value={regexAssistantData.multipleWords}
                        onChange={(e) => setRegexAssistantData(prev => ({ ...prev, multipleWords: e.target.value }))}
                        placeholder="Ej: mercadona, carrefour, alcampo"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Escribe varias palabras separadas por comas. Se buscará cualquiera de ellas.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Texto a buscar
                      </label>
                      <input
                        type="text"
                        value={regexAssistantData.searchText}
                        onChange={(e) => setRegexAssistantData(prev => ({ ...prev, searchText: e.target.value }))}
                        placeholder="Ej: mercadona"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="caseSensitive"
                      checked={regexAssistantData.caseSensitive}
                      onChange={(e) => setRegexAssistantData(prev => ({ ...prev, caseSensitive: e.target.checked }))}
                      className="rounded"
                    />
                    <label htmlFor="caseSensitive" className="text-sm text-gray-700">
                      Distinguir mayúsculas y minúsculas
                    </label>
                  </div>

                  {/* Zona de pruebas */}
                  <div className="border-t border-gray-200 pt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🧪 Probar con ejemplos de texto
                    </label>
                    <div className="space-y-2">
                      {testTexts.map((text, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            value={text}
                            onChange={(e) => {
                              const newTexts = [...testTexts]
                              newTexts[idx] = e.target.value
                              setTestTexts(newTexts)
                            }}
                            placeholder="Ej: EXP MERCADONA MADRID"
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                          />
                          {testResults[idx] !== undefined && (
                            <span className={`text-sm font-medium ${testResults[idx] ? 'text-green-600' : 'text-red-600'}`}>
                              {testResults[idx] ? '✅' : '❌'}
                            </span>
                          )}
                          {idx === testTexts.length - 1 && (
                            <button
                              type="button"
                              onClick={() => setTestTexts([...testTexts, ''])}
                              className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                            >
                              +
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={testGeneratedRegex}
                      className="mt-2 w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm font-medium"
                    >
                      🧪 Probar Patrón
                    </button>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <p className="text-xs font-medium text-gray-600 mb-1">Patrón generado:</p>
                    <code className="text-sm text-gray-800 break-all">
                      {generateRegexFromAssistant() || '(completa los campos arriba)'}
                    </code>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={applyRegexFromAssistant}
                      disabled={!generateRegexFromAssistant()}
                      className="flex-1 px-4 py-2 bg-limon-500 text-white rounded-md hover:bg-limon-600 font-medium text-sm disabled:opacity-50"
                    >
                      ✓ Usar este patrón
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRegexAssistant(false)}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-sm"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">
                    Selecciona una plantilla común o úsala como referencia:
                  </p>
                  <div className="space-y-3">
                    {regexTemplates.map((template, idx) => (
                      <div
                        key={idx}
                        className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, match: template.regex }))
                          setShowRegexAssistant(false)
                        }}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-semibold text-gray-800">{template.name}</p>
                            <p className="text-xs text-gray-500 mt-1">{template.desc}</p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded border flex-1">
                            {template.regex}
                          </code>
                          <span className="text-xs text-gray-400">Ej: "{template.example}"</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal discreto para crear categorías */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50" onClick={() => setShowCategoryModal(false)}>
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Nueva Categoría</h3>
              <button
                onClick={() => setShowCategoryModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleCategorySubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre *
                </label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="Ej: Tecnología"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Icono (opcional)
                </label>
                <input
                  type="text"
                  value={categoryForm.icon}
                  onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                  placeholder="Ej: 💻"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
                  maxLength={2}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Un solo emoji o carácter
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Color (opcional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={categoryForm.color}
                    onChange={(e) => setCategoryForm({ ...categoryForm, color: e.target.value })}
                    className="w-12 h-10 border border-gray-300 rounded cursor-pointer"
                  />
                  <input
                    type="text"
                    value={categoryForm.color}
                    onChange={(e) => setCategoryForm({ ...categoryForm, color: e.target.value })}
                    placeholder="#6b7280"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-limon-500 text-white rounded-md hover:bg-limon-600 font-medium text-sm"
                >
                  Crear
                </button>
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-sm"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default CategorizationRulesManager


