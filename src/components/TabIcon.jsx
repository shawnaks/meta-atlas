const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export default function TabIcon({ name, size = 22 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, ...strokeProps };
  switch (name) {
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.6" />
          <path d="M15.6 8.4 13.6 13.6 8.4 15.6 10.4 10.4Z" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.1" fill="var(--icon-dot, #C6F13C)" stroke="none" />
        </svg>
      );
    case 'bollard':
      return (
        <svg {...common}>
          <path d="M12 3.2 8.8 7.4v12.4h6.4V7.4Z" />
          <path d="M8.8 11.3h6.4" />
          <path d="M6.5 19.8h11" />
          <circle cx="12" cy="9.3" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'pole':
      return (
        <svg {...common}>
          <path d="M12 3v18" />
          <path d="M5 7.2h14" />
          <path d="M7.2 7.2 5.8 10.4M16.8 7.2l1.4 3.2M12 7.2 11 10.2" />
          <path d="M15.2 3.2h2.4M15.5 5.6h1.8" />
          <path d="M8 21h8" />
        </svg>
      );
    case 'sign':
      return (
        <svg {...common}>
          <path d="M12 3.5v17" />
          <path d="M12 5h8l-2.2 2.8L20 10.6h-8Z" />
          <path d="M5 13.2h7v5.6H5Z" />
          <path d="M7.2 16h2.6" />
          <path d="M7.5 21h9" />
        </svg>
      );
    case 'road':
      return (
        <svg {...common}>
          <path d="M8.2 3.5h7.6l4 17H4.2Z" />
          <path d="M12 5.6v2.6M12 11.1v2.6M12 16.7v1.7" />
        </svg>
      );
    case 'ground':
      return (
        <svg {...common}>
          <path d="M2.8 19.2 9 9.2l3.4 5.3 2.1-3 6.7 7.7Z" />
          <path d="m7.1 12.4 1.9 1.7 1.8-2.1" />
          <circle cx="17.6" cy="6.6" r="2" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...common}>
          <path d="M4 8.4h3l1.3-2.2h7.4L17 8.4h3v10.2H4Z" />
          <circle cx="12" cy="13.4" r="3.2" />
          <path d="M17.4 11.2h.01" />
        </svg>
      );
    case 'quiz':
      return (
        <svg {...common}>
          <rect x="3.4" y="4" width="7.4" height="6.8" rx="1.2" />
          <rect x="13.2" y="4" width="7.4" height="6.8" rx="1.2" />
          <rect x="3.4" y="13.2" width="7.4" height="6.8" rx="1.2" />
          <path d="m13.4 16.6 1.8 1.8 3.5-3.7" />
          <path d="M5.7 7.4h2.8" />
        </svg>
      );
    case 'plates':
      return (
        <svg {...common}>
          <rect x="3" y="7.4" width="18" height="9.2" rx="1.6" />
          <path d="M6 10.2v3.6M6 10.2h1.4M6 12h1.1M6 13.8h1.4" />
          <path d="M10.4 10.4h2.4M10.4 12h1.6M10.4 13.6h2.6M15.2 10.4h2.6M15.2 13.6h2.6" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="6.6" height="6.6" rx="1.2" />
          <rect x="13.4" y="4" width="6.6" height="6.6" rx="1.2" />
          <rect x="4" y="13.4" width="6.6" height="6.6" rx="1.2" />
          <rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.2" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.6" />
          <path d="M3.4 12h17.2M12 3.4c2.6 2.5 3.8 5.4 3.8 8.6s-1.2 6.1-3.8 8.6c-2.6-2.5-3.8-5.4-3.8-8.6S9.4 5.9 12 3.4Z" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 5.2c2.8-.6 5.4-.2 8 1.4 2.6-1.6 5.2-2 8-1.4v13c-2.8-.6-5.4-.2-8 1.4-2.6-1.6-5.2-2-8-1.4Z" />
          <path d="M12 6.6v13" />
          <path d="M6.6 9c1.2-.1 2.2 0 3.2.4M6.6 12.2c1.2-.1 2.2 0 3.2.4M14.2 9.4c1-.4 2-.5 3.2-.4M14.2 12.6c1-.4 2-.5 3.2-.4" />
        </svg>
      );
    default:
      return null;
  }
}
