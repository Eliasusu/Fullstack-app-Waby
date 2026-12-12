import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { TrainingWithItems, User } from '@waby/shared'
import { DayRoutine } from '@/components/DayRoutine.tsx'
import { AuthContext } from '@/users/auth.context.tsx'
import { getTrainingReq, getTrainingsReq, updateTrainingReq } from './training.api.ts'
import { TrainingDay } from './components/trainingDay/TraningDay.tsx'
import { TrainingProvider, useTraining } from './training.context.tsx'

/**
 * Si falla la carga del día, la pantalla no puede decir "Sin entrenamiento" ni ofrecer crear uno:
 * el día puede tener Entrenamientos que no llegaron (#113). Se usa el contexto real y se simula la API.
 */
vi.mock('@/trainings/training.api.ts')
vi.mock('@/lib/notify.ts')

const DAY = '2026-12-11'
const OTHER_DAY = '2026-12-12'

const training = (id: number, name: string, day = DAY): TrainingWithItems => ({
    id, name, day, completed: false, mesocycle: null, items: [],
})

/** Pedidos del listado de un día, en orden: cada test decide cómo y cuándo termina cada uno. */
let requests: { day?: string; succeed: (trainings: TrainingWithItems[]) => Promise<void>; fail: () => Promise<void> }[]
let stored: TrainingWithItems[]

beforeEach(() => {
    requests = []
    stored = []
    vi.mocked(getTrainingsReq).mockReset().mockImplementation((range = {}) => new Promise((resolve, reject) => {
        // El listado completo (sin rango) no es la carga del día: responde enseguida.
        if (!range.from) return resolve({ data: stored } as never)
        requests.push({
            day: range.from,
            succeed: (trainings) => act(async () => { stored = trainings; resolve({ data: trainings } as never) }),
            fail: () => act(async () => reject(new Error('Network Error'))),
        })
    }))
    vi.mocked(getTrainingReq).mockReset().mockImplementation(async (id) => ({ data: stored.find((item) => item.id === id) }) as never)
    vi.mocked(updateTrainingReq).mockReset()
})

const screens = [
    ['Home', () => <DayRoutine date={new Date(2026, 11, 11, 12)} />],
    ['calendario', () => <MemoryRouter initialEntries={[`/calendar?date=${DAY}`]}><TrainingDay /></MemoryRouter>],
] as const

const createButton = () => screen.queryByRole('button', { name: 'Crear Entrenamiento' })
const retryButton = () => screen.queryByRole('button', { name: 'Reintentar' })

