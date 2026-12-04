/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from "react";
import { CreateExerciseSchema, type Difficulty, type MetricType, type MovementPattern, type MuscleGroup } from "@waby/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PlusIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import BoxConteiner from "@/components/ui/BoxConteiner.tsx";
import ExercisesTable from "@/exercises/components/exercise-table/page.tsx";
import { useExercise } from "@/exercises/exercise.context.tsx";
import { useTrainingMethod } from "@/trainingMethods/training-method.context.tsx";
import { useMuscleGroup } from "@/muscleGroups/muscle-group.context.tsx";
import { difficultyLabels, metricTypeLabels, movementPatternLabels, options } from "@/lib/labels.ts";
import { notifyResult } from "@/lib/notify.ts";
import { validate, type FieldErrors } from "@/lib/validation.ts";
import FieldError from "@/components/FieldError.tsx";
import { boxWidth } from "@/lib/layout.ts"

type NewExercise = {
  name: string;
  description: string;
  trainingMethodId?: number;
  muscleGroupId?: number;
  difficulty?: Difficulty;
  movementPattern?: MovementPattern;
  metricType?: MetricType;
};

const emptyExercise: NewExercise = { name: "", description: "" };

export default function MuscleGroupExercisesDialog() {
  const [openGroup, setOpenGroup] = useState<MuscleGroup | null>(null);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const { exercises, getExercises, addExercise, loading: loadingExercises } = useExercise();
  const { trainingMethods, getAllTrainingMethods } = useTrainingMethod();
  const { muscleGroups, getAllMGS, loading: loadingGroups } = useMuscleGroup();
  const [newExercise, setNewExercise] = useState<NewExercise>(emptyExercise);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Los catálogos se cargan una vez: no cambian mientras la pantalla está abierta (nota 89).
  useEffect(() => {
    getAllMGS();
    getAllTrainingMethods();
  }, []);

  // Cualquier grupo muscular, también uno creado por el admin, carga sus ejercicios por id.
  useEffect(() => {
    if (openGroup) getExercises(openGroup.id);
  }, [openGroup]);

  const openAddExercise = () => {
    setNewExercise({ ...emptyExercise, muscleGroupId: openGroup?.id });
    setErrors({});
    setShowAddExercise(true);
  };

  const handleAddExercise = async () => {
    const { name, description, trainingMethodId, muscleGroupId, difficulty, movementPattern, metricType } = newExercise;
    // Se valida con el mismo esquema que la API: si falta algo, se muestra junto al campo y no se envía (nota 66).
    const validation = validate(CreateExerciseSchema, {
      name,
      ...(description.trim() ? { description } : {}),
      trainingMethodId,
      muscleGroupIds: muscleGroupId ? [muscleGroupId] : [],
      difficulty,
      movementPattern,
      metricType,
    });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    if (notifyResult(await addExercise(validation.data), { title: "Ejercicio creado", description: `Se agregó ${name}.` })) {
      setShowAddExercise(false);
    }
  };

  return (
    <BoxConteiner width={boxWidth} height="p-5" padding="my-5">
      <h2 className="text-2xl font-medium mb-4 text-gray-100">Grupos musculares</h2>
      {loadingGroups && muscleGroups.length === 0 && <p className="text-white-text/70">Cargando…</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
        {muscleGroups.map((group) => (
          <Card
            key={group.id}
            className="bg-gray-box2 h-24 border-white/40 transition-all duration-300 hover:bg-grey-boxActivity hover:scale-105 cursor-pointer"
            onClick={() => setOpenGroup(group)}
          >
            <CardContent className="p-4 flex items-center justify-center h-24">
              <p className="text-lg font-medium text-gray-100">{group.name}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Dialog open={openGroup !== null} onOpenChange={() => setOpenGroup(null)}>
        <DialogContent className="bg-grey-bg text-gray-100 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Ejercicios por grupo muscular</DialogTitle>
          </DialogHeader>
          <h3 className="text-xl font-semibold">{openGroup?.name}</h3>
          <ExercisesTable data={exercises} loading={loadingExercises} />
          <button
            className="w-full flex items-center justify-center py-0 text-gray-400 hover:text-gray-100 transition-colors"
            onClick={openAddExercise}
          >
            <PlusIcon className="mr-2" />
            Agregar Ejercicio
          </button>
        </DialogContent>
      </Dialog>
      <Dialog open={showAddExercise} onOpenChange={() => setShowAddExercise(false)}>
        <DialogContent className="bg-grey-bg text-gray-100 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Nuevo Ejercicio</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              handleAddExercise();
            }}
          >
            <div>
              <Label htmlFor="name">Nombre</Label>
              <Input
                id="name"
                className="bg-grey-box border-gray-600 w-full"
                value={newExercise.name}
                onChange={(e) => setNewExercise({ ...newExercise, name: e.target.value })}
              />
              <FieldError message={errors.name} />
            </div>
            <div>
              <Label htmlFor="method">Método</Label>
              <Select onValueChange={(value) => setNewExercise({ ...newExercise, trainingMethodId: Number(value) })}>
                <SelectTrigger className="bg-grey-box border-gray-600">
                  <SelectValue placeholder="Elegí un método" />
                </SelectTrigger>
                <SelectContent className="bg-grey-boxRoutine">
                  {trainingMethods.map((method) => (
                    <SelectItem key={method.id} className="text-white" value={method.id.toString()}>
                      {method.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.trainingMethodId} />
            </div>
            <div>
              <Label htmlFor="description">Descripción</Label>
              <Input
                id="description"
                className="bg-grey-box border-gray-600 w-full"
                value={newExercise.description}
                onChange={(e) => setNewExercise({ ...newExercise, description: e.target.value })}
              />
              <FieldError message={errors.description} />
            </div>
            <div>
              <Label htmlFor="muscleGroup">Grupo Muscular</Label>
              <Select
                value={newExercise.muscleGroupId?.toString()}
                onValueChange={(value) => setNewExercise({ ...newExercise, muscleGroupId: Number(value) })}
              >
                <SelectTrigger className="bg-grey-box border-gray-600">
                  <SelectValue placeholder="Elegí un grupo muscular" />
                </SelectTrigger>
                <SelectContent className="bg-grey-boxRoutine">
                  {muscleGroups.map((group) => (
                    <SelectItem key={group.id} className="text-white" value={group.id.toString()}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.muscleGroupIds} />
            </div>
            <div>
              <Label htmlFor="difficulty">Dificultad</Label>
              <Select onValueChange={(value) => setNewExercise({ ...newExercise, difficulty: value as Difficulty })}>
                <SelectTrigger className="bg-grey-box border-gray-600">
                  <SelectValue placeholder="Elegí la dificultad" />
                </SelectTrigger>
                <SelectContent className="bg-grey-boxRoutine">
                  {options(difficultyLabels).map((option) => (
                    <SelectItem key={option.value} className="text-white" value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.difficulty} />
            </div>
            <div>
              <Label htmlFor="movementPattern">Patrón de movimiento</Label>
              <Select onValueChange={(value) => setNewExercise({ ...newExercise, movementPattern: value as MovementPattern })}>
                <SelectTrigger className="bg-grey-box border-gray-600">
                  <SelectValue placeholder="Elegí el patrón de movimiento" />
                </SelectTrigger>
                <SelectContent className="bg-grey-boxRoutine">
                  {options(movementPatternLabels).map((option) => (
                    <SelectItem key={option.value} className="text-white" value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.movementPattern} />
            </div>
            <div>
              <Label htmlFor="metricType">Se mide por</Label>
              <Select onValueChange={(value) => setNewExercise({ ...newExercise, metricType: value as MetricType })}>
                <SelectTrigger className="bg-grey-box border-gray-600">
                  <SelectValue placeholder="Repeticiones o tiempo" />
                </SelectTrigger>
                <SelectContent className="bg-grey-boxRoutine">
                  {options(metricTypeLabels).map((option) => (
                    <SelectItem key={option.value} className="text-white" value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.metricType} />
            </div>
            <Button type="submit" className="w-full bg-red hover:bg-redHover">
              Cargar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </BoxConteiner>
  );
}
