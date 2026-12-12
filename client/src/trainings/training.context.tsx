/* eslint-disable react-refresh/only-export-components */
import { createContext, ReactNode, useContext, useRef, useState } from "react";
import { useResetOnUserChange } from "@/users/auth.context.tsx";
import type {
    CreateTrainingInput,
    CreateTrainingItemInput,
    Training,
    TrainingWithItems,
    UpdateTrainingInput,
    UpdateTrainingItemInput,
} from "@waby/shared";
import { createTrainingReq, deleteTrainingReq, getTrainingReq, getTrainingsReq, updateTrainingReq } from "@/trainings/training.api.ts";
import { createTrainingItemReq, deleteTrainingItemReq, updateTrainingItemReq } from "@/trainingItem/trainingItem.api.ts";
import { toDateOnly } from "@/lib/dates.ts";
import { attempt, type Result } from "@/lib/result.ts";
import { useLoader } from "@/lib/load.ts";

/**
 * Estado de la carga del día (#113). Solo con `loaded` se sabe si el día está vacío: con `error`
 * puede tener Entrenamientos que no llegaron, así que no se ofrece crear otro.
 */
export type DayStatus = 'loading' | 'loaded' | 'error';

interface TrainingState {
    /** Listado (sin ítems), para la actividad y el calendario. */
    trainings: Training[];
    /** Todos los Entrenamientos del día cargado, con sus ítems. La API admite varios por día (nota 28). */
    dayTrainings: TrainingWithItems[];
    /** Entrenamiento elegido entre los del día, con sus ítems. Por defecto, el primero. */
    training: TrainingWithItems | undefined;
    /** true mientras se carga el listado. */
    loadingTrainings: boolean;
    dayStatus: DayStatus;
    getTrainings: () => Promise<void>;
    /**
     * Carga todos los Entrenamientos del día. Si `preferredTrainingId` está entre ellos se muestra
     * ese (por ejemplo, al abrir el calendario desde un Entrenamiento); si no, el primero.
     */
    getTrainingToDay: (date: Date, preferredTrainingId?: number) => Promise<void>;
    /** Muestra otro Entrenamiento del día ya cargado, sin volver a pedirlo. */
    selectTraining: (id: number) => void;
    addTraining: (data: CreateTrainingInput) => Promise<Result<TrainingWithItems>>;
    updateTraining: (id: number, data: UpdateTrainingInput) => Promise<Result>;
    deleteTraining: (id: number) => Promise<Result>;
    addTrainingItem: (trainingId: number, data: CreateTrainingItemInput) => Promise<Result>;
    updateTrainingItem: (trainingId: number, itemId: number, data: UpdateTrainingItemInput) => Promise<Result>;
    deleteTrainingItem: (trainingId: number, itemId: number) => Promise<Result>;
}

const notReady = async () => ({ ok: false as const, errors: ['TrainingProvider no está montado'] });

export const TrainingContext = createContext<TrainingState>({
    trainings: [],
    dayTrainings: [],
    training: undefined,
    loadingTrainings: false,
    dayStatus: 'loading',
    getTrainings: async () => { },
    getTrainingToDay: async () => { },
    selectTraining: () => { },
    addTraining: notReady,
    updateTraining: notReady,
    deleteTraining: notReady,
    addTrainingItem: notReady,
    updateTrainingItem: notReady,
    deleteTrainingItem: notReady,
});

export const useTraining = () => useContext(TrainingContext);

