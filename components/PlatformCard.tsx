
import React from 'react';
import { PlatformCheck, PlatformStatus } from '../types';
import { Icons } from '../constants';

const PlatformCard: React.FC<{ platform: PlatformCheck }> = ({ platform }) => {
  const getStatusColor = () => {
    switch (platform.status) {
      case PlatformStatus.CHECKED: return 'text-emerald-400';
      case PlatformStatus.NOT_SUPPORTED: return 'text-rose-400';
      case PlatformStatus.RATE_LIMITED: return 'text-amber-400';
      default: return 'text-gray-400';
    }
  };

  const PlatformIcon = Icons.Platforms[platform.name as keyof typeof Icons.Platforms] || (() => null);

  return (
    <div className="flex items-center justify-between p-3 border border-zinc-800 bg-zinc-900 rounded-lg hover:border-[#d4af37] transition-all">
      <div className="flex items-center gap-3">
        <div className="text-[#d4af37] opacity-80">
          <PlatformIcon />
        </div>
        <span className="font-medium text-white">{platform.name}</span>
      </div>
      <div className={`flex items-center gap-2 text-xs uppercase font-bold ${getStatusColor()}`}>
        {platform.status === PlatformStatus.CHECKED ? <Icons.Check /> : <Icons.Warning />}
        <span className="hidden sm:inline">{platform.status.replace('_', ' ')}</span>
      </div>
    </div>
  );
};

export default PlatformCard;
