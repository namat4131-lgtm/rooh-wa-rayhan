import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  columns?: number;
  overscan?: number;
  maxHeight?: number | string;
  className?: string;
  rowClassName?: string;
  getKey?: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => React.ReactNode;
  emptyState?: React.ReactNode;
}

/**
 * Zero-dependency, RTL-safe virtualized list/grid for long Islamic indexes
 * (114 Surahs, 30 Juzs, 60 Hizbs, 604 Mushaf pages, Hadith results).
 * Uses a single GPU-composited viewport window with CSS containment to prevent
 * ghosting / overlapping text during rapid touch fling scrolling.
 */
export function VirtualList<T>({
  items,
  itemHeight,
  columns = 1,
  overscan = 6,
  maxHeight = '62dvh',
  className = '',
  rowClassName = '',
  getKey,
  renderItem,
  emptyState
}: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(440);

  const safeCols = Math.max(1, columns);
  const rowCount = Math.ceil(items.length / safeCols);
  const totalHeight = rowCount * itemHeight;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = el.clientHeight;
      if (h > 0) setViewportHeight(h);
    };
    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, []);

  // Reset scrollTop if list shrinks dramatically (e.g. search filter applied)
  useEffect(() => {
    const el = containerRef.current;
    if (el && el.scrollTop > totalHeight) {
      el.scrollTop = 0;
      setScrollTop(0);
    }
  }, [totalHeight]);

  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const el = containerRef.current;
      if (el) {
        setScrollTop(el.scrollTop);
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const { startRow, endRow } = useMemo(() => {
    const first = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const visibleRows = Math.ceil(viewportHeight / itemHeight) + overscan * 2;
    const last = Math.min(rowCount - 1, first + visibleRows);
    return { startRow: first, endRow: last };
  }, [scrollTop, itemHeight, viewportHeight, overscan, rowCount]);

  if (items.length === 0) {
    return <>{emptyState ?? null}</>;
  }

  const visibleRowIndices: number[] = [];
  for (let r = startRow; r <= endRow; r++) {
    visibleRowIndices.push(r);
  }

  const offsetY = startRow * itemHeight;

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{ maxHeight, contain: 'layout paint', overscrollBehavior: 'contain' }}
      className={`overflow-y-auto relative scroll-smooth-isolated ${className}`}
    >
      <div style={{ height: `${totalHeight}px`, position: 'relative', width: '100%' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: `translate3d(0, ${offsetY}px, 0)`,
            willChange: 'transform'
          }}
        >
          {visibleRowIndices.map((rowIdx) => {
            const baseIndex = rowIdx * safeCols;
            if (safeCols === 1) {
              const item = items[baseIndex];
              if (item === undefined) return null;
              return (
                <div
                  key={getKey ? getKey(item, baseIndex) : baseIndex}
                  style={{ height: `${itemHeight}px`, contain: 'layout style paint' }}
                  className={`box-border ${rowClassName}`}
                >
                  {renderItem(item, baseIndex)}
                </div>
              );
            }

            const rowItems: Array<{ item: T; idx: number }> = [];
            for (let c = 0; c < safeCols; c++) {
              const idx = baseIndex + c;
              if (idx < items.length) {
                rowItems.push({ item: items[idx], idx });
              }
            }
            return (
              <div
                key={`row-${rowIdx}`}
                style={{
                  height: `${itemHeight}px`,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))`,
                  gap: '8px',
                  contain: 'layout style paint'
                }}
                className={`box-border pb-2 ${rowClassName}`}
              >
                {rowItems.map(({ item, idx }) => (
                  <React.Fragment key={getKey ? getKey(item, idx) : idx}>
                    {renderItem(item, idx)}
                  </React.Fragment>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
