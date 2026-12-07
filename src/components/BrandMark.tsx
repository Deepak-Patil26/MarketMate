export function BrandMark({
  className = 'w-6 h-6',
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="25"
        height="25"
        rx="6.5"
        fill={inverted ? '#315BDB' : '#171717'}
      />
      <path
        d="M7.5 19.5V8.5L14 14.5L20.5 8.5V19.5"
        stroke="#F5F2EB"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20.5" cy="8.5" r="2" fill={inverted ? '#DCD7F5' : '#315BDB'} />
    </svg>
  );
}
