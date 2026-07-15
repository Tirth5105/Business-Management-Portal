// A reusable popup box. Both Inventory and Suppliers use this same
// component for their "Add/Edit" forms instead of writing the modal
// styling twice.

const Modal = ({ title, onClose, children }) => {
  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* stopPropagation prevents a click INSIDE the modal from closing it
          (since the click would otherwise bubble up to the overlay above) */}
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
