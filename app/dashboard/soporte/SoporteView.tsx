'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import toast from 'react-hot-toast'
import Card from '@/components/ui/Card'

const MAX_MENSAJE_LENGTH = 2000

type Categoria = 'bug' | 'pregunta' | 'facturacion' | 'otro'

export default function SoporteView() {
  const t = useTranslations('dashboard.soporte')
  const [categoria, setCategoria] = useState<Categoria>('bug')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)

  const inputClass =
    'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mensaje.trim() || enviando) return

    setEnviando(true)
    try {
      const res = await fetch('/api/support/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoria, mensaje }),
      })
      if (!res.ok) throw new Error('request failed')
      toast.success(t('successToast'))
      setMensaje('')
      setCategoria('bug')
    } catch {
      toast.error(t('errorToast'))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-xl font-semibold text-gray-900">{t('title')}</h1>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-sm font-medium text-gray-700">{t('categoriaLabel')}</label>
            <select value={categoria} onChange={(e) => setCategoria(e.target.value as Categoria)} className={inputClass}>
              <option value="bug">{t('categoriaBug')}</option>
              <option value="pregunta">{t('categoriaPregunta')}</option>
              <option value="facturacion">{t('categoriaFacturacion')}</option>
              <option value="otro">{t('categoriaOtro')}</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">{t('mensajeLabel')}</label>
            <textarea
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value.slice(0, MAX_MENSAJE_LENGTH))}
              placeholder={t('mensajePlaceholder')}
              rows={6}
              maxLength={MAX_MENSAJE_LENGTH}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={!mensaje.trim() || enviando}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviando ? t('enviando') : t('enviarButton')}
          </button>
        </form>
      </Card>
    </div>
  )
}
