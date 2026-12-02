// Set curado local de íconos vectoriales y colores por servicio / categoría (§12 y §15.3)

export function detectarCategoria(servicio = '', tipoFront = 1) {
  const s = (servicio || '').toUpperCase();

  if (s.includes('CFE') || s.includes('LUZ') || s.includes('ELECTR')) {
    return { tipo: 'energia', bg: '#DCFCE7', fg: '#15803D', label: 'Energía' };
  }
  if (s.includes('AGUA') || s.includes('SACMEX') || s.includes('SIAPA') || s.includes('AYD')) {
    return { tipo: 'agua', bg: '#E0F2FE', fg: '#0369A1', label: 'Agua' };
  }
  if (s.includes('GAS') || s.includes('NATURGY')) {
    return { tipo: 'gas', bg: '#FFEDD5', fg: '#C2410C', label: 'Gas' };
  }
  if (
    s.includes('NETFLIX') ||
    s.includes('SPOTIFY') ||
    s.includes('DISNEY') ||
    s.includes('HBO') ||
    s.includes('PRIME') ||
    s.includes('CINE') ||
    s.includes('XBOX') ||
    s.includes('PLAYSTATION') ||
    s.includes('NINTENDO') ||
    s.includes('STEAM') ||
    s.includes('ROBLOX') ||
    s.includes('FREE FIRE')
  ) {
    return { tipo: 'entretenimiento', bg: '#FCE7F3', fg: '#BE185D', label: 'Entretenimiento' };
  }
  if (
    s.includes('TOTALPLAY') ||
    s.includes('IZZI') ||
    s.includes('TELMEX') ||
    s.includes('MEGACABLE') ||
    s.includes('SKY') ||
    s.includes('DISH') ||
    s.includes('INTERNET')
  ) {
    return { tipo: 'internet', bg: '#EDE9FE', fg: '#6D28D9', label: 'Internet y TV' };
  }
  if (s.includes('PASE') || s.includes('TELEPEAJE') || s.includes('TAG') || s.includes('VIAPASS')) {
    return { tipo: 'peaje', bg: '#FEF3C7', fg: '#B45309', label: 'Telepeaje' };
  }
  if (
    tipoFront === 1 ||
    s.includes('TELCEL') ||
    s.includes('MOVISTAR') ||
    s.includes('AT&T') ||
    s.includes('ATT') ||
    s.includes('UNEFON') ||
    s.includes('BAIT') ||
    s.includes('ABIB') ||
    s.includes('VIRGIN')
  ) {
    return { tipo: 'movil', bg: '#E0E7FF', fg: '#4338CA', label: 'Telefonía Móvil' };
  }
  return { tipo: 'servicio', bg: '#E6F0FA', fg: '#1D4ED8', label: 'Pago de Servicio' };
}

export default function ServiceIcon({ servicio = '', tipoFront = 1, size = 'md' }) {
  const cat = detectarCategoria(servicio, tipoFront);
  const dim = size === 'lg' ? 68 : size === 'sm' ? 36 : 48;
  const iconSize = size === 'lg' ? 34 : size === 'sm' ? 18 : 24;

  return (
    <div
      className="service-icon-box"
      style={{
        width: `${dim}px`,
        height: `${dim}px`,
        borderRadius: size === 'lg' ? '18px' : '14px',
        backgroundColor: cat.bg,
        color: cat.fg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
      title={`${servicio || cat.label}`}
      aria-hidden="true"
    >
      {cat.tipo === 'movil' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
          <line x1="12" y1="18" x2="12.01" y2="18" />
        </svg>
      )}
      {cat.tipo === 'energia' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      )}
      {cat.tipo === 'agua' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
      )}
      {cat.tipo === 'gas' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      )}
      {cat.tipo === 'entretenimiento' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
          <polyline points="17 2 12 7 7 2" />
        </svg>
      )}
      {cat.tipo === 'internet' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.55a11 11 0 0 1 14.08 0" />
          <path d="M1.42 9a16 16 0 0 1 21.16 0" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </svg>
      )}
      {cat.tipo === 'peaje' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2" />
          <circle cx="6.5" cy="16.5" r="2.5" />
          <circle cx="16.5" cy="16.5" r="2.5" />
        </svg>
      )}
      {cat.tipo === 'servicio' && (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      )}
    </div>
  );
}
