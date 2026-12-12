import { useEffect } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import BoxContainer from "@/components/ui/BoxConteiner.tsx"
import { useTraining } from "@/trainings/training.context.tsx"
import DayLoadError from "@/trainings/components/DayLoadError.tsx"
import { formatDay } from "@/lib/dates.ts"
import { notifyErrors } from "@/lib/notify.ts"
import { gridBoxWidth } from "@/lib/layout.ts"


export const DayRoutine = ({ date }: { date: Date }) => {
  const { dayTrainings, training, dayStatus, getTrainingToDay, updateTraining, selectTraining } = useTraining()

  useEffect(() => {
    getTrainingToDay(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCompleted = async () => {
    if (!training) return
    const result = await updateTraining(training.id, { completed: !training.completed })
    if (!result.ok) notifyErrors(result.errors)
  }

  const dayTitle = { loading: 'Cargando…', error: 'Error al cargar', loaded: training?.name || 'Sin entrenamiento' }[dayStatus]

  return (
    <BoxContainer width={gridBoxWidth} height="" padding="my-5">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="completed"
            checked={training?.completed ?? false}
            disabled={!training}
            onClick={toggleCompleted}
          />
          <CardTitle className="text-xl font-medium">{dayTitle}</CardTitle>
        </div>
        <div id="day" className="font-light text-white/75 text-xs">
          <p>{formatDay(date)}</p>
        </div>
      </CardHeader>
      {dayStatus === 'error' && <DayLoadError onRetry={() => getTrainingToDay(date)} />}
      {/* La API admite varios Entrenamientos por día (nota 28): se listan todos y se elige cuál ver (#112). */}
      {dayStatus === 'loaded' && dayTrainings.length > 1 && (
        <div className="flex flex-wrap gap-2 px-6 pb-2" role="tablist" aria-label="Entrenamientos del día">
          {dayTrainings.map((item) => (
            <Button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === training?.id}
              variant={item.id === training?.id ? "default" : "outline"}
              size="sm"
              onClick={() => selectTraining(item.id)}
            >
              {item.name}
            </Button>
          ))}
        </div>
      )}
      <CardContent className="">
        <div className="border border-white/30 rounded-xl">
          <Table className="">
            <TableHeader>
              <TableRow className="border-b border-white/20">
                <TableHead className="text-white/90">Ejercicio</TableHead>
                <TableHead className="text-white/90">Comentario</TableHead>
                <TableHead className="text-right text-white/90">Series</TableHead>
                <TableHead className="text-right text-white/90">Reps / Segs</TableHead>
                <TableHead className="text-right text-white/90">Peso (kg)</TableHead>
                <TableHead className="text-right text-white/90">Descanso (s)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {
                training?.items.map((item) => (
                  <TableRow key={item.id} className="border-b border-white/30">
                    <TableCell className="font-medium text-gray-400">{item.exercise.name}</TableCell>
                    <TableCell className="font-medium text-gray-400">{item.comment ?? ''}</TableCell>
                    <TableCell className="text-right text-gray-400">{item.sets}</TableCell>
                    <TableCell className="text-right text-gray-400">{item.reps ?? (item.seconds != null ? `${item.seconds} s` : '')}</TableCell>
                    <TableCell className="text-right text-gray-400">{item.weightKg ?? ''}</TableCell>
                    <TableCell className="text-right text-gray-400">{item.restSeconds ?? ''}</TableCell>
                  </TableRow>
                ))
              }
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </BoxContainer>
  )
}
