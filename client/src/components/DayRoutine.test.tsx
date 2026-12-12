import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { TrainingWithItems } from '@waby/shared'
import { DayRoutine } from './DayRoutine'

/**
 * Un día puede tener varios Entrenamientos (#112): la tarjeta del Home tiene que listarlos
 * todos y dejar elegir cuál ver, en vez de quedarse con el primero.
 */
let dayTrainings: TrainingWithItems[] = []
let selectedId: number | undefined
const selectTraining = vi.fn((id: number) => { selectedId = id })

vi.mock('@/trainings/training.context.tsx', () => ({
    useTraining: () => ({
        dayTrainings,
        training: dayTrainings.find((item) => item.id === selectedId) ?? dayTrainings[0],
        dayStatus: 'loaded',
        getTrainingToDay: vi.fn(),
        updateTraining: vi.fn(),
        selectTraining,
    }),
}))

const training = (id: number, name: string): TrainingWithItems => ({
    id,
    name,
    day: '2026-12-11',
    completed: false,
    mesocycle: null,
    items: [],
})

beforeEach(() => {
    selectTraining.mockClear()
})

describe('DayRoutine', () => {
    it('lista todos los Entrenamientos del día y deja elegir cuál ver', async () => {
        dayTrainings = [training(1, 'Tirón'), training(2, 'Empuje')]
        selectedId = 1
        render(<DayRoutine date={new Date(2026, 11, 11, 12)} />)

        expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Tirón', 'Empuje'])

        await userEvent.setup().click(screen.getByRole('tab', { name: 'Empuje' }))
        expect(selectTraining).toHaveBeenCalledWith(2)
    })

    it('con un solo Entrenamiento no muestra el selector', () => {
        dayTrainings = [training(1, 'Tirón')]
        selectedId = 1
        render(<DayRoutine date={new Date(2026, 11, 11, 12)} />)

        expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    })
})
