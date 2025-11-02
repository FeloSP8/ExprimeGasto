import { useState, useEffect } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'

interface AnalysisHistory {
  query: string
  analysis: string
  timestamp: string
}

const AIAnalysis = () => {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<AnalysisHistory[]>([])

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5175'

  // Cargar historial desde localStorage al montar
  useEffect(() => {
    const savedHistory = localStorage.getItem('aiAnalysisHistory')
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory)
        setHistory(parsed)
        // Cargar la última consulta si existe
        if (parsed.length > 0) {
          const last = parsed[parsed.length - 1]
          setQuery(last.query)
          setAnalysis(last.analysis)
        }
      } catch (e) {
        console.error('Error al cargar historial:', e)
      }
    }
  }, [])

  const exampleQueries = [
    '¿Cuáles son mis mayores gastos este mes?',
    '¿Qué categoría tiene más gastos?',
    'Analiza mis patrones de gasto y dame recomendaciones',
    '¿Cuánto gasto en promedio al mes?',
    'Identifica gastos inusuales o fuera de lo común',
    '¿Tengo un balance positivo o negativo este año?'
  ]

  const handleAnalyze = async () => {
    if (!query.trim()) {
      setError('Por favor, introduce una consulta')
      return
    }

    setLoading(true)
    setError(null)
    setAnalysis(null)

    try {
      const response = await axios.post(`${apiUrl}/ai-analysis`, {
        query: query.trim()
      })

      const analysisText = response.data.analysis
      setAnalysis(analysisText)
      
      // Guardar en historial
      const newEntry: AnalysisHistory = {
        query: query.trim(),
        analysis: analysisText,
        timestamp: new Date().toISOString()
      }
      const updatedHistory = [...history, newEntry].slice(-10) // Mantener solo las últimas 10
      setHistory(updatedHistory)
      localStorage.setItem('aiAnalysisHistory', JSON.stringify(updatedHistory))
    } catch (err: any) {
      console.error('Error al analizar:', err)
      setError(
        err.response?.data?.error || 
        err.response?.data?.message || 
        'Error al analizar con IA. Verifica que la API key de OpenAI esté configurada.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleExampleClick = (example: string) => {
    setQuery(example)
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          🤖 Análisis con IA
        </h2>
        <p className="text-sm text-gray-600 mb-4">
          Haz cualquier pregunta sobre tus gastos e ingresos. ChatGPT analizará tus datos y te dará respuestas inteligentes.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tu consulta
            </label>
            <textarea
              value={query}
              onChange={(e) => !loading && setQuery(e.target.value)}
              placeholder="Ej: ¿Cuáles son mis mayores gastos este mes?"
              className={`w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-limon-500 focus:border-limon-500 resize-none ${
                loading ? 'bg-gray-100 cursor-not-allowed' : ''
              }`}
              rows={4}
              disabled={loading}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.ctrlKey && !loading) {
                  handleAnalyze()
                }
              }}
            />
            <p className="text-xs text-gray-500 mt-1">
              Presiona Ctrl+Enter para enviar
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-2">Ejemplos de consultas:</p>
            <div className="flex flex-wrap gap-2">
              {exampleQueries.map((example, idx) => (
                <button
                  key={idx}
                  onClick={() => handleExampleClick(example)}
                  className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={loading || !query.trim()}
            className="w-full px-4 py-3 bg-limon-500 text-white rounded-md hover:bg-limon-600 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '⏳ Analizando...' : '🚀 Analizar'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="font-bold text-red-800 mb-2">❌ Error</p>
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {analysis && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              💡 Análisis
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const newHistory = [...history].filter(h => h.query !== query || h.analysis !== analysis)
                  setHistory(newHistory)
                  localStorage.setItem('aiAnalysisHistory', JSON.stringify(newHistory))
                  setAnalysis(null)
                  setQuery('')
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Limpiar
              </button>
              {history.length > 0 && (
                <button
                  onClick={() => {
                    const newHistory: AnalysisHistory[] = []
                    setHistory(newHistory)
                    localStorage.setItem('aiAnalysisHistory', JSON.stringify(newHistory))
                    setAnalysis(null)
                    setQuery('')
                  }}
                  className="text-sm text-red-500 hover:text-red-700"
                  title="Limpiar todo el historial"
                >
                  Limpiar historial
                </button>
              )}
            </div>
          </div>
          <div className="prose prose-sm max-w-none text-gray-700">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="mb-2">{children}</p>,
                h1: ({ children }) => <h1 className="text-2xl font-bold mb-3">{children}</h1>,
                h2: ({ children }) => <h2 className="text-xl font-bold mb-2">{children}</h2>,
                h3: ({ children }) => <h3 className="text-lg font-bold mb-2">{children}</h3>,
                ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                li: ({ children }) => <li className="mb-1">{children}</li>,
                code: ({ children }) => (
                  <code className="bg-gray-100 px-1 rounded text-sm">{children}</code>
                ),
                pre: ({ children }) => (
                  <pre className="bg-gray-100 p-3 rounded mb-2 overflow-x-auto">{children}</pre>
                ),
                strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                em: ({ children }) => <em className="italic">{children}</em>,
              }}
            >
              {analysis}
            </ReactMarkdown>
          </div>
        </div>
      )}

      {/* Historial */}
      {history.length > 0 && !analysis && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            📚 Historial de consultas
          </h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {history.slice().reverse().map((entry, idx) => (
              <div 
                key={idx}
                className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 cursor-pointer"
                onClick={() => {
                  setQuery(entry.query)
                  setAnalysis(entry.analysis)
                }}
              >
                <p className="text-sm font-medium text-gray-700 mb-1">{entry.query}</p>
                <p className="text-xs text-gray-500">
                  {new Date(entry.timestamp).toLocaleString('es-ES')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default AIAnalysis

