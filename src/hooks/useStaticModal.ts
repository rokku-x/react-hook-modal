'use client'

import { useId } from "react";
import useBaseModal, { AcceptableElement, RenderMode } from "@/hooks/useBaseModal";
import { randomId } from "@/utils/utils";
import type { ModalOptions } from "@/types/modal";
export { RenderMode };
export type { AcceptableElement, ModalEntry, ModalOptions } from '../types/modal'

interface ShowModalFnOverLoad {
    (el?: AcceptableElement, stack?: boolean, options?: ModalOptions): string,
    (el?: AcceptableElement, id?: string, options?: ModalOptions): string
}

interface CloseModalFnOverLoad {
    (customId?: string): boolean,
    (): boolean,
}
/** Function returned by `useStaticModal` to show a modal. */
export type ShowModalFn = ShowModalFnOverLoad;
/** Function returned by `useStaticModal` to close a modal. */
export type CloseModalFn = CloseModalFnOverLoad;
/** Function returned by `useStaticModal` to focus this modal to foreground. */
export type FocusStaticModalFn = (customId?: string) => boolean;
/** Function returned by `useStaticModal` to update modal content. */
export type UpdateModalContentFn = (newContent: AcceptableElement, customId?: string) => boolean;
/** Tuple returned by `useStaticModal`. */
export type UseStaticModalReturn = [ShowModalFn, CloseModalFn, FocusStaticModalFn, UpdateModalContentFn, string];
/** Options for `useStaticModal`. */
export type UseStaticModalOptions = {
    element?: AcceptableElement;
    rendererId?: string;
    /** Default exclusivity for modals shown by this hook. */
    exclusive?: boolean;
}
/**
 * Hook for displaying static modal content.
 *
 * Static modals render content provided at open time (or via the hook parameter).
 *
 * @param element Optional default content to use when calling `showModal()` without arguments.
 * @param rendererId Optional ID of the `BaseModalRenderer` to use; defaults to the default renderer.
 * @returns `[showModal, closeModal, focus, updateModalContent, id]`
 * @example
 * const [show, close, focus, updateModalContent, id] = useStaticModal()
 * <button onClick={() => show(<div>Hi</div>)}>Open</button>
 */
export default function useStaticModal({ element, rendererId, exclusive: hookExclusive = false }: UseStaticModalOptions = {}): UseStaticModalReturn {
    const id: string = useId();
    const { pushModal, popModal, updateModal, focusModal } = useBaseModal({ rendererId });

    const showModal: ShowModalFn = (el?: AcceptableElement, sId: boolean | string = id, options?: ModalOptions) => {
        let instanceId = typeof sId === "string" ? sId : sId === true ? randomId(4) : id;
        const exclusive = options?.exclusive ?? hookExclusive ?? false;
        pushModal(instanceId, el !== undefined ? el : element, false, { ...options, exclusive });
        return instanceId;
    }

    const closeModal: CloseModalFn = (instanceId: string = id) => {
        instanceId = typeof instanceId === "string" ? instanceId : id;
        return popModal(instanceId);
    }

    const updateModalContent = (newContent: AcceptableElement, customId: string = id) => {
        return updateModal(customId, newContent);
    }

    const focus: FocusStaticModalFn = (customId: string = id) => {
        return focusModal(customId);
    }

    return [showModal, closeModal, focus, updateModalContent, id];
}