describe.each(screens)('carga del día en el %s', (_name, renderScreen) => {
    it('si falla, avisa y deja reintentar el mismo día, sin decir que está vacío ni ofrecer crear', async () => {
        render(<TrainingProvider>{renderScreen()}</TrainingProvider>)
        await requests[0].fail()

        expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los Entrenamientos de este día')
        expect(screen.queryByText('Sin entrenamiento')).not.toBeInTheDocument()
        expect(createButton()).not.toBeInTheDocument()

        await userEvent.setup().click(retryButton()!)
        expect(requests.map((request) => request.day)).toEqual([DAY, DAY])
        expect(screen.getByText('Cargando…')).toBeInTheDocument()
        expect(retryButton()).not.toBeInTheDocument()
        expect(createButton()).not.toBeInTheDocument()

        await requests[1].succeed([training(1, 'Tirón')])
        expect(screen.getByRole('heading', { name: 'Tirón' })).toBeInTheDocument()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
})

it('el calendario ofrece crear recién cuando una carga exitosa confirma que el día está vacío', async () => {
    render(<TrainingProvider>{screens[1][1]()}</TrainingProvider>)
    expect(createButton()).not.toBeInTheDocument()

    await requests[0].succeed([])
    expect(screen.getByText('Sin entrenamiento')).toBeInTheDocument()
    expect(createButton()).toBeInTheDocument()
})

/** Muestra el estado del día y permite cambiar de día sin pasar por el calendario. */
function Probe() {
    const { dayStatus, training, getTrainingToDay, updateTraining } = useTraining()
    return (
        <>
            <output>{`${dayStatus}: ${training?.name ?? '-'}`}</output>
            <button onClick={() => getTrainingToDay(new Date(2026, 11, 11, 12))}>día 11</button>
            <button onClick={() => getTrainingToDay(new Date(2026, 11, 12, 12))}>día 12</button>
            <button onClick={() => updateTraining(training!.id, { completed: true })}>completar</button>
        </>
    )
}

const click = (name: string) => userEvent.setup().click(screen.getByRole('button', { name }))
const state = () => screen.getByRole('status').textContent

describe('cambio de día y de usuario', () => {

    it('una falla vieja no pisa el día actual', async () => {
        render(<TrainingProvider><Probe /></TrainingProvider>)
        await click('día 11')
        await click('día 12')
        await requests[0].fail()
        expect(state()).toBe('loading: -')

        await requests[1].succeed([training(2, 'Empuje', OTHER_DAY)])
        expect(state()).toBe('loaded: Empuje')
    })

    it('una respuesta vieja no borra el error del día actual', async () => {
        render(<TrainingProvider><Probe /></TrainingProvider>)
        await click('día 11')
        await click('día 12')
        await requests[1].fail()
        await requests[0].succeed([training(1, 'Tirón')])
        expect(state()).toBe('error: -')
    })

    it('un cambio guardado de un día anterior no pisa el día actual', async () => {
        render(<TrainingProvider><Probe /></TrainingProvider>)
        await click('día 11')
        await requests[0].succeed([training(1, 'Tirón')])

        let saved = () => { }
        vi.mocked(updateTrainingReq).mockReturnValue(new Promise((resolve) => { saved = () => resolve({} as never) }))
        await click('completar')
        await click('día 12')
        await requests[1].fail()
        await act(async () => saved())

        expect(requests).toHaveLength(2)
        expect(state()).toBe('error: -')
    })

    it('el error se limpia al cambiar de día y al cambiar de usuario', async () => {
        const withUser = (id: number) => (
            <AuthContext.Provider value={{ user: { id } as User } as never}>
                <TrainingProvider><Probe /></TrainingProvider>
            </AuthContext.Provider>
        )
        const { rerender } = render(withUser(1))
        await click('día 11')
        await requests[0].fail()
        expect(state()).toBe('error: -')

        await click('día 12')
        expect(state()).toBe('loading: -')

        await requests[1].fail()
        expect(state()).toBe('error: -')
        rerender(withUser(2))
        expect(state()).toBe('loading: -')
    })
})

describe('se vuelve a pedir el mismo día mientras se guarda un cambio', () => {
    /** Completa el Entrenamiento y, antes de que responda la API, vuelve a pedir el día (como al pasar del Home al calendario). */
    const reloadWhileSaving = async () => {
        render(<TrainingProvider><Probe /></TrainingProvider>)
        await click('día 11')
        await requests[0].succeed([training(1, 'Antes')])

        let saved = () => { }
        vi.mocked(updateTrainingReq).mockReturnValue(new Promise((resolve) => { saved = () => resolve({} as never) }))
        await click('completar')
        await click('día 11')
        return () => act(async () => saved())
    }

    it('muestra el cambio aunque el día ya se haya cargado con los datos viejos', async () => {
        const save = await reloadWhileSaving()
        await requests[1].succeed([training(1, 'Antes')])
        await save()
        await requests[2].succeed([training(1, 'Después')])
        expect(state()).toBe('loaded: Después')
    })

    it('muestra el cambio aunque los datos viejos lleguen al final', async () => {
        const save = await reloadWhileSaving()
        await save()
        await requests[2].succeed([training(1, 'Después')])
        await requests[1].succeed([training(1, 'Antes')])
        expect(state()).toBe('loaded: Después')
    })

    it('si falla la recarga, no queda en "Cargando…"', async () => {
        const save = await reloadWhileSaving()
        await save()
        await requests[2].fail()
        await requests[1].succeed([training(1, 'Antes')])
        expect(state()).toBe('error: -')
    })
})
