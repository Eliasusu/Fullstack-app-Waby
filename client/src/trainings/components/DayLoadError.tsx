import { Button } from "@/components/ui/button"

/** Aviso de que falló la carga del día, con la opción de volver a pedirlo (#113). Lo usan el Home y el calendario. */
export default function DayLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 px-6 pb-4">
      <p className="text-sm">No se pudieron cargar los Entrenamientos de este día. Revisá tu conexión y probá de nuevo.</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>Reintentar</Button>
    </div>
  )
}
