import type { EntityManager } from '@mikro-orm/core';
import { mesocycleEndDate } from '@waby/shared';
import { invalid, notFound } from '../shared/http.js';
import type { Mesocycle } from '../mesocycles/mesocycle.entity.js';
import { Training } from './training.entity.js';

/** Entrenamiento del usuario con sus Ítems. Uno ajeno responde 404. */
export async function findOwnTraining(em: EntityManager, userId: number, id: number) {
    const training = await em.findOne(
        Training,
        { id, user: userId },
        { populate: ['mesocycle', 'items', 'items.exercise'] },
    );
    if (!training) throw notFound('El entrenamiento no existe');
    return training;
}

/**
 * Un Entrenamiento asociado a un Mesociclo tiene que caer dentro de sus semanas (issue #106):
 * el progreso de las Metas se calcula por clave foránea, sin mirar fechas, así que un día fuera
 * del rango sumaría a una Meta un Ítem de un período que el usuario no está midiendo.
 * Las fechas son `YYYY-MM-DD`, así que se comparan como texto.
 */
export function assertDayInsideMesocycle(mesocycle: Pick<Mesocycle, 'startDate' | 'weeks'>, day: string) {
    const endDate = mesocycleEndDate(mesocycle.startDate, mesocycle.weeks);
    if (day < mesocycle.startDate || day > endDate) {
        throw invalid('day', `El día tiene que estar dentro del Mesociclo (${mesocycle.startDate} a ${endDate})`);
    }
}
