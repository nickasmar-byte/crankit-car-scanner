import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';

interface ScrollablePillRowProps {
  children: React.ReactNode;
  wrapperClassName?: string;
  scrollClassName: string;
  ariaLabel?: string;
}

/**
 * Horizontal pill scroller with dynamic edge-fade masking and a subtle
 * right-edge chevron cue whenever additional items lie off-screen.
 */
export const ScrollablePillRow: React.FC<ScrollablePillRowProps> = ({
  children,
  wrapperClassName = '',
  scrollClassName,
  ariaLabel,
}) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScroll - el.scrollLeft > 6);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;

    const handleScroll = () => updateScrollState();
    el.addEventListener('scroll', handleScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
    }
    window.addEventListener('resize', updateScrollState);

    return () => {
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', updateScrollState);
      ro?.disconnect();
    };
  }, [updateScrollState, children]);

  const scrollNudgeRight = () => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: 130, behavior: 'smooth' });
  };

  const fadeClass =
    canScrollLeft && canScrollRight
      ? 'scroll-fade-both'
      : canScrollRight
      ? 'scroll-fade-right'
      : canScrollLeft
      ? 'scroll-fade-left'
      : '';

  return (
    <div className={`scrollable-pill-wrap ${wrapperClassName}`.trim()}>
      <div
        ref={scrollerRef}
        className={`${scrollClassName} ${fadeClass}`.trim()}
        aria-label={ariaLabel}
      >
        {children}
      </div>

      {canScrollRight && (
        <button
          type="button"
          className="scroll-hint-chevron"
          onClick={scrollNudgeRight}
          aria-label="Scroll more options"
          title="More options"
        >
          <ChevronRight size={13} />
        </button>
      )}
    </div>
  );
};
