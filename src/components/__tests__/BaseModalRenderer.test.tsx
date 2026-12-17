import { describe, it, expect, beforeEach, vi } from 'vitest'
import '@testing-library/jest-dom'
import { render, screen, renderHook, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BaseModalRenderer from '../BaseModalRenderer'
import ModalBackdrop from '../ModalBackdrop'
import ModalWindow from '../ModalWindow'
import { RenderMode, useBaseModalInternal } from '@/hooks/useBaseModal'
import useStaticModal from '@/hooks/useStaticModal'

const makeRendererId = () => `renderer-${Math.random().toString(36).slice(2, 8)}`

describe('BaseModalRenderer', () => {
    beforeEach(() => {
        document.body.innerHTML = ''
        document.body.className = ''
    })

    it('should not close the backdrop when a press starts inside the window and ends on the backdrop', () => {
        const onBackdropClick = vi.fn()
        render(
            <ModalBackdrop onClick={onBackdropClick}>
                <ModalWindow data-testid="window">
                    <span data-testid="inside">Content</span>
                </ModalWindow>
            </ModalBackdrop>
        )

        const backdrop = document.querySelector('.hook-modal-backdrop') as HTMLElement
        fireEvent.mouseDown(screen.getByTestId('inside'))
        fireEvent.mouseUp(backdrop)
        fireEvent.click(backdrop)

        expect(onBackdropClick).not.toHaveBeenCalled()
    })

    it('should close the backdrop on a press that starts and ends on the backdrop', () => {
        const onBackdropClick = vi.fn()
        render(
            <ModalBackdrop onClick={onBackdropClick}>
                <ModalWindow>Content</ModalWindow>
            </ModalBackdrop>
        )

        const backdrop = document.querySelector('.hook-modal-backdrop') as HTMLElement
        fireEvent.mouseDown(backdrop)
        fireEvent.mouseUp(backdrop)
        fireEvent.click(backdrop)

        expect(onBackdropClick).toHaveBeenCalledTimes(1)
    })

    it('should not close the backdrop when a press starts on the backdrop and ends inside the window', () => {
        const onBackdropClick = vi.fn()
        render(
            <ModalBackdrop onClick={onBackdropClick}>
                <ModalWindow>
                    <span data-testid="inside">Content</span>
                </ModalWindow>
            </ModalBackdrop>
        )

        const backdrop = document.querySelector('.hook-modal-backdrop') as HTMLElement
        fireEvent.mouseDown(backdrop)
        fireEvent.mouseUp(screen.getByTestId('inside'))
        fireEvent.click(backdrop)

        expect(onBackdropClick).not.toHaveBeenCalled()
    })

    it('should render without crashing', () => {
        render(
            <div>
                <BaseModalRenderer id={makeRendererId()} />
            </div>
        )
    })

    it('should accept renderMode prop', () => {
        const { container } = render(
            <div>
                <BaseModalRenderer id={makeRendererId()} renderMode={RenderMode.STACKED} />
            </div>
        )

        expect(container).toBeTruthy()
    })

    it('should accept custom id prop', () => {
        const { container } = render(
            <div>
                <BaseModalRenderer id="custom-modal-id" />
            </div>
        )

        expect(container).toBeTruthy()
    })

    it('should accept custom className and style props on wrapper dialog', async () => {
        const rendererId = makeRendererId()

        function WrapperDialogTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="modal-content">Modal</div>, 'modal-1')}>Open</button>
                    <BaseModalRenderer id={rendererId} className="custom-wrapper" style={{ padding: '20px' }} />
                </div>
            )
        }

        render(<WrapperDialogTest />)
        await userEvent.click(screen.getByText('Open'))

        const dialog = document.body.querySelector('dialog.renderer-wrapper') as HTMLDialogElement
        expect(dialog).toBeTruthy()
        expect(dialog).toHaveClass('renderer-wrapper custom-wrapper')
        expect(dialog).toHaveStyle({ padding: '20px' })
    })

    it('should apply custom window className and style for modal windows', async () => {
        const rendererId = makeRendererId()

        function WindowStyleTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="window-modal">Modal</div>, 'window-modal')}>Open</button>
                    <BaseModalRenderer id={rendererId} windowClassName="custom-window" windowStyle={{ backgroundColor: 'white' }} />
                </div>
            )
        }

        render(<WindowStyleTest />)
        await userEvent.click(screen.getByText('Open'))

        const window = screen.getByTestId('window-modal').closest('.custom-window') as HTMLElement
        expect(window).toBeTruthy()
        expect(window.style.backgroundColor).toBe('white')
    })

    it('should preserve body scroll when disableBackgroundScroll is false', async () => {
        const rendererId = makeRendererId()

        function NoScrollTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="no-scroll-modal">Modal</div>, 'no-scroll-modal')}>Open</button>
                    <BaseModalRenderer id={rendererId} disableBackgroundScroll={false} />
                </div>
            )
        }

        render(<NoScrollTest />)
        await userEvent.click(screen.getByText('Open'))

        expect(document.body.classList.contains('hook-modal-open')).toBe(false)
    })

    it('should render modals in STACKED mode', async () => {
        const rendererId = makeRendererId()

        function StackedTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="stacked-modal-1">Modal 1</div>, 'stacked-modal-1')}>Open Modal 1</button>
                    <button onClick={() => showModal(<div data-testid="stacked-modal-2">Modal 2</div>, 'stacked-modal-2')}>Open Modal 2</button>
                    <BaseModalRenderer id={rendererId} renderMode={RenderMode.STACKED} />
                </div>
            )
        }

        render(<StackedTest />)

        await userEvent.click(screen.getByText('Open Modal 1'))
        await userEvent.click(screen.getByText('Open Modal 2'))

        expect(screen.getByTestId('stacked-modal-1')).toBeTruthy()
        expect(screen.getByTestId('stacked-modal-2')).toBeTruthy()

        const modal1 = screen.getByTestId('stacked-modal-1').closest('.modal-instance') as HTMLElement
        const modal2 = screen.getByTestId('stacked-modal-2').closest('.modal-instance') as HTMLElement

        expect(modal1).not.toHaveAttribute('inert')
        expect(modal1).toHaveAttribute('aria-hidden', 'false')
        expect(modal2).not.toHaveAttribute('inert')
        expect(modal2).toHaveAttribute('aria-hidden', 'false')
    })

    it('should hide only modals beneath the topmost exclusive modal', () => {
        const rendererId = makeRendererId()
        render(<BaseModalRenderer id={rendererId} renderMode={RenderMode.STACKED} />)
        const { result } = renderHook(() => useBaseModalInternal({ rendererId }))

        act(() => {
            result.current.store.getState().actions.pushModal('regular', <div data-testid="exclusive-regular">Regular</div>)
            result.current.store.getState().actions.pushModal('exclusive', <div data-testid="exclusive-main">Exclusive</div>, false, { exclusive: true })
            result.current.store.getState().actions.pushModal('above', <div data-testid="exclusive-above">Above</div>)
        })

        const regular = screen.getByTestId('exclusive-regular').closest('.modal-instance') as HTMLElement
        const exclusive = screen.getByTestId('exclusive-main').closest('.modal-instance') as HTMLElement
        const above = screen.getByTestId('exclusive-above').closest('.modal-instance') as HTMLElement

        expect(regular).toHaveStyle({ visibility: 'hidden' })
        expect(regular).toHaveAttribute('inert')
        expect(regular).toHaveAttribute('aria-hidden', 'true')
        expect(exclusive).not.toHaveAttribute('inert')
        expect(exclusive).toHaveAttribute('aria-hidden', 'false')
        expect(above).not.toHaveAttribute('inert')
        expect(above).toHaveAttribute('aria-hidden', 'false')
        expect(exclusive.style.transform).toBe('')
        expect(above.style.transform).toBe('')

        act(() => {
            result.current.store.getState().actions.popModal('exclusive')
        })

        expect(regular).not.toHaveAttribute('inert')
        expect(regular).not.toHaveStyle({ visibility: 'hidden' })
    })

    it('should render only the active modal in CURRENT_ONLY mode', async () => {
        const rendererId = makeRendererId()

        function CurrentOnlyTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="modal-1">Modal 1</div>, 'modal-1')}>Open Modal 1</button>
                    <button onClick={() => showModal(<div data-testid="modal-2">Modal 2</div>, 'modal-2')}>Open Modal 2</button>
                    <BaseModalRenderer id={rendererId} renderMode={RenderMode.CURRENT_ONLY} />
                </div>
            )
        }

        render(<CurrentOnlyTest />)

        await userEvent.click(screen.getByText('Open Modal 1'))
        expect(screen.getByTestId('modal-1')).toBeTruthy()

        await userEvent.click(screen.getByText('Open Modal 2'))
        expect(screen.getByTestId('modal-2')).toBeTruthy()
        expect(screen.queryByTestId('modal-1')).toBeNull()
    })

    it('should render hidden stack entries in CURRENT_HIDDEN_STACK mode', async () => {
        const rendererId = makeRendererId()

        function HiddenStackTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="modal-1">Modal 1</div>, 'modal-1')}>Open Modal 1</button>
                    <button onClick={() => showModal(<div data-testid="modal-2">Modal 2</div>, 'modal-2')}>Open Modal 2</button>
                    <BaseModalRenderer id={rendererId} renderMode={RenderMode.CURRENT_HIDDEN_STACK} />
                </div>
            )
        }

        render(<HiddenStackTest />)

        await userEvent.click(screen.getByText('Open Modal 1'))
        await userEvent.click(screen.getByText('Open Modal 2'))

        expect(screen.getByTestId('modal-1')).toBeTruthy()
        expect(screen.getByTestId('modal-2')).toBeTruthy()

        const modal1 = screen.getByTestId('modal-1').closest('.modal-window') as HTMLElement
        const modal2 = screen.getByTestId('modal-2').closest('.modal-window') as HTMLElement

        expect(modal1).toHaveAttribute('aria-hidden', 'true')
        expect(modal2).toHaveAttribute('aria-hidden', 'false')
    })

    it('should handle custom window styling', () => {
        render(
            <div>
                <BaseModalRenderer
                    id={makeRendererId()}
                    windowClassName="modal-window-custom"
                    windowStyle={{ borderRadius: '12px' }}
                />
            </div>
        )
    })

    it('should allow multiple renderers with different ids', () => {
        render(
            <div>
                <BaseModalRenderer id="renderer-1" />
                <BaseModalRenderer id="renderer-2" />
            </div>
        )
    })

    it('should throw when mounting duplicate ids', () => {
        expect(() => {
            render(
                <div>
                    <BaseModalRenderer id="renderer-1" />
                    <BaseModalRenderer id="renderer-1" />
                </div>
            )
        }).toThrow()
    })

    it('should isolate stores by renderer id', () => {
        render(<div><BaseModalRenderer id="r1" /><BaseModalRenderer id="r2" /></div>)
        const { result: r1 } = renderHook(() => useBaseModalInternal({ rendererId: 'r1' }))
        const { result: r2 } = renderHook(() => useBaseModalInternal({ rendererId: 'r2' }))
        act(() => {
            r1.current.store.getState().actions.pushModal('m1', '<div />', false)
        })
        expect(r1.current.currentModalId).toBe('m1')
        expect(r2.current.currentModalId).toBeUndefined()
    })

    it('should isolate exclusive boundaries by renderer id', () => {
        render(<div><BaseModalRenderer id="exclusive-r1" /><BaseModalRenderer id="exclusive-r2" /></div>)
        const { result: r1 } = renderHook(() => useBaseModalInternal({ rendererId: 'exclusive-r1' }))
        const { result: r2 } = renderHook(() => useBaseModalInternal({ rendererId: 'exclusive-r2' }))

        act(() => {
            r1.current.store.getState().actions.pushModal('regular-r1', <div data-testid="regular-r1">Regular R1</div>)
            r1.current.store.getState().actions.pushModal('exclusive-r1', <div data-testid="exclusive-r1-modal">Exclusive R1</div>, false, { exclusive: true })
            r2.current.store.getState().actions.pushModal('regular-r2', <div data-testid="regular-r2">Regular R2</div>)
        })

        expect(screen.getByTestId('regular-r1').closest('.modal-instance')).toHaveAttribute('inert')
        expect(screen.queryByTestId('regular-r2')).toBeTruthy()
        expect(screen.getByTestId('regular-r2').closest('.modal-instance')).not.toHaveAttribute('inert')
    })

    it('should handle responsive props', () => {
        const { container } = render(
            <div>
                <BaseModalRenderer
                    id={makeRendererId()}
                    className="renderer-wrapper-responsive"
                    style={{ width: '100vw' }}
                    windowStyle={{ maxHeight: '90vh' }}
                />
            </div>
        )

        expect(container).toBeTruthy()
    })

    it('should render with default props', () => {
        const { container } = render(
            <div>
                <BaseModalRenderer id={makeRendererId()} />
            </div>
        )

        expect(container).toBeTruthy()
    })

    it('should handle all render modes', () => {
        const modes = [RenderMode.STACKED, RenderMode.CURRENT_ONLY, RenderMode.CURRENT_HIDDEN_STACK]

        for (const mode of modes) {
            const { container, unmount } = render(
                <div>
                    <BaseModalRenderer id={makeRendererId()} renderMode={mode} />
                </div>
            )

            expect(container).toBeTruthy()
            unmount()
        }
    })

    it('should not set the inert attribute on body when a modal is opened', async () => {
        const rendererId = makeRendererId()

        function InertTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="inert-modal">Modal</div>, 'inert-modal')}>Open</button>
                    <BaseModalRenderer id={rendererId} />
                </div>
            )
        }

        render(<InertTest />)
        await userEvent.click(screen.getByText('Open'))

        expect(screen.getByTestId('inert-modal')).toBeTruthy()
        expect(document.body.hasAttribute('inert')).toBe(false)

    })

    it('should close the modal when Escape is pressed', async () => {
        const rendererId = makeRendererId()

        function EscapeTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="escape-modal">Modal</div>, 'escape-modal')}>Open</button>
                    <BaseModalRenderer id={rendererId} />
                </div>
            )
        }

        render(<EscapeTest />)
        await userEvent.click(screen.getByText('Open'))

        expect(screen.getByTestId('escape-modal')).toBeTruthy()

        const dialog = document.body.querySelector('dialog.renderer-wrapper') as HTMLDialogElement
        act(() => {
            dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
        })

        expect(screen.queryByTestId('escape-modal')).toBeNull()
    })

    it('should keep the modal open when Escape is disabled', async () => {
        const rendererId = makeRendererId()

        function EscapeDisabledTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="escape-disabled-modal">Modal</div>, 'escape-disabled-modal')}>Open</button>
                    <BaseModalRenderer id={rendererId} disableEscapeKey />
                </div>
            )
        }

        render(<EscapeDisabledTest />)
        await userEvent.click(screen.getByText('Open'))

        const dialog = document.body.querySelector('dialog.renderer-wrapper') as HTMLDialogElement
        const cancelEvent = new Event('cancel', { cancelable: true })
        act(() => {
            dialog.dispatchEvent(cancelEvent)
        })

        expect(cancelEvent.defaultPrevented).toBe(true)
        expect(screen.getByTestId('escape-disabled-modal')).toBeTruthy()
    })

    it('should disable Escape only for a modal with the option', async () => {
        const rendererId = makeRendererId()

        function PerModalEscapeTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<div data-testid="protected-modal">Protected</div>, 'protected-modal', { disableEscapeKey: true })}>Open protected</button>
                    <button onClick={() => showModal(<div data-testid="dismissible-modal">Dismissible</div>, 'dismissible-modal')}>Open dismissible</button>
                    <BaseModalRenderer id={rendererId} />
                </div>
            )
        }

        render(<PerModalEscapeTest />)
        await userEvent.click(screen.getByText('Open protected'))

        const dialog = document.body.querySelector('dialog.renderer-wrapper') as HTMLDialogElement
        act(() => {
            dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
        })
        expect(screen.getByTestId('protected-modal')).toBeTruthy()

        await userEvent.click(screen.getByText('Open dismissible'))
        act(() => {
            dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
        })
        expect(screen.queryByTestId('dismissible-modal')).toBeNull()
    })

    it('should ignore cancel events bubbling from descendants', async () => {
        const rendererId = makeRendererId()

        function DescendantCancelTest() {
            const [showModal] = useStaticModal({ rendererId })

            return (
                <div>
                    <button onClick={() => showModal(<input data-testid="file-input" type="file" />, 'descendant-cancel-modal')}>Open</button>
                    <BaseModalRenderer id={rendererId} />
                </div>
            )
        }

        render(<DescendantCancelTest />)
        await userEvent.click(screen.getByText('Open'))

        const input = screen.getByTestId('file-input')
        act(() => {
            input.dispatchEvent(new Event('cancel', { cancelable: true, bubbles: true }))
        })

        expect(screen.getByTestId('file-input')).toBeTruthy()
    })

    it('should accept combined styling props', () => {
        render(
            <div>
                <BaseModalRenderer
                    id={makeRendererId()}
                    className="renderer-wrapper"
                    style={{
                        position: 'fixed',
                        zIndex: 1000
                    }}
                    windowClassName="modal-window"
                    windowStyle={{
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                    }}
                    disableBackgroundScroll={true}
                />
            </div>
        )
    })
})
