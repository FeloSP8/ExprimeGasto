import { useState } from 'react'
import './App.css'
import FileUpload from './components/FileUpload'
import ExpensesList from './components/ExpensesList'
import Dashboard from './components/Dashboard'
import CategorizationRulesManager from './components/CategorizationRulesManager'
import AIAnalysis from './components/AIAnalysis'
import SpotifyCheck from './components/SpotifyCheck'

function App() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'list' | 'rules' | 'ai' | 'spotify'>('dashboard')

  const handleUploadSuccess = () => {
    setRefreshKey(prev => prev + 1)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-limon-50 to-limon-100">
      <header className="bg-limon-500 text-white shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            🍋 ExprimeGasto
          </h1>
          <p className="text-limon-100 mt-2">
            Control de gastos con sabor a calle Limón
          </p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                📥 Importar Excel
              </h2>
              <p className="text-gray-600 mb-4">
                Sube tu Excel del banco para exprimir tus gastos
              </p>
              <FileUpload onUploadSuccess={handleUploadSuccess} />
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
              <h2 className="text-xl font-bold text-gray-800 mb-3">
                💡 Sobre ExprimeGasto
              </h2>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>📊 Análisis automático de gastos</li>
                <li>🏷️ Categorización inteligente</li>
                <li>📈 Visualizaciones claras</li>
                <li>🍋 Con humor cítrico</li>
              </ul>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
              <h2 className="text-xl font-bold text-gray-800 mb-3">
                ⚙️ Configuración
              </h2>
              <button
                onClick={() => setActiveTab('rules')}
                className="w-full text-left px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md text-sm font-medium text-gray-700"
              >
                🔧 Gestionar Reglas de Categorización
              </button>
            </div>
          </div>

          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="bg-white rounded-lg shadow-lg mb-6">
              <div className="flex border-b border-gray-200">
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`flex-1 px-6 py-4 text-center font-semibold transition-colors ${
                    activeTab === 'dashboard'
                      ? 'text-limon-600 border-b-2 border-limon-600 bg-limon-50'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  📊 Dashboard
                </button>
                <button
                  onClick={() => setActiveTab('list')}
                  className={`flex-1 px-6 py-4 text-center font-semibold transition-colors ${
                    activeTab === 'list'
                      ? 'text-limon-600 border-b-2 border-limon-600 bg-limon-50'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  📋 Lista de Gastos
                </button>
                <button
                  onClick={() => setActiveTab('rules')}
                  className={`flex-1 px-6 py-4 text-center font-semibold transition-colors ${
                    activeTab === 'rules'
                      ? 'text-limon-600 border-b-2 border-limon-600 bg-limon-50'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  🔧 Reglas
                </button>
                <button
                  onClick={() => setActiveTab('ai')}
                  className={`flex-1 px-6 py-4 text-center font-semibold transition-colors ${
                    activeTab === 'ai'
                      ? 'text-limon-600 border-b-2 border-limon-600 bg-limon-50'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  🤖 Análisis IA
                </button>
                <button
                  onClick={() => setActiveTab('spotify')}
                  className={`flex-1 px-6 py-4 text-center font-semibold transition-colors ${
                    activeTab === 'spotify'
                      ? 'text-limon-600 border-b-2 border-limon-600 bg-limon-50'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  🎵 Spotify
                </button>
              </div>
            </div>

            {/* Contenido según tab activo */}
            {activeTab === 'dashboard' ? (
              <Dashboard key={refreshKey} />
            ) : activeTab === 'list' ? (
              <ExpensesList key={refreshKey} />
            ) : activeTab === 'rules' ? (
              <CategorizationRulesManager />
            ) : activeTab === 'ai' ? (
              <AIAnalysis />
            ) : (
              <SpotifyCheck />
            )}
          </div>
        </div>
      </main>

      <footer className="bg-gray-800 text-gray-400 py-6 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p>🍋 ExprimeGasto - Exprimiendo tus gastos desde calle Limón</p>
        </div>
      </footer>
    </div>
  )
}

export default App
