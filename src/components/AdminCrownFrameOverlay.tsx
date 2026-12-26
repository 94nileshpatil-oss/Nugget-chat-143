import React from 'react';
const adminCrystalCrownFrameImg = '/assets/admin_seat_crown_frame.png';

interface AdminCrownFrameOverlayProps {
  className?: string;
  fitBox?: boolean;
}

export const AdminCrownFrameOverlay: React.FC<AdminCrownFrameOverlayProps> = ({
  className = '',
  fitBox = false,
}) => {
  return (
    <div
      style={
        fitBox
          ? {
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 2,
            }
          : undefined
      }
      className={
        fitBox
          ? `select-none flex items-center justify-center ${className}`
          : `absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[161%] h-[161%] pointer-events-none z-20 select-none flex items-center justify-center ${className}`
      }
    >
      <img
        src={adminCrystalCrownFrameImg}
        alt="Admin Royal Crystal Crown Frame"
        style={
          fitBox
            ? {
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                pointerEvents: 'none',
              }
            : undefined
        }
        className={
          fitBox
            ? 'drop-shadow-[0_4px_10px_rgba(192,132,252,0.5)]'
            : 'w-full h-full object-contain filter drop-shadow-[0_4px_12px_rgba(192,132,252,0.55)]'
        }
      />
    </div>
  );
};
