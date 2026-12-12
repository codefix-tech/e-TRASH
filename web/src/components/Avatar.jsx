import React, { useState } from 'react';

const PALETTE = [
  ['#059669', '#047857'],
  ['#0284c7', '#0369a1'],
  ['#7c3aed', '#6d28d9'],
  ['#db2777', '#be185d'],
  ['#d97706', '#b45309'],
];

function getInitials(name = 'User') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ET';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getColors(name = 'User') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function Avatar({ src, name = 'User', size = 44, style = {} }) {
  const [errored, setErrored] = useState(false);

  // Skip legacy checkerboard/watermarked placeholder assets and render clean initials instead
  const isLegacyPlaceholder =
    !src || src.includes('/assets/propic.png') || src.includes('/assets/profile.jpg');

  if (isLegacyPlaceholder || errored) {
    const [c1, c2] = getColors(name);
    return (
      <div
        aria-label={name}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: `linear-gradient(135deg, ${c1}, ${c2})`,
          color: '#fff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: Math.max(12, Math.round(size * 0.36)),
          flexShrink: 0,
          userSelect: 'none',
          ...style,
        }}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setErrored(true)}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        flexShrink: 0,
        background: '#e2e8f0',
        ...style,
      }}
    />
  );
}
