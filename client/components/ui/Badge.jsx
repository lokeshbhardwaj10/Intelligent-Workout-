export default function Badge({ children, className = '' }) {
  return <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold bg-gray-200 text-gray-800 ${className}`}>{children}</span>;
}
