// main.test.tsx

import { beforeEach, describe, expect, it, vi } from 'vitest'


const renderMock = vi.fn()

const createRootMock = vi.fn(() => ({
    render: renderMock,
}))

vi.mock('react-dom/client', () => ({
    default: {
        createRoot: createRootMock,
    },
}))


vi.mock('./App', () => ({
    default: () => <div>App</div>,
}))


vi.mock('../styles.css', () => ({}))

describe('main', () => {
    beforeEach(() => {
        document.body.innerHTML = '<div id="root"></div>'
        vi.clearAllMocks()
        vi.resetModules()
    })

    it('mounts the application', async () => {
        await import('../main')

        const rootElement = document.getElementById('root')

        expect(createRootMock).toHaveBeenCalledOnce()
        expect(createRootMock).toHaveBeenCalledWith(rootElement)
        expect(renderMock).toHaveBeenCalledOnce()
    })
})