export default function Modal({ children, isOpen, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-white rounded p-4 shadow-lg">
        <button onClick={onClose} className="text-sm text-gray-500 mb-2">Close</button>
        {children}
      </div>
    </div>
  );
}
