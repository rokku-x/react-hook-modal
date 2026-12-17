'use client'

import { useRef, ReactNode, useId, useState, useEffect, createElement, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import useBaseModal from "@/hooks/useBaseModal";
import { RenderMode } from "@/types/modal";
import type { ModalOptions } from "@/types/modal";
export type { AcceptableElement, ModalEntry, ModalOptions } from '../types/modal'
export { RenderMode };

/** Function returned by `useDynamicModal` to render content inside the modal window via a portal. */
export type RenderModalElementFn = (el: ReactNode) => ReactNode;
/** Function returned by `useDynamicModal` to open the modal. Returns the modal id string. */
export type ShowDynamicModalFn = (options?: ModalOptions | MouseEvent<HTMLElement>) => string;
/** Function returned by `useDynamicModal` to close the modal. */
export type CloseDynamicModalFn = () => boolean;
/** Function returned by `useDynamicModal` to focus the modal to foreground. */
export type FocusDynamicModalFn = () => boolean;
/** Tuple returned by `useDynamicModal`. */
export type UseDynamicModalReturn = [RenderModalElementFn, ShowDynamicModalFn, CloseDynamicModalFn, FocusDynamicModalFn, string, boolean];
/** Options for `useDynamicModal`. */
export type UseDynamicModalOptions = {
    rendererId?: string;
    /** Default exclusivity for modals shown by this hook. */
    exclusive?: boolean;
}

/**
 * Hook for dynamic modals where content is rendered from within the modal window.
 *
 * Unlike static modals, the content is provided to `renderModalElement()` and
 * rendered into the modal window using a React portal. Requires a mounted
 * `BaseModalRenderer` so the window ref exists.
 *
 * @param rendererId Optional ID of the `BaseModalRenderer` to use; defaults to the default renderer.
 * @returns `[renderModalElement, showModal, closeModal, focus, id, isForeground]`
 * @example
 * const [render, show, close] = useDynamicModal()
 * return (<>
 *   <button onClick={show}>Open</button>
 *   {render(<div><button onClick={close}>Close</button></div>)}
 * </>)
 */
export default function useDynamicModal({ rendererId, exclusive: hookExclusive = false }: UseDynamicModalOptions = {}): UseDynamicModalReturn {
    const id: string = useId();
    const { pushModal, popModal, focusModal, getModalWindowRef, currentModalId } = useBaseModal({ rendererId });
    const [, setRerender] = useState(0);
    const isForeground = currentModalId === id;

    useEffect(() => {
        setRerender((r) => r + 1);
    }, [currentModalId]);

    const renderModalElement = (el: ReactNode): ReactNode => {
        const modalWindowRef = getModalWindowRef(id);
        if (!modalWindowRef) return null;
        return createPortal(
            el,
            modalWindowRef
        );
    }

    const showModal: ShowDynamicModalFn = (options) => {
        const modalOptions = options && ('exclusive' in options || 'disableEscapeKey' in options)
            ? options
            : undefined;
        const exclusive = modalOptions?.exclusive ?? hookExclusive ?? false;
        return pushModal(id, null, true, {
            exclusive,
            disableEscapeKey: modalOptions?.disableEscapeKey,
        });
    }

    const closeModal = () => {
        return popModal(id);
    }

    const focus = () => {
        return focusModal(id);
    }

    return [renderModalElement, showModal, closeModal, focus, id, isForeground];
}