export const TrainingProvider = ({ children }: { children: ReactNode }) => {
    const [trainings, setTrainings] = useState<Training[]>([]);
    /** Día que se muestra (`YYYY-MM-DD`); null si todavía no se pidió ninguno. */
    const [day, setDay] = useState<string | null>(null);
    const [dayStatus, setDayStatus] = useState<DayStatus>('loading');
    const [dayTrainings, setDayTrainings] = useState<TrainingWithItems[]>([]);
    const [selectedTrainingId, setSelectedTrainingId] = useState<number | null>(null);
    // Si el elegido deja de existir (se borró), se muestra el primero del día.
    const training = dayTrainings.find((item) => item.id === selectedTrainingId) ?? dayTrainings[0];
    useResetOnUserChange(() => {
        setTrainings([]);
        setDay(null);
        setDayStatus('loading');
        setDayTrainings([]);
        setSelectedTrainingId(null);
    });

    const listLoader = useLoader();
    const dayLoader = useLoader();
    /** Último pedido de un día: las respuestas de pedidos anteriores se descartan (nota 62). */
    const dayRequest = useRef<{ day: string } | null>(null);

    const fetchTrainings = async () => {
        const res = await getTrainingsReq();
        setTrainings(res.data);
    };

    /** Para las pantallas: si la carga falla avisa con un toast (nota 63). */
    const getTrainings = async () => {
        await listLoader.run(fetchTrainings);
    };

    /** Entrenamientos del día con sus ítems (la API admite varios por día, nota 28). */
    const fetchDay = async (dayToLoad: string) => {
        const res = await getTrainingsReq({ from: dayToLoad, to: dayToLoad });
        return Promise.all(res.data.map(async (item) => (await getTrainingReq(item.id)).data));
    };

    /** El pedido, si sigue existiendo; si no, el primero del día. */
    const pickTraining = (details: TrainingWithItems[], preferred?: number | null) =>
        details.some((item) => item.id === preferred) ? preferred! : details[0]?.id ?? null;

    const getTrainingToDay = async (date: Date, preferredTrainingId?: number) => {
        const dayToLoad = toDateOnly(date);
        const request = dayRequest.current = { day: dayToLoad };
        const isLatest = () => request === dayRequest.current;
        // Mientras carga no se muestran los entrenamientos de otro día (nota 62).
        setDay(dayToLoad);
        setDayStatus('loading');
        setDayTrainings([]);
        setSelectedTrainingId(null);
        const loaded = await dayLoader.run(async () => {
            const details = await fetchDay(dayToLoad);
            if (!isLatest()) return;
            setDayTrainings(details);
            setSelectedTrainingId(pickTraining(details, preferredTrainingId));
            setDayStatus('loaded');
        });
        if (!loaded && isLatest()) setDayStatus('error');
    };

    const selectTraining = (id: number) => setSelectedTrainingId(id);

    /** Después de cada cambio se recargan el listado y los entrenamientos del día abierto (notas 63 y 68). */
    const refresh = async (trainingId?: number) => {
        await fetchTrainings();
        // Si desde que empezó el cambio se eligió otro día, no se pisan sus datos (nota 62).
        if (!day || day !== dayRequest.current?.day) return;
        // Si otra pantalla está cargando el mismo día, esta recarga la reemplaza: ya incluye el cambio guardado.
        const request = dayRequest.current = { day };
        const isLatest = () => request === dayRequest.current;
        try {
            const details = await fetchDay(day);
            if (!isLatest()) return;
            setDayTrainings(details);
            // Se mantiene el Entrenamiento que se estaba mirando (o el que se acaba de cambiar).
            setSelectedTrainingId((current) => pickTraining(details, trainingId ?? current));
            setDayStatus('loaded');
        } catch (error) {
            // Si ya había datos se conservan; si reemplazó a una carga en curso, no puede quedar en "Cargando…".
            if (isLatest()) setDayStatus((status) => (status === 'loading' ? 'error' : status));
            throw error;
        }
    };

    const addTraining = (data: CreateTrainingInput) =>
        attempt(async () => {
            const res = await createTrainingReq(data);
            await fetchTrainings();
            return res.data;
        });

    const updateTraining = (id: number, data: UpdateTrainingInput) =>
        attempt(async () => {
            await updateTrainingReq(id, data);
            await refresh(training?.id === id ? id : undefined);
        });

    const deleteTraining = (id: number) =>
        attempt(async () => {
            await deleteTrainingReq(id);
            await refresh();
        });

    const addTrainingItem = (trainingId: number, data: CreateTrainingItemInput) =>
        attempt(async () => {
            await createTrainingItemReq(trainingId, data);
            await refresh(trainingId);
        });

    const updateTrainingItem = (trainingId: number, itemId: number, data: UpdateTrainingItemInput) =>
        attempt(async () => {
            await updateTrainingItemReq(trainingId, itemId, data);
            await refresh(trainingId);
        });

    const deleteTrainingItem = (trainingId: number, itemId: number) =>
        attempt(async () => {
            await deleteTrainingItemReq(trainingId, itemId);
            await refresh(trainingId);
        });

    return (
        <TrainingContext.Provider value={{ trainings, dayTrainings, training, loadingTrainings: listLoader.loading, dayStatus, getTrainings, getTrainingToDay, selectTraining, addTraining, updateTraining, deleteTraining, addTrainingItem, updateTrainingItem, deleteTrainingItem }}>
            {children}
        </TrainingContext.Provider>
    );
};
