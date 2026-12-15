"use client";

import { Children, cloneElement, isValidElement, useCallback, useLayoutEffect, useRef, type ReactElement, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className: string;
  controlsClassName?: string;
  resetKey?: string;
};

export default function Carousel({ children, className, controlsClassName = "carousel-controls", resetKey = "" }: Props) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const track = useRef<HTMLDivElement>(null);
  const active = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragging = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const preventClick = useRef(false);
  const target = useRef<number | null>(null);
  const copies = count > 2 ? 3 : count === 2 ? 5 : 1;
  const middle = count * Math.floor(copies / 2);

  const leftAt = useCallback((index: number) => track.current?.children[index] instanceof HTMLElement
    ? (track.current.children[index] as HTMLElement).offsetLeft : 0, []);

  const nearest = useCallback(() => {
    const element = track.current;
    if (!element) return 0;
    let best = 0;
    let distance = Infinity;
    Array.from(element.children).forEach((_, index) => {
      const difference = Math.abs(leftAt(index) - element.scrollLeft);
      if (difference < distance) { best = index; distance = difference; }
    });
    return best;
  }, [leftAt]);

  const settle = useCallback(() => {
    const element = track.current;
    if (!element || !count || dragging.current) return;
    let index = nearest();
    target.current = null;
    if (copies > 1 && (index < middle || index >= middle + count)) {
      index = middle + ((index % count) + count) % count;
      element.scrollTo({ left: leftAt(index), behavior: "instant" });
    }
    active.current = index;
  }, [count, copies, middle, nearest, leftAt]);

  useLayoutEffect(() => {
    const element = track.current;
    if (!element) return;
    active.current = middle;
    target.current = null;
    element.scrollTo({ left: leftAt(middle), behavior: "instant" });
    const resize = new ResizeObserver(() => {
      target.current = null;
      element.scrollTo({ left: leftAt(active.current), behavior: "instant" });
    });
    resize.observe(element);
    return () => {
      resize.disconnect();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [middle, count, resetKey, leftAt]);

  function move(direction: number) {
    const element = track.current;
    if (!element || count < 2) return;
    const last = element.children.length - 1;
    const index = Math.max(0, Math.min(last, (target.current ?? nearest()) + direction));
    target.current = index;
    element.scrollTo({
      left: leftAt(index),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(settle, 180);
  }

  function endDrag() {
    const element = track.current;
    if (!element || !dragging.current) return;
    const moved = dragging.current.moved;
    dragging.current = null;
    element.classList.remove("is-dragging");
    if (moved) {
      preventClick.current = true;
      element.scrollTo({ left: leftAt(nearest()), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      setTimeout(() => { preventClick.current = false; }, 0);
    }
  }

  return (
    <div className="carousel">
      <div ref={track} className={"carousel-track " + className}
        onScroll={() => {
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(settle, 140);
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          dragging.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
        }}
        onPointerMove={(event) => {
          const drag = dragging.current;
          if (!drag) return;
          const delta = event.clientX - drag.x;
          if (!drag.moved && Math.abs(delta) < 6) return;
          if (!drag.moved) {
            drag.moved = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            event.currentTarget.classList.add("is-dragging");
          }
          event.preventDefault();
          event.currentTarget.scrollLeft = drag.left - delta;
        }}
        onPointerUp={endDrag} onPointerCancel={endDrag} onPointerLeave={() => { if (!dragging.current?.moved) dragging.current = null; }}
        onClickCapture={(event) => {
          if (preventClick.current) { event.preventDefault(); event.stopPropagation(); preventClick.current = false; }
        }}
        onDragStart={(event) => event.preventDefault()}>
        {Array.from({ length: copies }, (_, copy) => slides.map((slide, index) => (
          <div className="carousel-slide" key={copy + "-" + index} aria-hidden={copies > 1 && copy !== Math.floor(copies / 2) ? true : undefined}>
            {copies > 1 && copy !== Math.floor(copies / 2) && isValidElement(slide)
              ? cloneElement(slide as ReactElement<{ tabIndex?: number }>, { tabIndex: -1 })
              : slide}
          </div>
        )))}
      </div>
      {count > 1 && <div className={controlsClassName}>
        <button type="button" aria-label="Предыдущие карточки" onClick={() => move(-1)}>←</button>
        <button type="button" aria-label="Следующие карточки" onClick={() => move(1)}>→</button>
      </div>}
    </div>
  );
}
