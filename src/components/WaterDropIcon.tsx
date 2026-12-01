// Simple water drop used as the Aqua Kart logo
export default function WaterDropIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2.5c-.3 0-.6.1-.8.4C9.3 5.1 5 10.4 5 14.5a7 7 0 0 0 14 0c0-4.1-4.3-9.4-6.2-11.6-.2-.3-.5-.4-.8-.4Z" />
    </svg>
  );
}
