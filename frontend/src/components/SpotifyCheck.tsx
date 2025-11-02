import { useState, useEffect } from 'react'
import axios from 'axios'

interface SpotifyPayment {
  month: string
  monthName: string
  spotifyCharge: number | null
  expectedPayment: number | null
  payments: Array<{
    payer: string
    amount: number
    date: string
    found: boolean
  }>
  status: 'ok' | 'missing' | 'no-spotify-charge'
}

const SpotifyCheck = () => {
  const [payments, setPayments] = useState<SpotifyPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [monthsToCheck, setMonthsToCheck] = useState(12)

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5175'

  useEffect(() => {
    fetchSpotifyPayments()
  }, [monthsToCheck])

  const fetchSpotifyPayments = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await axios.get(`${apiUrl}/spotify-check`, {
        params: { months: monthsToCheck }
      })
      setPayments(response.data)
    } catch (err: any) {
      setError('Error al verificar pagos de Spotify')
      console.error(err)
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
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">⏳</div>
        <p className="text-gray-600">Verificando pagos de Spotify...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="text-6xl mb-4">❌</div>
        <p className="text-red-600 font-bold">{error}</p>
      </div>
    )
  }

  const totalMonths = payments.length
  const monthsWithCharge = payments.filter(p => p.spotifyCharge).length
  const monthsOk = payments.filter(p => p.status === 'ok').length
  const monthsMissing = payments.filter(p => p.status === 'missing').length
  const monthsNoCharge = payments.filter(p => p.status === 'no-spotify-charge').length

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            🎵 Comprobar Spotify
          </h2>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Meses a verificar:</label>
            <select
              value={monthsToCheck}
              onChange={(e) => setMonthsToCheck(parseInt(e.target.value))}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm"
            >
              <option value="6">6 meses</option>
              <option value="12">12 meses</option>
              <option value="24">24 meses</option>
            </select>
          </div>
        </div>

        <p className="text-sm text-gray-600 mb-4">
          Verificación de pagos de la cuenta compartida de Spotify. Se verifica que cada persona 
          pague su parte (cobro de Spotify / 6) entre los días 20-22 de cada mes.
        </p>

        {/* Resumen */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-600">Total meses</p>
            <p className="text-2xl font-bold text-gray-800">{totalMonths}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-sm text-green-600">✅ Correctos</p>
            <p className="text-2xl font-bold text-green-800">{monthsOk}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <p className="text-sm text-red-600">❌ Faltantes</p>
            <p className="text-2xl font-bold text-red-800">{monthsMissing}</p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
            <p className="text-sm text-yellow-600">⚠️ Sin cobro</p>
            <p className="text-2xl font-bold text-yellow-800">{monthsNoCharge}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-blue-600">📊 Con cobro</p>
            <p className="text-2xl font-bold text-blue-800">{monthsWithCharge}</p>
          </div>
        </div>
      </div>

      {/* Lista de meses */}
      <div className="space-y-4">
        {payments.map((payment) => (
          <div
            key={payment.month}
            className={`bg-white rounded-lg shadow-lg p-6 border-2 ${
              payment.status === 'ok'
                ? 'border-green-200'
                : payment.status === 'missing'
                ? 'border-red-200'
                : 'border-yellow-200'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-800 capitalize">
                {payment.monthName}
              </h3>
              <div className="flex items-center gap-4">
                {payment.spotifyCharge && (
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Cobro Spotify</p>
                    <p className="text-sm font-semibold text-gray-700">
                      {formatCurrency(payment.spotifyCharge)}
                    </p>
                  </div>
                )}
                {payment.expectedPayment && (
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Debe pagar cada uno</p>
                    <p className="text-sm font-semibold text-blue-700">
                      {formatCurrency(payment.expectedPayment)}
                    </p>
                  </div>
                )}
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    payment.status === 'ok'
                      ? 'bg-green-100 text-green-800'
                      : payment.status === 'missing'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {payment.status === 'ok'
                    ? '✅ Todos pagados'
                    : payment.status === 'missing'
                    ? '❌ Faltan pagos'
                    : '⚠️ Sin cobro Spotify'}
                </span>
              </div>
            </div>

            {payment.status === 'no-spotify-charge' ? (
              <p className="text-sm text-gray-600 italic">
                No se encontró ningún cobro de Spotify este mes
              </p>
            ) : (
              <div className="space-y-2">
                {payment.payments.map((payerPayment, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      payerPayment.found
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-800">{payerPayment.payer}</p>
                      {payerPayment.date && (
                        <p className="text-xs text-gray-500">
                          Pago el {formatDate(payerPayment.date)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {payerPayment.amount > 0 && (
                        <div className="text-right">
                          <p className="text-sm font-semibold text-gray-700">
                            {formatCurrency(payerPayment.amount)}
                          </p>
                          {payment.expectedPayment && (
                            <p className="text-xs text-gray-500">
                              Esperado: {formatCurrency(payment.expectedPayment)}
                            </p>
                          )}
                        </div>
                      )}
                      <span className={`text-xl ${payerPayment.found ? 'text-green-600' : 'text-red-600'}`}>
                        {payerPayment.found ? '✅' : '❌'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {payments.length === 0 && (
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-gray-600">No se encontraron datos de Spotify</p>
        </div>
      )}
    </div>
  )
}

export default SpotifyCheck

