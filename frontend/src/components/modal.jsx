import { useEffect, useRef } from "react";

// Native <dialog> traps focus and supports the Esc key
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog ref={ref} className="modal" aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="modal-head">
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
