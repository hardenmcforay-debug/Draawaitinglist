"use client";

import { useEffect, useRef, useState } from "react";

const REACH = 92;
const JUMP_COOLDOWN_MS = 220;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function DodgeWaitlistButton({
  href,
  className,
  maxX = 72,
  maxY = 22,
}: {
  href: string;
  className: string;
  maxX?: number;
  maxY?: number;
}) {
  const buttonRef = useRef<HTMLAnchorElement>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const frozenRef = useRef(false);
  const lastJumpRef = useRef(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    function moveTo(next: { x: number; y: number }) {
      offsetRef.current = next;
      setOffset(next);
    }

    function reset() {
      frozenRef.current = false;
      if (offsetRef.current.x !== 0 || offsetRef.current.y !== 0) {
        moveTo({ x: 0, y: 0 });
      }
    }

    function onMouseMove(event: MouseEvent) {
      if (!hoverQuery.matches || frozenRef.current || prefersReducedMotion()) {
        return;
      }

      const button = buttonRef.current;
      if (!button) {
        return;
      }

      const rect = button.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const distance = Math.hypot(dx, dy);
      const hovering =
        event.clientX >= rect.left - 10 &&
        event.clientX <= rect.right + 10 &&
        event.clientY >= rect.top - 10 &&
        event.clientY <= rect.bottom + 10;

      if (!hovering && distance > REACH) {
        if (offsetRef.current.x !== 0 || offsetRef.current.y !== 0) {
          moveTo({ x: 0, y: 0 });
        }
        return;
      }

      if (!hovering) {
        return;
      }

      const now = performance.now();
      if (now - lastJumpRef.current < JUMP_COOLDOWN_MS) {
        return;
      }

      lastJumpRef.current = now;
      const dirX = dx <= 0 ? 1 : -1;
      const dirY = dy <= 0 ? 1 : -1;
      const nextX = clamp(dirX * (maxX - 8), -maxX, maxX);
      const nextY = clamp(offsetRef.current.y + dirY * 10, -maxY, maxY);

      if (nextX === offsetRef.current.x && nextY === offsetRef.current.y) {
        moveTo({
          x: clamp(-dirX * (maxX - 8), -maxX, maxX),
          y: clamp(-dirY * 12, -maxY, maxY),
        });
        return;
      }

      moveTo({ x: nextX, y: nextY });
    }

    function onMouseUp() {
      frozenRef.current = false;
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("touchend", reset);
    window.addEventListener("touchcancel", reset);
    hoverQuery.addEventListener("change", reset);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchend", reset);
      window.removeEventListener("touchcancel", reset);
      hoverQuery.removeEventListener("change", reset);
    };
  }, [maxX, maxY]);

  return (
    <span
      className="waitlist-cta-dodge"
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
    >
      <a
        ref={buttonRef}
        href={href}
        className={className}
        aria-label="Join our waiting list"
        onMouseDown={() => {
          frozenRef.current = true;
        }}
        onClick={() => {
          frozenRef.current = false;
          if (offsetRef.current.x !== 0 || offsetRef.current.y !== 0) {
            offsetRef.current = { x: 0, y: 0 };
            setOffset({ x: 0, y: 0 });
          }
        }}
      >
        <span aria-hidden="true">Join our</span>
        <span aria-hidden="true">waiting list</span>
      </a>
    </span>
  );
}
