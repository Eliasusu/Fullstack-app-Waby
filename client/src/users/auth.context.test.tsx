import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { TrainingWithItems, User } from '@waby/shared'
import { DayRoutine } from '@/components/DayRoutine.tsx'
import ProtectedRoute from '@/lib/ProtectedRoute.tsx'
import { getTrainingReq, getTrainingsReq, updateTrainingReq } from '@/trainings/training.api.ts'
import { TrainingProvider } from '@/trainings/training.context.tsx'
import { getMeRequest, loginRequest, logoutRequest } from './auth.api.ts'
import { AuthProvider, useAuth, useResetOnUserChange } from './auth.context.tsx'

vi.mock('@/users/auth.api.ts')
vi.mock('@/trainings/training.api.ts')
vi.mock('@/lib/notify.ts')

const user = (id: number) => ({ data: { id, username: `usuario-${id}` } as User }) as never

beforeEach(() => {
    vi.resetAllMocks()
})

/** Sin StrictMode, como en producción: en desarrollo el doble montaje tapaba el bug. */
it('después de recargar la página, un cambio guardado se ve en pantalla', async () => {
    let training: TrainingWithItems = { id: 1, name: 'Tirón', day: '2026-12-11', completed: false, mesocycle: null, items: [] }
    vi.mocked(getMeRequest).mockResolvedValue(user(1))
    vi.mocked(getTrainingsReq).mockImplementation(async () => ({ data: [training] }) as never)
    vi.mocked(getTrainingReq).mockImplementation(async () => ({ data: training }) as never)
    vi.mocked(updateTrainingReq).mockImplementation(async (_id, data) => {
        training = { ...training, completed: data.completed! }
        return {} as never
    })

    render(
        <MemoryRouter initialEntries={['/home']}>
            <AuthProvider>
                <TrainingProvider>
                    <Routes>
                        <Route element={<ProtectedRoute />}>
                            <Route path='/home' element={<DayRoutine date={new Date(2026, 11, 11, 12)} />} />
                        </Route>
                    </Routes>
                </TrainingProvider>
            </AuthProvider>
        </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Tirón' })

    await userEvent.setup().click(screen.getByRole('checkbox'))
    await waitFor(() => expect(screen.getByRole('checkbox')).toBeChecked())
})

it('los datos se limpian al cerrar sesión y al entrar con otra cuenta, no al verificar la sesión inicial', async () => {
    const reset = vi.fn()
    function Probe() {
        const { user, signIn, logout } = useAuth()
        useResetOnUserChange(reset)
        return (
            <>
                <output>{user?.username ?? 'sin sesión'}</output>
                <button onClick={() => signIn({ username: 'otro', password: 'clave-de-prueba' })}>entrar</button>
                <button onClick={logout}>salir</button>
            </>
        )
    }
    vi.mocked(getMeRequest).mockResolvedValue(user(1))
    vi.mocked(logoutRequest).mockResolvedValue({} as never)
    vi.mocked(loginRequest).mockResolvedValue(user(2))
    const actor = userEvent.setup()

    render(<AuthProvider><Probe /></AuthProvider>)
    await screen.findByText('usuario-1')
    expect(reset).not.toHaveBeenCalled()

    await actor.click(screen.getByRole('button', { name: 'salir' }))
    await screen.findByText('sin sesión')
    expect(reset).toHaveBeenCalledTimes(1)

    await actor.click(screen.getByRole('button', { name: 'entrar' }))
    await screen.findByText('usuario-2')
    expect(reset).toHaveBeenCalledTimes(2)
})
