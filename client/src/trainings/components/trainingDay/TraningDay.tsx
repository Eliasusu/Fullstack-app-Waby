/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from "react"
import { X, Edit, Check } from 'lucide-react'
import { CreateTrainingItemSchema, CreateTrainingSchema, UpdateTrainingItemSchema, UpdateTrainingSchema, type Exercise, type TrainingItem } from "@waby/shared"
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
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import BoxContainer from "@/components/ui/BoxConteiner"
import { useTraining } from "@/trainings/training.context"
import DayLoadError from "@/trainings/components/DayLoadError.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { useExercise } from "@/exercises/exercise.context.tsx"
import { Calendar } from "@/components/ui/calendar"
import { useSearchParams } from "react-router-dom"
import { useMesocycles } from "@/mesocycles/mesocycle.context.tsx"
import { formatDay, fromDateOnly, toDateOnly } from "@/lib/dates.ts"
import { notifyErrors, notifyResult } from "@/lib/notify.ts"
import { errorList, numberOrUndefined, validate, type FieldErrors } from "@/lib/validation.ts"
import FieldError from "@/components/FieldError.tsx"
import { boxWidth } from "@/lib/layout.ts"

/** Fila editable: los números se editan como texto y se convierten al guardar. */
type ItemDraft = {
  comment: string
  sets: string
  volume: string
  weightKg: string
  restSeconds: string
}

type NewItem = ItemDraft & { exerciseId?: number }

const emptyNewItem: NewItem = { comment: '', sets: '', volume: '', weightKg: '', restSeconds: '' }

const toDraft = (item: TrainingItem): ItemDraft => ({
  comment: item.comment ?? '',
  sets: String(item.sets),
  volume: String(item.reps ?? item.seconds ?? ''),
  weightKg: item.weightKg != null ? String(item.weightKg) : '',
  restSeconds: item.restSeconds != null ? String(item.restSeconds) : '',
})

/**
 * Datos de un ítem para validar y mandar: `reps` o `seconds` según cómo se mide el ejercicio.
 * Un campo vacío queda `undefined` (no 0 ni NaN), así la validación dice que es obligatorio (nota 66).
 */
const itemPayload = (draft: ItemDraft, metricType: Exercise['metricType']) => ({
  sets: numberOrUndefined(draft.sets),
  ...(metricType === 'REPS' ? { reps: numberOrUndefined(draft.volume) } : { seconds: numberOrUndefined(draft.volume) }),
  ...(numberOrUndefined(draft.weightKg) !== undefined ? { weightKg: numberOrUndefined(draft.weightKg) } : {}),
  ...(numberOrUndefined(draft.restSeconds) !== undefined ? { restSeconds: numberOrUndefined(draft.restSeconds) } : {}),
  ...(draft.comment.trim() ? { comment: draft.comment.trim() } : {}),
})

/** `reps` y `seconds` se editan en el mismo campo ("volume"). */
const withVolume = (errors: FieldErrors): FieldErrors => {
  const { reps, seconds, ...rest } = errors
  return { ...rest, ...(reps || seconds ? { volume: reps ?? seconds } : {}) }
}

const itemLabels = { exerciseId: 'Ejercicio', sets: 'Sets', volume: 'Reps / segundos', weightKg: 'Peso', restSeconds: 'Descanso', comment: 'Comentario' }

