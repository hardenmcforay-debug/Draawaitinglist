"use client";

import { useEffect, useRef, type ReactNode } from "react";

type DocRect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

function sectionRect(column: HTMLElement): DOMRect | null {
  const head = column.querySelector<HTMLElement>(".showcase-head");
  const copy = column.querySelector<HTMLElement>(".showcase-copy");
  const phone = column.querySelector<HTMLElement>(".showcase-phone");
  if (!head || !copy || !phone) {
    return null;
  }

  const headRect = head.getBoundingClientRect();
  const copyRect = copy.getBoundingClientRect();
  const phoneRect = phone.getBoundingClientRect();
  const left = Math.min(headRect.left, copyRect.left, phoneRect.left);
  const right = Math.max(headRect.right, copyRect.right, phoneRect.right);
  const top = Math.min(headRect.top, copyRect.top);
  const bottom = phoneRect.bottom;
  return new DOMRect(left, top, right - left, bottom - top);
}

function toDocRect(rect: DOMRect): DocRect {
  return {
    left: rect.left + window.scrollX,
    right: rect.right + window.scrollX,
    top: rect.top + window.scrollY,
    bottom: rect.bottom + window.scrollY,
  };
}

function hits(rect: DocRect, x: number, y: number, pad: number) {
  const left = rect.left - window.scrollX - pad;
  const right = rect.right - window.scrollX + pad;
  const top = rect.top - window.scrollY - pad;
  const bottom = rect.bottom - window.scrollY + pad;
  return x >= left && x <= right && y >= top && y <= bottom;
}

function liveHitsRect(rect: DOMRect, x: number, y: number, pad: number) {
  return (
    x >= rect.left - pad &&
    x <= rect.right + pad &&
    y >= rect.top - pad &&
    y <= rect.bottom + pad
  );
}

export function ShowcaseStandout({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = ref.current;
    if (!grid) {
      return;
    }

    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const idleRects = new Map<HTMLElement, DocRect[]>();
    let active: HTMLElement | null = null;
    let clicked: HTMLElement | null = null;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let hasPointer = false;

    const columns = () =>
      [...grid.querySelectorAll<HTMLElement>(":scope > .showcase-column")];

    const captureIdle = () => {
      if (active) {
        return;
      }
      idleRects.clear();
      for (const column of columns()) {
        const rect = sectionRect(column);
        idleRects.set(column, rect ? [toDocRect(rect)] : []);
      }
    };

    const setClicked = (column: HTMLElement | null) => {
      if (clicked === column) {
        return;
      }
      clicked?.classList.remove("is-clicked");
      clicked = column;
      clicked?.classList.add("is-clicked");
    };

    const setActive = (column: HTMLElement | null) => {
      if (active === column) {
        return;
      }
      active?.classList.remove("is-active");
      active = column;
      active?.classList.add("is-active");
      grid.classList.toggle("has-active", Boolean(active));
      if (clicked && clicked !== active) {
        setClicked(null);
      }
      if (!active) {
        window.setTimeout(captureIdle, 240);
      }
    };

    const columnAt = (x: number, y: number) => {
      if (active) {
        const idle = idleRects.get(active) ?? [];
        const live = sectionRect(active);
        const stillOnActive =
          idle.some((rect) => hits(rect, x, y, 4)) ||
          (live ? liveHitsRect(live, x, y, 4) : false);
        if (stillOnActive) {
          return active;
        }
      }

      for (const column of columns()) {
        const idle = idleRects.get(column);
        if (idle?.some((rect) => hits(rect, x, y, 0))) {
          return column;
        }
      }
      return null;
    };

    const rememberPointer = (x: number, y: number) => {
      pointerX = x;
      pointerY = y;
      hasPointer = true;
    };

    const syncActiveFromPointer = () => {
      if (!hoverQuery.matches || !hasPointer) {
        return;
      }
      if (!active) {
        captureIdle();
      }
      setActive(columnAt(pointerX, pointerY));
    };

    const onPointerMove = (event: PointerEvent) => {
      rememberPointer(event.clientX, event.clientY);
      syncActiveFromPointer();
    };

    const onWheel = (event: WheelEvent) => {
      rememberPointer(event.clientX, event.clientY);
    };

    const onPointerLeave = () => {
      hasPointer = false;
      setClicked(null);
      setActive(null);
    };

    const onClick = (event: MouseEvent) => {
      rememberPointer(event.clientX, event.clientY);
      if (!active) {
        captureIdle();
      }
      const column = columnAt(event.clientX, event.clientY);
      if (!column) {
        setClicked(null);
        return;
      }
      setActive(column);
      setClicked(column);
    };

    const onLayoutChange = () => {
      if (frame) {
        return;
      }
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        captureIdle();
        syncActiveFromPointer();
      });
    };

    captureIdle();
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("wheel", onWheel, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    grid.addEventListener("click", onClick);
    window.addEventListener("resize", onLayoutChange);
    window.addEventListener("scroll", onLayoutChange, true);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("wheel", onWheel);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      grid.removeEventListener("click", onClick);
      setClicked(null);
      window.removeEventListener("resize", onLayoutChange);
      window.removeEventListener("scroll", onLayoutChange, true);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      setActive(null);
    };
  }, []);

  return (
    <div ref={ref} className="showcase-grid">
      {children}
    </div>
  );
}
