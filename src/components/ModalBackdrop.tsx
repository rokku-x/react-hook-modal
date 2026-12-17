import React, { useRef } from "react";
import './ModalBackdrop.css'
import { createPolyfillComponent } from "@/utils/createPolyfillComponent";

export interface ModalBackdropProps extends React.DetailedHTMLProps<React.HTMLAttributes<HTMLDivElement>, HTMLDivElement> { }

function ModalBackdrop({ onClick, className = "", style = {}, children }: ModalBackdropProps) {
    const pressStartedOnBackdrop = useRef(false);
    const pressEndedOnBackdrop = useRef(false);

    const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
        pressStartedOnBackdrop.current = event.target === event.currentTarget;
    };

    const handleMouseUp = (event: React.MouseEvent<HTMLDivElement>) => {
        pressEndedOnBackdrop.current = event.target === event.currentTarget;
    };

    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
        const isBackdropClick = pressStartedOnBackdrop.current && pressEndedOnBackdrop.current;
        pressStartedOnBackdrop.current = false;
        pressEndedOnBackdrop.current = false;
        if (isBackdropClick) onClick?.(event);
    };

    return (
        <div
            className={`hook-modal-backdrop ${className}`}
            style={style}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onClick={handleClick}
        >
            {children}
        </div>
    );
}

export default createPolyfillComponent(ModalBackdrop) as typeof ModalBackdrop;
