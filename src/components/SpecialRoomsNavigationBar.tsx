import React from 'react';
import { Radio, MessageSquare, ShoppingBag, User as UserIcon } from 'lucide-react';
import { playSound } from '../lib/sounds';

interface SpecialRoomsNavigationBarProps {
  activePage: 'stage' | 'dms' | 'store' | 'profile';
  onNavigate: (page: string) => void;
  unreadDMCount?: number;
}

export const SpecialRoomsNavigationBar: React.FC<SpecialRoomsNavigationBarProps> = ({
  activePage,
  onNavigate,
  unreadDMCount = 0,
}) => {
  const tabs = [
    { key: 'stage', label: 'Rooms', icon: Radio },
    { key: 'dms', label: 'Messages', icon: MessageSquare, badge: unreadDMCount },
    { key: 'store', label: 'Store', icon: ShoppingBag },
    { key: 'profile', label: 'Me', icon: UserIcon },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#120826]/95 border-t border-[#261645] backdrop-blur-md flex items-center justify-around px-2 select-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activePage === tab.key;

        return (
          <button
            key={tab.key}
            onClick={() => {
              playSound('click');
              onNavigate(tab.key);
            }}
            className={`flex-1 py-1 flex flex-col items-center justify-center relative transition-all active:scale-95 ${
              isActive ? 'text-[#ff5da2] font-bold' : 'text-[#8a7aa8] hover:text-white'
            }`}
          >
            <div className="relative">
              <Icon className={`w-5 h-5 ${isActive ? 'scale-110 drop-shadow-[0_0_8px_rgba(255,93,162,0.8)]' : ''}`} />
              {tab.badge && tab.badge > 0 ? (
                <span className="absolute -top-1.5 -right-2 px-1 py-0.2 rounded-full bg-pink-600 text-[9px] font-bold text-white font-mono">
                  {tab.badge}
                </span>
              ) : null}
            </div>
            <span className="text-[10px] mt-0.5">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
