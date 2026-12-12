import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Header from './Header'

vi.mock('@/users/auth.context.tsx', () => ({
    useAuth: () => ({ user: { username: 'demo' }, isAdmin: false, logout: vi.fn() }),
}))

/**
 * Radix Avatar precarga la foto con `new Image()` y recién monta la `<img>` cuando termina de cargar.
 * jsdom no carga imágenes, así que este doble anota cada URL pedida y la da por cargada:
 * sin él, el test pasaría aunque el Header pidiera el avatar afuera.
 */
let requestedUrls: string[] = []

class LoadedImage {
    onload: (() => void) | null = null

    set src(url: string) {
        requestedUrls.push(url)
        queueMicrotask(() => this.onload?.())
    }
}

beforeEach(() => {
    requestedUrls = []
    vi.stubGlobal('Image', LoadedImage)
})

afterEach(() => {
    vi.unstubAllGlobals()
})

/** Renderiza y espera la precarga de la imagen, si la hubiera. */
const renderHeader = () => act(async () => render(<MemoryRouter><Header /></MemoryRouter>))

describe('Header', () => {
    it('muestra la inicial del usuario sin pedir el avatar a un servicio externo (#114)', async () => {
        const { container } = await renderHeader()

        expect(requestedUrls).toEqual([])
        expect(container.innerHTML).not.toMatch(/https?:\/\//)
        expect(screen.getByRole('button')).toHaveTextContent(/^d$/)
        expect(screen.getByRole('button').querySelector('img')).toBeNull()
    })

    it('el botón del menú tiene un nombre accesible', async () => {
        await renderHeader()

        expect(screen.getByRole('button', { name: 'Menú de usuario' })).toBeInTheDocument()
    })
})
