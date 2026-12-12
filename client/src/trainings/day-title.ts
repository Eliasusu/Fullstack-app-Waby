import type { Training } from "@waby/shared";
import type { DayStatus } from "./training.context.tsx";

/** Título del día en el Home y el calendario. Solo con `loaded` se puede decir que no hay Entrenamiento (#113). */
export const dayTitle = (status: DayStatus, training?: Training) =>
    ({ loading: 'Cargando…', error: 'Error al cargar', loaded: training?.name || 'Sin entrenamiento' })[status];
