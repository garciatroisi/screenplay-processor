import { motion, AnimatePresence } from 'framer-motion';
import React, { useState, useRef, useId, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';

import { TOOLTIP_CONFIG } from '../../config/tooltipConfig.ts';

interface TooltipProps {
  /** Content to display in the tooltip */
  content: React.ReactNode;
  /** Element that triggers the tooltip */
  children: React.ReactNode;
  /** Delay before showing the tooltip, in ms. */
  delay?: number;
  /** Additional CSS classes for the trigger wrapper */
  className?: string;
  /** Preferred side for tooltip placement */
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** Disable tooltip (useful for conditional display) */
  disabled?: boolean;
  /** Enable touch support via long-press */
  touchEnabled?: boolean;
}

/**
 * Hover/focus tooltip, portalled to `document.body` so it escapes any clipping ancestor.
 * Flips to the opposite side when the preferred one would land off-screen.
 */
export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  delay = TOOLTIP_CONFIG.DELAY_STANDARD,
  className = '',
  side = 'top',
  disabled = false,
  touchEnabled = false,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [actualSide, setActualSide] = useState(side);
  const triggerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const touchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Generate unique ID for ARIA association
  const tooltipId = useId();

  // Cleanup timeouts on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
    };
  }, []);

  const calculatePosition = useCallback(() => {
    if (!triggerRef.current) return null;

    const rect = triggerRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const padding = 16; // Minimum distance from viewport edge
    const tooltipEstimatedWidth = 200; // Approximate tooltip width
    const tooltipEstimatedHeight = 40; // Approximate tooltip height

    let preferredSide = side;
    let top = 0;
    let left = 0;

    // Edge detection: Check if tooltip would go off-screen and flip if needed
    switch (side) {
      case 'top':
        if (rect.top < tooltipEstimatedHeight + padding) {
          preferredSide = 'bottom';
        }
        break;
      case 'bottom':
        if (rect.bottom + tooltipEstimatedHeight + padding > viewportHeight) {
          preferredSide = 'top';
        }
        break;
      case 'left':
        if (rect.left < tooltipEstimatedWidth + padding) {
          preferredSide = 'right';
        }
        break;
      case 'right':
        if (rect.right + tooltipEstimatedWidth + padding > viewportWidth) {
          preferredSide = 'left';
        }
        break;
    }

    // Calculate final position based on (possibly flipped) side
    switch (preferredSide) {
      case 'top':
        top = rect.top - 8;
        left = rect.left + rect.width / 2;
        break;
      case 'bottom':
        top = rect.bottom + 8;
        left = rect.left + rect.width / 2;
        break;
      case 'left':
        top = rect.top + rect.height / 2;
        left = rect.left - 8;
        break;
      case 'right':
        top = rect.top + rect.height / 2;
        left = rect.right + 8;
        break;
    }

    // Horizontal bounds check for top/bottom placement
    if (preferredSide === 'top' || preferredSide === 'bottom') {
      left = Math.max(padding + tooltipEstimatedWidth / 2, left);
      left = Math.min(viewportWidth - padding - tooltipEstimatedWidth / 2, left);
    }

    return { top, left, preferredSide };
  }, [side]);

  const show = useCallback(() => {
    if (disabled) return;

    timeoutRef.current = setTimeout(() => {
      const pos = calculatePosition();
      if (pos) {
        setPosition({ top: pos.top, left: pos.left });
        setActualSide(pos.preferredSide);
        setIsVisible(true);
      }
    }, delay);
  }, [delay, disabled, calculatePosition]);

  const hide = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
    setIsVisible(false);
  }, []);

  // Touch handlers for mobile long-press
  const handleTouchStart = useCallback(() => {
    if (!touchEnabled || disabled) return;

    touchTimeoutRef.current = setTimeout(() => {
      const pos = calculatePosition();
      if (pos) {
        setPosition({ top: pos.top, left: pos.left });
        setActualSide(pos.preferredSide);
        setIsVisible(true);
      }
    }, TOOLTIP_CONFIG.TOUCH_LONG_PRESS);
  }, [touchEnabled, disabled, calculatePosition]);

  const handleTouchEnd = useCallback(() => {
    if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
    // Brief delay before hiding to allow reading — store in ref for cleanup
    touchTimeoutRef.current = setTimeout(() => setIsVisible(false), 1500);
  }, []);

  const getTransformClass = () => {
    switch (actualSide) {
      case 'top':
        return 'translate-x-[-50%] -translate-y-full';
      case 'bottom':
        return 'translate-x-[-50%] translate-y-0';
      case 'left':
        return '-translate-x-full translate-y-[-50%]';
      case 'right':
        return 'translate-x-0 translate-y-[-50%]';
      default:
        return 'translate-x-[-50%] -translate-y-full';
    }
  };

  return (
    <div
      ref={triggerRef}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onTouchStart={touchEnabled ? handleTouchStart : undefined}
      onTouchEnd={touchEnabled ? handleTouchEnd : undefined}
      className={`inline-block ${className}`}
      aria-describedby={isVisible ? tooltipId : undefined}
    >
      {children}
      {createPortal(
        <AnimatePresence>
          {isVisible && (
            <motion.div
              id={tooltipId}
              role="tooltip"
              aria-hidden={!isVisible}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: TOOLTIP_CONFIG.EXIT_DURATION / 1000, ease: 'easeOut' }}
              style={{
                position: 'fixed',
                top: position.top,
                left: position.left,
                zIndex: 9999,
                pointerEvents: 'none',
              }}
              className={getTransformClass()}
            >
              <div className="max-w-xs rounded-md border border-main-border bg-surface-1 px-3 py-2 text-left text-sm text-main-text leading-relaxed shadow-xl">
                {content}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
};
