import React, { type ReactNode } from 'react';
import { clsx } from 'clsx';

interface CardProps {
    children: ReactNode;
    className?: string;
    hover?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className, hover = false }) => {
    return (
        <div
            className={clsx(
                'card p-6',
                hover && 'hover:shadow-xl hover:scale-[1.02] transition-all duration-300 cursor-pointer',
                className
            )}
        >
            {children}
        </div>
    );
};
