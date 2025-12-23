import { useState, useCallback } from 'react'
import axios from 'axios'

interface FileUploadProps {
  onUploadSuccess: () => void
}

interface UploadResult {
  message: string
  summary: {
    totalRows: number
    imported: number
    skipped?: number
    warnings?: number
    errors: number
    stoppedAtDuplicate?: boolean
    duplicateFoundAt?: number
  }
  duplicate?: {
    row: number
    data: any
    existing: any
  }
  imported?: Array<{
    source: string
    bookingDate: string
    description: string
    amount: number
    currency: string
  }>
  skipped?: Array<{
    row: number
    reason: string
    data: any
  }>
  warnings?: Array<{
    row: number
    reason: string
    data: any
    existing?: any
  }>
  errors?: Array<{
    row: number
    error: string
    data: any
  }>
}

const FileUpload = ({ onUploadSuccess }: FileUploadProps) => {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5175'

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)

    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      setFile(droppedFile)
    }
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setDragOver(false)
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)
    setError(null)
    setResult(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await axios.post(`${apiUrl}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      setResult(response.data)
      setFile(null)
      onUploadSuccess()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al subir el archivo')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragOver
            ? 'border-limon-500 bg-limon-50'
            : 'border-gray-300 hover:border-limon-400'
        }`}
      >
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileChange}
          className="hidden"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          <div className="text-6xl mb-4">📎</div>
          <p className="text-gray-700 font-medium mb-2">
            Arrastra tu Excel aquí o haz clic para seleccionar
          </p>
          <p className="text-sm text-gray-500">
            Formatos aceptados: .xlsx, .xls, .csv
          </p>
        </label>
      </div>

      {file && (
        <div className="bg-limon-50 border border-limon-200 rounded-lg p-4">
          <p className="text-sm font-medium text-gray-700">
            Archivo seleccionado:
          </p>
          <p className="text-sm text-gray-600">{file.name}</p>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="mt-3 w-full bg-limon-500 hover:bg-limon-600 text-white font-bold py-2 px-4 rounded transition-colors disabled:opacity-50"
          >
            {uploading ? '⏳ Exprimiendo...' : '🍋 Exprimir Excel'}
          </button>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className={`border rounded-lg p-4 ${
            result.summary.stoppedAtDuplicate 
              ? 'bg-blue-50 border-blue-200' 
              : 'bg-green-50 border-green-200'
          }`}>
            <p className={`font-bold mb-2 ${
              result.summary.stoppedAtDuplicate 
                ? 'text-blue-800' 
                : 'text-green-800'
            }`}>
              {result.summary.stoppedAtDuplicate ? '🛑' : '✅'} {result.message}
            </p>
            <div className={`text-sm space-y-1 ${
              result.summary.stoppedAtDuplicate 
                ? 'text-blue-700' 
                : 'text-green-700'
            }`}>
              <p>📊 Total: {result.summary.totalRows} filas</p>
              <p>✅ Importados: {result.summary.imported}</p>
              {result.summary.stoppedAtDuplicate && (
                <p className="font-semibold">
                  🛑 Importación detenida en fila {result.summary.duplicateFoundAt} (duplicado encontrado)
                </p>
              )}
              {result.summary.skipped !== undefined && result.summary.skipped > 0 && (
                <p className="text-blue-700">
                  ⏭️ Saltados: {result.summary.skipped} (duplicados exactos - se respetaron tus cambios)
                </p>
              )}
              {result.summary.warnings !== undefined && result.summary.warnings > 0 && (
                <p className="text-orange-700">
                  ⚠️ Advertencias: {result.summary.warnings} (registros similares - revisar manualmente)
                </p>
              )}
              {result.summary.errors > 0 && (
                <p className="text-red-700">❌ Errores: {result.summary.errors}</p>
              )}
            </div>
          </div>

          {result.duplicate && (
            <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4">
              <p className="font-bold text-blue-800 mb-3">
                🛑 Duplicado Encontrado - Importación Detenida
              </p>
              <p className="text-sm text-blue-700 mb-3">
                Se encontró un registro duplicado en la fila {result.duplicate.row}. 
                La importación se detuvo automáticamente para evitar duplicados. 
                Se importaron {result.summary.imported} registros nuevos antes del duplicado.
              </p>
              <div className="bg-white border border-blue-200 rounded p-3 text-sm">
                <p className="font-semibold text-blue-700 mb-2">Registro duplicado:</p>
                <div className="space-y-1 text-gray-700">
                  <p><strong>Fila:</strong> {result.duplicate.row}</p>
                  <p><strong>Descripción:</strong> {result.duplicate.data?.description}</p>
                  <p><strong>Importe:</strong> {result.duplicate.data?.amount}€</p>
                  <p><strong>Fecha:</strong> {result.duplicate.data?.bookingDate}</p>
                  <p><strong>Fuente:</strong> {result.duplicate.data?.source}</p>
                </div>
                {result.duplicate.existing && (
                  <div className="mt-3 pt-3 border-t border-blue-200">
                    <p className="font-semibold text-blue-700 mb-2">Registro existente (duplicado):</p>
                    <div className="space-y-1 text-gray-600 text-xs">
                      <p><strong>ID:</strong> {result.duplicate.existing.id}</p>
                      <p><strong>Fecha:</strong> {new Date(result.duplicate.existing.date).toLocaleDateString('es-ES')}</p>
                      <p><strong>Descripción:</strong> {result.duplicate.existing.description}</p>
                      <p><strong>Importe:</strong> {result.duplicate.existing.amount}€</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {result.skipped && result.skipped.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="font-bold text-blue-800 mb-3">
                ℹ️ Registros Duplicados Exactos Saltados ({result.skipped.length})
              </p>
              <p className="text-sm text-blue-700 mb-2">
                Estos registros ya existían exactamente (misma fecha, descripción e importe). Se mantuvieron tus cambios y anotaciones.
              </p>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {result.skipped.map((skip, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-blue-200 rounded p-2 text-sm"
                  >
                    <p className="font-semibold text-blue-700">
                      Fila {skip.row}: {skip.reason}
                    </p>
                    {skip.data && (
                      <p className="text-gray-600 text-xs mt-1">
                        {skip.data.description} - {skip.data.amount}€ ({skip.data.bookingDate})
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.warnings && result.warnings.length > 0 && (
            <div className="bg-orange-50 border border-orange-300 rounded-lg p-4">
              <p className="font-bold text-orange-800 mb-3">
                ⚠️ Advertencias: Registros Similares ({result.warnings.length})
              </p>
              <p className="text-sm text-orange-700 mb-2">
                Estos registros son similares a otros existentes pero no idénticos. Revisa manualmente si son realmente duplicados. El Excel siempre trae información única, así que probablemente son correctos.
              </p>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {result.warnings.map((warning, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-orange-200 rounded p-2 text-sm"
                  >
                    <p className="font-semibold text-orange-700">
                      Fila {warning.row}: {warning.reason}
                    </p>
                    {warning.data && (
                      <div className="mt-1 space-y-1">
                        <p className="text-gray-600 text-xs">
                          <strong>Nuevo:</strong> {warning.data.description} - {warning.data.amount}€ ({warning.data.bookingDate})
                        </p>
                        {warning.existing && (
                          <p className="text-gray-500 text-xs">
                            <strong>Similar existente:</strong> {warning.existing.description} - {warning.existing.amount}€ ({new Date(warning.existing.date).toISOString().split('T')[0]})
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.errors && result.errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="font-bold text-red-800 mb-3">
                ⚠️ Errores Detallados ({result.errors.length})
              </p>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {result.errors.map((err, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-red-200 rounded p-2 text-sm"
                  >
                    <p className="font-semibold text-red-700">
                      Fila {err.row}: {err.error}
                    </p>
                    {err.data && (
                      <p className="text-gray-600 text-xs mt-1">
                        Datos: {JSON.stringify(err.data).substring(0, 100)}
                        {JSON.stringify(err.data).length > 100 ? '...' : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="font-bold text-red-800">❌ Error</p>
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
    </div>
  )
}

export default FileUpload
