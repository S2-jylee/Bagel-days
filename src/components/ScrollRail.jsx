import { useEffect, useRef, useState } from "react";

const Chevron = ({ dir }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points={dir === "prev" ? "15 6 9 12 15 18" : "9 6 15 12 9 18"} />
  </svg>
);

// A one-line horizontal scroller with edge arrows that only appear when
// there's more to scroll that way (start: right arrow only, middle: both,
// end: left arrow only). Touch swipe is native; a mouse can drag it too.
// Above 600px the wrapper is display:contents and the arrows are hidden
// (see .scroll-rail in styles.css), so the scroller lays out exactly as
// it did before on desktop/tablet.
export default function ScrollRail({ as: Tag = "div", className = "", scrollerClassName = "", label = "items", children, ...rest }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const drag = useRef({ down: false, moved: false, x: 0, left: 0 });

  useEffect(() => {
    const box = ref.current;
    if (!box) return undefined;
    const sync = () => {
      const start = box.scrollLeft <= 4;
      const end = box.scrollLeft + box.clientWidth >= box.scrollWidth - 4;
      setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    sync();
    box.addEventListener("scroll", sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(box);
    for (const el of box.children) ro.observe(el);

    const move = (e) => {
      const d = drag.current;
      if (!d.down) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 4) d.moved = true;
      if (d.moved) box.scrollLeft = d.left - dx;
    };
    const up = () => { drag.current.down = false; box.classList.remove("is-dragging"); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      box.removeEventListener("scroll", sync);
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [children]);

  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse") return;
    const box = ref.current;
    drag.current = { down: true, moved: false, x: e.clientX, left: box.scrollLeft };
    box.classList.add("is-dragging");
  };
  // A drag shouldn't also count as a click on whichever chip it started on.
  const onClickCapture = (e) => {
    if (drag.current.moved) {
      e.stopPropagation();
      e.preventDefault();
      drag.current.moved = false;
    }
  };
  const nudge = (dir) => {
    const box = ref.current;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    box.scrollBy({ left: dir * box.clientWidth * 0.7, behavior: still ? "auto" : "smooth" });
  };

  return (
    <div className={`scroll-rail ${className}`}>
      <button type="button" className="scroll-rail-arrow prev" aria-label={`Previous ${label}`} hidden={edge.start} onClick={() => nudge(-1)} tabIndex={-1}>
        <span><Chevron dir="prev" /></span>
      </button>
      <Tag
        ref={ref}
        className={scrollerClassName}
        onPointerDown={onPointerDown}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
        {...rest}
      >
        {children}
      </Tag>
      <button type="button" className="scroll-rail-arrow next" aria-label={`More ${label}`} hidden={edge.end} onClick={() => nudge(1)} tabIndex={-1}>
        <span><Chevron dir="next" /></span>
      </button>
    </div>
  );
}
