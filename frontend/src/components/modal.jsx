import { useEffect, useRef, useState } from "react";

// Native <dialog> traps focus and supports the Esc key
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const drag = useRef(null); // set only while dragging
  const [pos, setPos] = useState({ x: 0, y: 0 }); // offset from the centre

  function startDrag(e) {
    if (e.button !== 0 || e.target.closest("button")) return;
    const box = ref.current.getBoundingClientRect();
    drag.current = {
      startX: e.clientX, startY: e.clientY, from: pos,
      // How far it can move before leaving the screen
      minX: -box.left, maxX: window.innerWidth - box.right,
      minY: -box.top, maxY: window.innerHeight - box.bottom,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onDrag(e) {
    const d = drag.current;
    if (!d) return;
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    setPos({
      x: d.from.x + clamp(e.clientX - d.startX, d.minX, d.maxX),
      y: d.from.y + clamp(e.clientY - d.startY, d.minY, d.maxY),
    });
  }

  const stopDrag = () => { drag.current = null; };

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog ref={ref} className="modal" aria-label={title}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
      onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="modal-head" onPointerDown={startDrag} onPointerMove={onDrag}
        onPointerUp={stopDrag} onPointerCancel={stopDrag}>
        <h2>{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <i className="bi bi-x-lg" />
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  );
}

export const Details = ({ items }) => (
  <dl className="details">
    {items.map(([label, value]) => (
      <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>
    ))}
  </dl>
);