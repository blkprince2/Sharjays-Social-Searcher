
import React from 'react';
import { SocialResult, MatchType } from '../types';
import { Icons, COLORS } from '../constants';

const ResultCard: React.FC<{ result: SocialResult }> = ({ result }) => {
  const isStrong = result.matchType === MatchType.STRONG;
  const borderColor = isStrong ? 'border-emerald-500/50' : 'border-rose-500/50';
  const shadowColor = isStrong ? 'shadow-emerald-500/10' : 'shadow-rose-500/10';
  const labelColor = isStrong ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white';

  const PlatformIcon = Icons.Platforms[result.platform as keyof typeof Icons.Platforms] || (() => null);

  return (
    <div className={`group relative bg-zinc-900 border-l-4 ${borderColor} ${shadowColor} shadow-lg rounded-r-lg transition-all hover:-translate-y-1 hover:shadow-xl overflow-hidden`}>
      {/* Profile Image Preview if available */}
      {result.imageUrl && (
        <div className="h-40 w-full overflow-hidden relative">
          <img 
            src={result.imageUrl} 
            alt={`Matched profile on ${result.platform}`}
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent"></div>
          <div className="absolute top-2 right-2">
            <div className="bg-black/60 backdrop-blur-md p-1.5 rounded-lg border border-[#d4af37]/30">
              <PlatformIcon />
            </div>
          </div>
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-start gap-3">
            {!result.imageUrl && (
              <div className="mt-1 p-2 bg-black border border-zinc-800 rounded-lg text-[#d4af37]">
                <PlatformIcon />
              </div>
            )}
            <div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${labelColor}`}>
                {isStrong ? 'Strong Match' : 'Similar Suggestion'}
              </span>
              <h3 className="text-lg font-bold mt-1 text-white">{result.platform}</h3>
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-mono font-bold text-[#d4af37]">{result.confidence}%</span>
            <div className="text-[10px] uppercase opacity-50">Confidence</div>
          </div>
        </div>
        
        <div className="mb-4">
          <p className="text-zinc-400 text-sm">Handle: <span className="text-white font-mono">@{result.username}</span></p>
          <p className="text-xs text-zinc-500 italic mt-1">{result.reason}</p>
        </div>

        <a 
          href={result.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2 bg-black border border-zinc-800 rounded text-sm hover:border-[#d4af37] hover:text-[#d4af37] transition-all font-bold uppercase tracking-widest group-hover:bg-[#d4af37]/5"
        >
          <span>Investigate Profile</span>
          <Icons.External />
        </a>
      </div>
    </div>
  );
};

export default ResultCard;