export const TrainingDay = () => {
  const { dayTrainings, training, dayStatus, getTrainingToDay, updateTraining, deleteTraining, addTraining, updateTrainingItem, addTrainingItem, deleteTrainingItem, selectTraining } = useTraining()
  const { allExercises, getAllExercises } = useExercise()
  const { mesocycles, getMesocycles } = useMesocycles()

  // "Ver en el calendario" desde un Mesociclo abre en ese día: /calendar?date=YYYY-MM-DD (nota 79).
  // Si el día tiene varios Entrenamientos, `training` indica cuál mostrar (#112).
  const [searchParams] = useSearchParams()
  const preferredTrainingId = Number(searchParams.get('training')) || undefined
  const [date, setDate] = useState<Date>(() => {
    const day = searchParams.get('date')
    return day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? fromDateOnly(day) : new Date()
  })
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false)
  const [isModifyDialogOpen, setIsModifyDialogOpen] = useState(false)

  const [newTrainingName, setNewTrainingName] = useState('')
  const [newTrainingDates, setNewTrainingDates] = useState<Date[]>([])
  /** Mesociclo al que pertenece el Entrenamiento nuevo ('' = suelto). Nota 79. */
  const [newMesocycleId, setNewMesocycleId] = useState('')
  const [trainingName, setTrainingName] = useState('')
  const [newItem, setNewItem] = useState<NewItem>(emptyNewItem)
  /** Ítem que se está editando en la tabla y sus valores (nota 65: se guarda ese, no el primero). */
  const [editingItemId, setEditingItemId] = useState<number | null>(null)
  const [itemDraft, setItemDraft] = useState<ItemDraft | null>(null)
  /** Errores por campo de cada formulario (nota 66). */
  const [createErrors, setCreateErrors] = useState<FieldErrors>({})
  const [modifyErrors, setModifyErrors] = useState<FieldErrors>({})
  const [itemErrors, setItemErrors] = useState<FieldErrors>({})
  // Borrar el Entrenamiento: confirmación inline, como en Mesociclos (#68).
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deletingTraining, setDeletingTraining] = useState(false)

  useEffect(() => {
    getAllExercises()
    getMesocycles()
    getTrainingToDay(date, preferredTrainingId)
  }, [])

  useEffect(() => {
    setTrainingName(training?.name ?? '')
    setEditingItemId(null)
    setItemDraft(null)
  }, [training])

  const newItemExercise = allExercises.find((exercise) => exercise.id === newItem.exerciseId)

  const handleToggleCompleted = async () => {
    if (!training) return
    const result = await updateTraining(training.id, { completed: !training.completed })
    if (!result.ok) notifyErrors(result.errors)
  }

  const handleSubmitUpdateTraining = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!training) return
    const validation = validate(UpdateTrainingSchema, { name: trainingName })
    setModifyErrors(validation.ok ? {} : validation.errors)
    if (!validation.ok) return
    if (notifyResult(await updateTraining(training.id, validation.data), { title: "Cambios guardados", description: "Los cambios se han guardado correctamente." })) {
      setIsModifyDialogOpen(false)
    }
  }

  /** Crea un entrenamiento por cada día elegido en el calendario. */
  const handleSubmitCreateTraining = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    // El nombre se valida con el esquema de la API, y además tiene que haber días elegidos (nota 66).
    const validation = validate(CreateTrainingSchema.pick({ name: true }), { name: newTrainingName })
    const errors: FieldErrors = validation.ok ? {} : validation.errors
    if (newTrainingDates.length === 0) errors.days = 'Elegí al menos un día en el calendario'
    // Si va a un Mesociclo, los días tienen que caer dentro de su rango (nota 79).
    const mesocycle = mesocycles.find((m) => String(m.id) === newMesocycleId)
    if (mesocycle && newTrainingDates.some((day) => toDateOnly(day) < mesocycle.startDate || toDateOnly(day) > mesocycle.endDate)) {
      errors.days = `Los días tienen que estar dentro del Mesociclo (${formatDay(mesocycle.startDate)} – ${formatDay(mesocycle.endDate)})`
    }
    setCreateErrors(errors)
    if (Object.keys(errors).length > 0) return
    const results = await Promise.all(newTrainingDates.map((day) => addTraining({
      name: newTrainingName.trim(),
      day: toDateOnly(day),
      ...(mesocycle ? { mesocycleId: mesocycle.id } : {}),
    })))
    // La cantidad de Entrenamientos de cada Mesociclo es derivada: se recarga.
    if (mesocycle) getMesocycles()
    const failed = results.flatMap((result) => (result.ok ? [] : result.errors))
    if (failed.length) {
      notifyErrors([...new Set(failed)])
      return
    }
    notifyResult({ ok: true, data: undefined }, { title: "Entrenamiento creado" })
    setNewTrainingName('')
    setNewTrainingDates([])
    setNewMesocycleId('')
    setIsCreateDialogOpen(false)
    await getTrainingToDay(date)
  }

  const handleToggleItem = async (item: TrainingItem) => {
    if (!training) return
    const result = await updateTrainingItem(training.id, item.id, { completed: !item.completed })
    if (!result.ok) notifyErrors(result.errors)
  }

  const handleChangeItemExercise = async (item: TrainingItem, exercise: Exercise) => {
    if (!training) return
    const result = await updateTrainingItem(training.id, item.id, { exerciseId: exercise.id })
    if (!result.ok) notifyErrors(result.errors)
  }

  const startEditing = (item: TrainingItem) => {
    setEditingItemId(item.id)
    setItemDraft(toDraft(item))
  }

  const handleSubmitUpdateItem = async (item: TrainingItem) => {
    if (!training || !itemDraft) return
    // En la tabla no hay lugar por campo: los errores van al toast, y no se envía nada (nota 66).
    const payload = itemPayload(itemDraft, item.exercise.metricType)
    const volume = 'reps' in payload ? payload.reps : payload.seconds
    const validation = validate(UpdateTrainingItemSchema, payload)
    const errors = withVolume(validation.ok ? {} : validation.errors)
    if (payload.sets === undefined) errors.sets = 'Este campo es obligatorio'
    if (volume === undefined) errors.volume = 'Este campo es obligatorio'
    if (!validation.ok || Object.keys(errors).length > 0) {
      notifyErrors(errorList(errors, itemLabels))
      return
    }
    const result = await updateTrainingItem(training.id, item.id, validation.data)
    if (notifyResult(result, { title: "Ítem actualizado" })) {
      setEditingItemId(null)
      setItemDraft(null)
    }
  }

  const handleDeleteItem = async (item: TrainingItem) => {
    if (!training) return
    notifyResult(await deleteTrainingItem(training.id, item.id), { title: "Ítem borrado" })
  }

  const handleSubmitCreateItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!training) return
    const validation = validate(CreateTrainingItemSchema, {
      exerciseId: newItemExercise?.id,
      ...itemPayload(newItem, newItemExercise?.metricType ?? 'REPS'),
    })
    setItemErrors(validation.ok ? {} : withVolume(validation.errors))
    if (!validation.ok) return
    const result = await addTrainingItem(training.id, validation.data)
    if (notifyResult(result, { title: "Ítem agregado" })) {
      setNewItem(emptyNewItem)
      setItemErrors({})
      setIsAddItemDialogOpen(false)
    }
  }

  const handleDeleteTraining = async () => {
    if (!training) return
    setDeletingTraining(true)
    const deleted = notifyResult(await deleteTraining(training.id), { title: "Entrenamiento borrado", description: `Se borró ${training.name}.` })
    setDeletingTraining(false)
    if (deleted) setConfirmingDelete(false)
  }

  const draftInput = (field: keyof ItemDraft, item: TrainingItem, className: string, type: 'text' | 'number' = 'number') => {
    const isEditing = editingItemId === item.id && itemDraft
    return (
      <Input
        type={type}
        disabled={!isEditing}
        value={isEditing ? itemDraft[field] : toDraft(item)[field]}
        onChange={(e) => itemDraft && setItemDraft({ ...itemDraft, [field]: e.target.value })}
        className={className}
      />
    )
  }

  const dayTitle = { loading: 'Cargando…', error: 'Error al cargar', loaded: training?.name || 'Sin entrenamiento' }[dayStatus]

  return (
    <BoxContainer width={boxWidth} height="" padding="my-5">
      <h2 className="text-2xl font-semibold text-white m-5">Entrenamiento</h2>
      <ContextMenu>
        <ContextMenuTrigger>
          <Calendar
            mode="single"
            selected={date}
            defaultMonth={date}
            onSelect={(newDate) => {
              if (newDate) setDate(newDate)
            }}
            onDayClick={(day) => { setConfirmingDelete(false); getTrainingToDay(day) }}
            className="rounded-md shadow"
          />
        </ContextMenuTrigger>
        {training && (
          <ContextMenuContent>
            <ContextMenuItem onClick={() => setConfirmingDelete(true)}>Borrar entrenamiento</ContextMenuItem>
          </ContextMenuContent>
        )}
      </ContextMenu>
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
              {item.mesocycle && <span className="ml-1 font-normal opacity-70">· {item.mesocycle.name}</span>}
            </Button>
          ))}
        </div>
      )}
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="completed"
            checked={training?.completed ?? false}
            disabled={!training}
            onClick={handleToggleCompleted}
          />
          <CardTitle className="text-xl font-medium">{dayTitle}</CardTitle>
        </div>
        <div id="day" className="font-light text-white/75 text-xs">
          <p>{formatDay(date)}</p>
        </div>
      </CardHeader>
      {dayStatus === 'error' && <DayLoadError onRetry={() => getTrainingToDay(date, preferredTrainingId)} />}
      {training?.mesocycle && (
        <div className="ml-5 mb-6">
          <p className="font-normal text-sm text-white-text/70">{training.mesocycle.name}</p>
        </div>
      )}
      <CardContent>
        <div className="border border-white/30 rounded-xl">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-white/20">
                <TableHead className="text-white/90"></TableHead>
                <TableHead className="text-white/90">Ejercicio</TableHead>
                <TableHead className="text-white/90">Comentario</TableHead>
                <TableHead className="text-center text-white/90">Series</TableHead>
                <TableHead className="text-center text-white/90">Reps / Segs</TableHead>
                <TableHead className="text-center text-white/90">Peso (kg)</TableHead>
                <TableHead className="text-center text-white/90">Descanso (s)</TableHead>
                <TableHead className="text-center text-white/90">Borrar</TableHead>
                <TableHead className="text-center text-white/90">Editar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {training?.items.map((item) => (
                <TableRow key={item.id} className="border-b border-white/30">
                  <TableCell className="font-medium text-gray-400">
                    <Checkbox
                      id={`completed-${item.id}`}
                      checked={item.completed}
                      onClick={() => handleToggleItem(item)}
                    />
                  </TableCell>
                  <TableCell className="font-medium text-gray-400">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="ghost" className="w-full justify-start p-0 h-auto font-normal">
                          {item.exercise.name}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[200px] p-0">
                        <Command>
                          <CommandInput placeholder="Buscar ejercicio..." />
                          <CommandList>
                            <CommandEmpty>No se encontraron ejercicios.</CommandEmpty>
                            <CommandGroup>
                              {allExercises
                                .filter((exercise) => exercise.metricType === item.exercise.metricType)
                                .map((exercise) => (
                                  <CommandItem
                                    key={exercise.id}
                                    onSelect={() => handleChangeItemExercise(item, exercise)}
                                  >
                                    {exercise.name}
                                  </CommandItem>
                                ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </TableCell>
                  <TableCell className="font-medium text-gray-400">
                    {draftInput('comment', item, "bg-grey-box border-gray-600", 'text')}
                  </TableCell>
                  <TableCell className="text-right text-gray-400">
                    {draftInput('sets', item, "bg-grey-box border-gray-600 w-16 text-center")}
                  </TableCell>
                  <TableCell className="text-right text-gray-400">
                    {draftInput('volume', item, "bg-grey-box border-gray-600 w-16 text-center")}
                  </TableCell>
                  <TableCell className="text-right text-gray-400">
                    {draftInput('weightKg', item, "bg-grey-box border-gray-600 w-24 text-center")}
                  </TableCell>
                  <TableCell className="text-right text-gray-400">
                    {draftInput('restSeconds', item, "bg-grey-box border-gray-600 w-24 text-center")}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDeleteItem(item)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </TableCell>
                  <TableCell>
                    {editingItemId === item.id ? (
                      <Button variant="outline" size="icon" className="h-8 w-8 p-0" onClick={() => handleSubmitUpdateItem(item)}>
                        <Check className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button variant="outline" size="icon" className="h-8 w-8 p-0" onClick={() => startEditing(item)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {/* Mientras carga el día, o si falló, no se ofrece crear: no se sabe si ya tiene entrenamiento (nota 82, #113). */}
        {dayStatus !== 'loaded' ? null : training ? (
          <>
            <Dialog open={isAddItemDialogOpen} onOpenChange={setIsAddItemDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full text-gray-100 bg-primary hover:text-gray-200 hover:bg-redHover mt-4"
                >
                  Agregar Ítem
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Nuevo Ítem</DialogTitle>
                </DialogHeader>
                <form className="grid gap-4 py-4" onSubmit={handleSubmitCreateItem}>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <label htmlFor="exercise" className="text-right">Ejercicio</label>
                    <div className="col-span-3">
                      <Select onValueChange={(value) => setNewItem({ ...newItem, exerciseId: Number(value) })}>
                        <SelectTrigger className="">
                          <SelectValue placeholder='Elegí un ejercicio' />
                        </SelectTrigger>
                        <SelectContent>
                          {allExercises.map((exercise) => (
                            <SelectItem key={exercise.id} value={exercise.id.toString()}>
                              {exercise.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError message={itemErrors.exerciseId} />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <label htmlFor="comment" className="text-right">Comentario</label>
                    <Input
                      id="comment"
                      value={newItem.comment}
                      onChange={(e) => setNewItem({ ...newItem, comment: e.target.value })}
                      className="col-span-3 bg-grey-box border-gray-600 w-full" />
                    <div className="col-span-3 col-start-2 -mt-3"><FieldError message={itemErrors.comment} /></div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <label htmlFor="sets" className="text-right">Series</label>
                    <Input
                      id="sets"
                      type="number"
                      value={newItem.sets}
                      onChange={(e) => setNewItem({ ...newItem, sets: e.target.value })}
                      className="col-span-3 bg-grey-box border-gray-600 w-full" />
                    <div className="col-span-3 col-start-2 -mt-3"><FieldError message={itemErrors.sets} /></div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <label htmlFor="volume" className="text-right">{newItemExercise?.metricType === 'TIME' ? 'Segundos' : 'Reps'}</label>
                    <Input
                      id="volume"
                      type="number"
                      value={newItem.volume}
                      onChange={(e) => setNewItem({ ...newItem, volume: e.target.value })}
                      className="col-span-3 bg-grey-box border-gray-600 w-full" />
                    <div className="col-span-3 col-start-2 -mt-3"><FieldError message={itemErrors.volume} /></div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4 ">
                    <label htmlFor="weight" className="text-right">Peso (kg)</label>
                    <Input
                      id="weight"
                      type="number"
                      step="0.5"
                      placeholder="Vacío = peso corporal"
                      value={newItem.weightKg}
                      onChange={(e) => setNewItem({ ...newItem, weightKg: e.target.value })}
                      className="col-span-3 bg-grey-box border-gray-600 w-full" />
                    <div className="col-span-3 col-start-2 -mt-3"><FieldError message={itemErrors.weightKg} /></div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <label htmlFor="rest" className="text-right">Descanso (s)</label>
                    <Input
                      id="rest"
                      type="number"
                      value={newItem.restSeconds}
                      onChange={(e) => setNewItem({ ...newItem, restSeconds: e.target.value })}
                      className="col-span-3 bg-grey-box border-gray-600 w-full" />
                    <div className="col-span-3 col-start-2 -mt-3"><FieldError message={itemErrors.restSeconds} /></div>
                  </div>
                  <Button type="submit">Agregar Ítem</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={isModifyDialogOpen} onOpenChange={setIsModifyDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full text-gray-100 bg-secondary hover:text-gray-200 hover:bg-secondary/40 mt-4"
                >
                  Editar Entrenamiento
                </Button>
              </DialogTrigger>
              <DialogContent aria-describedby="modify-training-description">
                <DialogHeader>
                  <DialogTitle>Editar Entrenamiento</DialogTitle>
                </DialogHeader>
                <form className="grid gap-4 py-4" onSubmit={handleSubmitUpdateTraining}>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <label htmlFor="trainingName" className="text-right">Nombre</label>
                    <Input
                      id="trainingName"
                      value={trainingName}
                      onChange={(e) => setTrainingName(e.target.value)}
                      className="col-span-3 w-full" />
                    <div className="col-span-3 col-start-2 -mt-3"><FieldError message={modifyErrors.name} /></div>
                  </div>
                  <Button type="submit" variant={"outline"}>Guardar cambios</Button>
                </form>
              </DialogContent>
            </Dialog>
            {confirmingDelete ? (
              <div className="mt-4 flex flex-col gap-2">
                <span className="text-sm">¿Borrar {training.name}? Se borran también sus ejercicios.</span>
                <div className="flex gap-2">
                  <Button type="button" className="bg-red hover:bg-redHover" disabled={deletingTraining} onClick={handleDeleteTraining}>
                    {deletingTraining ? 'Borrando…' : 'Sí, borrar'}
                  </Button>
                  <Button type="button" variant="outline" disabled={deletingTraining} onClick={() => setConfirmingDelete(false)}>Cancelar</Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                aria-label={`Borrar ${training.name}`}
                className="w-full mt-4"
                onClick={() => setConfirmingDelete(true)}
              >
                Borrar
              </Button>
            )}
          </>
        ) : (
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                className="w-full text-gray-100 bg-primary hover:text-gray-200 hover:bg-redHover mt-4"
              >
                Crear Entrenamiento
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nuevo Entrenamiento</DialogTitle>
              </DialogHeader>
              <form className="grid gap-4 py-4" onSubmit={handleSubmitCreateTraining}>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label htmlFor="newTrainingName" className="text-right">Nombre</label>
                  <Input
                    id='newTrainingName'
                    value={newTrainingName}
                    onChange={(e) => setNewTrainingName(e.target.value)}
                    className="col-span-3 w-full" />
                  <div className="col-span-3 col-start-2 -mt-3"><FieldError message={createErrors.name} /></div>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label htmlFor="newTrainingMesocycle" className="text-right">Mesociclo</label>
                  <select
                    id="newTrainingMesocycle"
                    value={newMesocycleId}
                    onChange={(e) => setNewMesocycleId(e.target.value)}
                    className="col-span-3 w-full h-10 rounded-md border border-input bg-grey-box px-3 text-sm"
                  >
                    <option value="">Ninguno (Entrenamiento suelto)</option>
                    {mesocycles.map((mesocycle) => (
                      <option key={mesocycle.id} value={mesocycle.id}>
                        {mesocycle.name} ({formatDay(mesocycle.startDate)} – {formatDay(mesocycle.endDate)})
                      </option>
                    ))}
                  </select>
                </div>
                <div id="conteiner frecuency" className="m-auto text-center w-max h-max">
                  <label htmlFor="frecuency" className="">Días</label>
                  <div className="">
                    <Calendar
                      id="frecuency"
                      selected={newTrainingDates}
                      mode="multiple"
                      onSelect={(dates) => setNewTrainingDates(dates ?? [])}
                      className="col-span-3 w-full"
                    />
                  </div>
                  <FieldError message={createErrors.days} />
                </div>
                <Button type="submit">Crear Entrenamiento</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </BoxContainer>
  )
}
