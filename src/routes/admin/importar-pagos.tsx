import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import {
  previewImportPagos,
  previewImportGoogleSheets,
  confirmarImportPagos,\n  borrarTodosLosPagosImportados,
} from '../../server/pagos-import.functions'

export const Route = createFileRoute('/admin/importar-pagos')({
  component: ImportarPagosPage,
})

function ImportarPagosPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [okMsg, setOkMsg] = useState('')
  const [fileName, setFileName] = useState('')
  const [source, setSource] = useState<'xlsx' | 'google_sheets'>('xlsx')
  const [preview, setPreview] = useState<any>(null)

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')
    setOkMsg('')
    setPreview(null)
    setLoading(true)
    setFileName(file.name)
    setSource('xlsx')

    try {
      const buf = await file.arrayBuffer()
      const bytes = new Uint8Array(buf)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
      const fileBase64 = btoa(binary)

      const res = await previewImportPagos({
        data: { fileBase64, fileName: file.name },
      })

      if (!res.ok) {
        setError(res.error)
      } else {
        setPreview(res)
      }
    } catch (err) {
      console.error(err)
      setError('No se pudo procesar el archivo')
    } finally {
      setLoading(false)
      e.target.value = ''
    }
  }

  const handleGoogleSheets = async () => {
    setError('')
    setOkMsg('')
    setPreview(null)
    setLoading(true)
    setFileName('Google Sheets · Detalle')
    setSource('google_sheets')

    try {
      const res = await previewImportGoogleSheets({ data: {} })
      if (!res.ok) {
        setError(res.error)
      } else {
        setPreview(res)
      }
    } catch (err) {
      console.error(err)
      setError('No se pudo consultar Google Sheets')
    } finally {
      setLoading(false)
    }
  }

  const handleBorrarPagos = async () => {
    const confirmado = window.confirm(
      '¿Borrar todos los pagos importados? Esta acción no se puede deshacer. No se modificarán socios, cuotas ni otros pagos del sistema.',
    )
    if (!confirmado) return

    setLoading(true)
    setError('')
    setOkMsg('')
    setPreview(null)
    try {
      const res = await borrarTodosLosPagosImportados({ data: {} })
      if (!res.ok) {
        setError(res.error)
      } else {
        setOkMsg(`Se eliminaron ${res.eliminados} pagos importados. Ya podés volver a cargar la planilla corregida.`)
      }
    } catch (err) {
      console.error(err)
      setError('No se pudieron borrar los pagos importados')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmar = async () => {
    if (!preview?.todasNuevas?.length) return
    setLoading(true)
    setError('')
    setOkMsg('')
    try {
      const res = await confirmarImportPagos({
        data: {
          fileName,
          source,
          filas: preview.todasNuevas.map((f: any) => ({
            dni: f.dni,
            fechaPago: f.fechaPago,
            periodo: f.periodo,
            nombreSocio: f.nombreSocio,
            pagador: f.pagador,
            categoria: f.categoria,
            importe: f.importe,
            formaPago: f.formaPago,
            fingerprint: f.fingerprint,
          })),
        },
      })
      if (!res.ok) {
        setError(res.error)
      } else {
        setOkMsg(
          `Importación OK: ${res.insertados} nuevos` +
            (res.omitidos ? `, ${res.omitidos} ya existían` : '') +
            (res.pendientesAlta ? `, ${res.pendientesAlta} pendientes de alta (sin DNI, no importados)` : ''),
        )
        setPreview(null)
      }
    } catch (err) {
      console.error(err)
      setError('Error al confirmar importación')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Importar pagos</h2>
        <p className="text-sm text-gray-500">
          Importá desde un archivo Excel o consultá directamente la hoja
          <strong> Detalle</strong> de Google Sheets. El sistema valida los
          registros y evita duplicar pagos ya importados.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-sm">
          {error}
        </div>
      )}
      {okMsg && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm">
          {okMsg}
        </div>
      )}

      <div className="bg-white border rounded-xl p-4 shadow-sm">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Archivo .xlsx
        </label>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFile}
            disabled={loading}
            className="text-sm"
          />
          <span className="text-xs text-gray-400">o</span>
          <button
            type="button"
            onClick={handleGoogleSheets}
            disabled={loading}
            className="bg-green-700 hover:bg-green-800 disabled:bg-green-300 text-white text-sm px-4 py-2 rounded-lg"
          >
            Actualizar desde Google Sheets
          </button>
        </div>
        {loading && <p className="text-sm text-gray-500 mt-2">Procesando…</p>}
      </div>

      <div className="bg-white border border-red-200 rounded-xl p-4 shadow-sm space-y-2">
        <div>
          <h3 className="font-semibold text-red-800">Reiniciar pagos importados</h3>
          <p className="text-sm text-gray-600">
            Borra todos los pagos guardados por este importador para poder cargarlos nuevamente desde la planilla corregida.
            No afecta socios, cuotas ni pagos del circuito habitual.
          </p>
        </div>
        <button
          type="button"
          onClick={handleBorrarPagos}
          disabled={loading}
          className="bg-red-700 hover:bg-red-800 disabled:bg-red-300 text-white text-sm px-4 py-2 rounded-lg"
        >
          Borrar todos los pagos importados
        </button>
      </div>

      {preview && (
        <div className="bg-white border rounded-xl p-4 shadow-sm space-y-3">
          <h3 className="font-semibold text-gray-800">Vista previa — {preview.fileName}</h3>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>Registros leídos: <strong>{preview.total}</strong></li>
            <li>Nuevos: <strong className="text-green-700">{preview.nuevos}</strong></li>
            <li>Ya existentes: <strong>{preview.existentes}</strong></li>
            <li>Con errores: <strong className="text-amber-700">{preview.errores}</strong></li>
            <li>Pendientes de alta (sin DNI, no se importan): <strong>{preview.sinDni}</strong></li>
          </ul>

          {preview.muestraNuevos?.length > 0 && (
            <div className="overflow-x-auto">
              <p className="text-xs text-gray-500 mb-1">
                Muestra de nuevos (máx. 50):
              </p>
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-left">
                  <tr>
                    <th className="px-2 py-1">DNI</th>
                    <th className="px-2 py-1">Socio</th>
                    <th className="px-2 py-1">Período</th>
                    <th className="px-2 py-1">Fecha</th>
                    <th className="px-2 py-1">Importe</th>
                    <th className="px-2 py-1">Forma</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.muestraNuevos.map((f: any, i: number) => (
                    <tr key={i} className="border-t">
                      <td className="px-2 py-1">{f.dni || '—'}</td>
                      <td className="px-2 py-1">{f.nombreSocio || '—'}</td>
                      <td className="px-2 py-1">{f.periodo}</td>
                      <td className="px-2 py-1">{f.fechaPago}</td>
                      <td className="px-2 py-1">
                        ${Number(f.importe).toLocaleString('es-AR')}
                      </td>
                      <td className="px-2 py-1">{f.formaPago || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {preview.errores > 0 && (
            <div className="border border-amber-200 rounded-lg p-3 space-y-2">
              <h4 className="font-semibold text-amber-800">Registros con errores ({preview.errores})</h4>
              <p className="text-xs text-gray-600">Estas filas no se importan. El número indica la fila original de la pestaña Detalle.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-amber-50 text-left">
                    <tr><th className="px-2 py-1">Fila</th><th className="px-2 py-1">DNI</th><th className="px-2 py-1">Socio</th><th className="px-2 py-1">Período</th><th className="px-2 py-1">Fecha</th><th className="px-2 py-1">Importe</th><th className="px-2 py-1">Motivo</th></tr>
                  </thead>
                  <tbody>
                    {(preview.muestraErrores || []).map((f: any, i: number) => (
                      <tr key={f.filaOrigen ?? i} className="border-t">
                        <td className="px-2 py-1 font-medium">{f.filaOrigen ?? '—'}</td>
                        <td className="px-2 py-1">{f.dni || '—'}</td>
                        <td className="px-2 py-1">{f.nombreSocio || '—'}</td>
                        <td className="px-2 py-1">{f.periodo || '—'}</td>
                        <td className="px-2 py-1">{f.fechaPago || '—'}</td>
                        <td className="px-2 py-1">{f.importe ? '$' + Number(f.importe).toLocaleString('es-AR') : '—'}</td>
                        <td className="px-2 py-1 text-amber-800">{f.error || 'Dato inválido'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {preview.sinDni > 0 && (
            <div className="border border-blue-200 rounded-lg p-3 space-y-2">
              <h4 className="font-semibold text-gray-800">Pendientes de alta — sin DNI ({preview.sinDni})</h4>
              <p className="text-xs text-gray-600">Estos pagos se muestran como referencia, pero no se importan mientras la persona no tenga DNI registrado. Cuando se complete el alta y se agregue el DNI en Google Sheets, se podrán incorporar en una próxima actualización. Se muestran hasta 50 registros.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 text-left">
                    <tr><th className="px-2 py-1">Fila</th><th className="px-2 py-1">Socio</th><th className="px-2 py-1">Período</th><th className="px-2 py-1">Fecha</th><th className="px-2 py-1">Importe</th><th className="px-2 py-1">Forma</th></tr>
                  </thead>
                  <tbody>
                    {(preview.muestraSinDni || []).map((f: any, i: number) => (
                      <tr key={f.filaOrigen ?? i} className="border-t">
                        <td className="px-2 py-1">{f.filaOrigen ?? '—'}</td>
                        <td className="px-2 py-1">{f.nombreSocio || '—'}</td>
                        <td className="px-2 py-1">{f.periodo}</td>
                        <td className="px-2 py-1">{f.fechaPago}</td>
                        <td className="px-2 py-1">{'$' + Number(f.importe).toLocaleString('es-AR')}</td>
                        <td className="px-2 py-1">{f.formaPago || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {preview.nuevos > 0 && (
            <button
              type="button"
              onClick={handleConfirmar}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm px-4 py-2 rounded-lg"
            >
              Confirmar importación ({preview.nuevos} nuevos)
            </button>
          )}
        </div>
      )}
    </div>
  )
}
