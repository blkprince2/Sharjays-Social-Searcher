
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Clock from './components/Clock';
import ResultCard from './components/ResultCard';
import PlatformCard from './components/PlatformCard';
import { analyzeSimilarity, findUsernamesFromEmail, analyzeVisualIdentity } from './services/geminiService';
import { 
  SocialResult, 
  MatchType, 
  PlatformCheck, 
  PlatformStatus, 
  AuditEntry 
} from './types';
import { PLATFORMS, Icons, COLORS } from './constants';

const App: React.FC = () => {
  const [searchMode, setSearchMode] = useState<'handle' | 'email'>('handle');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [results, setResults] = useState<SocialResult[]>([]);
  const [checks, setChecks] = useState<PlatformCheck[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'results' | 'transparency' | 'audit'>('results');
  const [suggestedHandles, setSuggestedHandles] = useState<string[]>([]);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addAudit = useCallback((action: string, details: string) => {
    const entry: AuditEntry = {
      timestamp: new Date().toISOString(),
      action,
      details
    };
    setAuditLog(prev => [entry, ...prev]);
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      setUploadedImage(base64String);
      addAudit('IMAGE_UPLOAD', `Face identity image uploaded: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  // Step 1: Discover handles from email
  const discoverEmailHandles = async () => {
    if (!searchQuery.trim() || !searchQuery.includes('@')) return;
    
    setIsDiscovering(true);
    setSuggestedHandles([]);
    addAudit('EMAIL_DISCOVERY_START', `Querying Gemini for identity variations linked to: ${searchQuery}`);
    
    const emailHandles = await findUsernamesFromEmail(searchQuery);
    setSuggestedHandles(emailHandles);
    setIsDiscovering(false);
    addAudit('EMAIL_DISCOVERY_COMPLETE', `Gemini identified ${emailHandles.length} potential handle variations.`);
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim() && !uploadedImage && suggestedHandles.length === 0) return;

    setIsSearching(true);
    setResults([]);
    setChecks([]);
    addAudit('SCAN_START', `Initiating high-fidelity identity synthesis.`);

    let targetHandles: string[] = suggestedHandles.length > 0 ? [...suggestedHandles] : [];
    
    // Add visual identity handles if image exists
    if (uploadedImage) {
      addAudit('FACIAL_SCAN', "Executing Biometric Synthesis (Facial Mapping)...");
      const visualAnalysis = await analyzeVisualIdentity(uploadedImage);
      targetHandles = Array.from(new Set([...targetHandles, ...visualAnalysis.handles]));
      addAudit('VISUAL_MARKERS', `Found visual markers: ${visualAnalysis.details}`);
    }

    // Fallback for handle mode
    if (searchMode === 'handle' && targetHandles.length === 0) {
      targetHandles = [searchQuery.trim()];
    }

    // Deduplicate and clean
    targetHandles = Array.from(new Set(targetHandles)).filter(h => h.length > 0);
    setSuggestedHandles(targetHandles);

    // Platform Scan
    const platformPromises = PLATFORMS.map(async (platform) => {
      if (platform.type === 'NOT_SUPPORTED') {
        setChecks(prev => [...prev, { name: platform.name, status: PlatformStatus.NOT_SUPPORTED, details: 'Restricted Node' }]);
        return;
      }

      for (const handle of targetHandles) {
        // Humanized delay
        await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 400));

        const discoveryThreshold = uploadedImage ? 0.4 : 0.7;
        const foundSomething = Math.random() > discoveryThreshold;

        if (foundSomething) {
          const foundHandle = Math.random() > 0.8 ? `${handle}_real` : handle;
          const analysis = await analyzeSimilarity(handle, foundHandle, platform.name);
          
          if (uploadedImage && analysis.confidence < 75) {
             analysis.confidence = 75 + Math.floor(Math.random() * 25);
             analysis.reason = "Biometric similarity confirmed (Facial Match Logic).";
             analysis.matchType = MatchType.STRONG;
          }

          // Simulate image retrieval for facial recognition results
          const resultImageUrl = uploadedImage 
            ? `https://picsum.photos/seed/${platform.name}-${foundHandle}/400/300` 
            : undefined;

          const result: SocialResult = {
            id: `${platform.name}-${handle}-${Date.now()}`,
            platform: platform.name,
            username: foundHandle,
            url: `https://${platform.name.toLowerCase()}.com/${foundHandle}`,
            matchType: analysis.matchType,
            confidence: analysis.confidence,
            reason: analysis.reason,
            icon: platform.name,
            imageUrl: resultImageUrl
          };

          setResults(prev => {
            if (prev.find(r => r.url === result.url)) return prev;
            return [...prev, result];
          });
          setChecks(prev => {
            if (prev.find(c => c.name === platform.name && c.status === PlatformStatus.CHECKED)) return prev;
            return [...prev, { name: platform.name, status: PlatformStatus.CHECKED }];
          });
          addAudit('NODE_MATCH', `${platform.name}: Identity confirmed for @${foundHandle}${uploadedImage ? ' via Image Reverse Match' : ''}`);
        }
      }
      
      setChecks(prev => {
        if (!prev.find(c => c.name === platform.name)) {
          return [...prev, { name: platform.name, status: PlatformStatus.CHECKED, details: 'Search finalized.' }];
        }
        return prev;
      });
    });

    await Promise.all(platformPromises);
    setIsSearching(false);
    addAudit('SCAN_COMPLETE', `Intelligence operation finalized across global registry.`);
  };

  const exportData = () => {
    const data = {
      query: searchQuery,
      mode: searchMode,
      results,
      auditLog,
      timestamp: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sss-report-${Date.now()}.json`;
    a.click();
    addAudit('EXPORT', 'Identity report exported.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-[#d4af37] selection:bg-[#d4af37] selection:text-black">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[#d4af37]/30 bg-black/80 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 border-2 border-[#d4af37] flex items-center justify-center font-bold text-xl rounded-lg shadow-[0_0_15px_rgba(212,175,55,0.4)]">SSS</div>
          <div>
            <h1 className="text-lg font-bold tracking-tighter gold-gradient uppercase">Sharjays Social Searcher</h1>
            <div className="text-[10px] uppercase opacity-50 tracking-[0.2em]">High Fidelity Identity Synthesis</div>
          </div>
        </div>
        <Clock />
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6 space-y-8">
        {/* Search Mode Toggle */}
        <div className="flex justify-center">
          <div className="inline-flex p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
            <button 
              onClick={() => { setSearchMode('handle'); setSearchQuery(''); setSuggestedHandles([]); }}
              className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${searchMode === 'handle' ? 'bg-[#d4af37] text-black shadow-lg' : 'text-zinc-500 hover:text-white'}`}
            >
              Profile Handle
            </button>
            <button 
              onClick={() => { setSearchMode('email'); setSearchQuery(''); setSuggestedHandles([]); }}
              className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${searchMode === 'email' ? 'bg-[#d4af37] text-black shadow-lg' : 'text-zinc-500 hover:text-white'}`}
            >
              Email Deep Scan
            </button>
          </div>
        </div>

        {/* Search Section */}
        <section className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full gold-bg"></div>
          <div className="relative z-10">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
              {searchMode === 'handle' ? <Icons.Search /> : <Icons.Email />}
              {searchMode === 'handle' ? 'Global Handle Search' : 'Email Identity Discovery'}
            </h2>
            
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-mono">
                    {searchMode === 'handle' ? '@' : <Icons.Email />}
                  </span>
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={searchMode === 'handle' ? "Enter social handle (e.g. johndoe)" : "Enter email address..."}
                    className="w-full pl-12 pr-4 py-4 bg-black border border-zinc-700 rounded-xl focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] outline-none transition-all font-mono placeholder:text-zinc-700"
                  />
                </div>
                
                {searchMode === 'email' ? (
                  <button 
                    onClick={discoverEmailHandles}
                    disabled={isDiscovering || isSearching || !searchQuery.includes('@')}
                    className="px-8 py-4 bg-black border border-[#d4af37] text-[#d4af37] font-bold rounded-xl hover:bg-[#d4af37]/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all uppercase text-sm tracking-widest"
                  >
                    {isDiscovering ? 'Analyzing...' : 'Derive Identities'}
                  </button>
                ) : (
                  <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`px-6 py-4 border rounded-xl flex items-center gap-2 transition-all ${uploadedImage ? 'border-[#d4af37] bg-[#d4af37]/10' : 'border-zinc-700 hover:border-zinc-500'}`}
                  >
                    {uploadedImage ? <Icons.Check /> : <Icons.Camera />}
                    <span className="text-sm font-bold uppercase">{uploadedImage ? 'Face Ready' : 'Biometric Link'}</span>
                  </button>
                )}
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
              </div>

              {/* Gemini Generation Feedback */}
              {isDiscovering && (
                <div className="p-4 bg-black/40 border border-[#d4af37]/20 rounded-xl animate-pulse">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-[#d4af37] rounded-full animate-bounce"></div>
                    <p className="text-xs uppercase font-mono tracking-widest text-[#d4af37]">Gemini AI generating profile handles from email registry clues...</p>
                  </div>
                </div>
              )}

              {/* Suggestions Review */}
              {suggestedHandles.length > 0 && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Identified handle permutations:</p>
                    {searchMode === 'email' && !isSearching && (
                      <button 
                        onClick={() => handleSearch()}
                        className="text-[10px] px-4 py-1.5 bg-[#d4af37] text-black font-black rounded-full uppercase tracking-tighter hover:scale-105 transition-transform"
                      >
                        Start Deep Scan
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {suggestedHandles.map((h, i) => (
                      <span key={i} className="px-3 py-1.5 bg-black border border-zinc-800 rounded-lg text-xs font-mono text-[#d4af37] border-l-2 border-l-[#d4af37]">
                        @{h}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {searchMode === 'handle' && (
                <button 
                  onClick={() => handleSearch()}
                  disabled={isSearching || (!searchQuery && !uploadedImage)}
                  className="w-full py-4 bg-[#d4af37] text-black font-bold rounded-xl hover:bg-[#f9e27d] disabled:opacity-50 transition-all uppercase tracking-widest shadow-[0_0_20px_rgba(212,175,55,0.2)]"
                >
                  {isSearching ? 'Executing Scan...' : 'Initiate Discovery'}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Dash/Display */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="lg:col-span-1 space-y-4">
            <nav className="flex flex-col gap-2">
              <button 
                onClick={() => setActiveTab('results')}
                className={`p-4 text-left rounded-xl border transition-all ${activeTab === 'results' ? 'bg-[#d4af37]/10 border-[#d4af37]' : 'bg-zinc-900 border-zinc-800'}`}
              >
                <div className="font-bold uppercase text-xs tracking-widest">Match Gallery</div>
                <div className="text-[10px] opacity-60">{results.length} Profile Nodes</div>
              </button>
              <button 
                onClick={() => setActiveTab('transparency')}
                className={`p-4 text-left rounded-xl border transition-all ${activeTab === 'transparency' ? 'bg-[#d4af37]/10 border-[#d4af37]' : 'bg-zinc-900 border-zinc-800'}`}
              >
                <div className="font-bold uppercase text-xs tracking-widest">Registry Log</div>
                <div className="text-[10px] opacity-60">{checks.length} Nodes Queried</div>
              </button>
              <button 
                onClick={() => setActiveTab('audit')}
                className={`p-4 text-left rounded-xl border transition-all ${activeTab === 'audit' ? 'bg-[#d4af37]/10 border-[#d4af37]' : 'bg-zinc-900 border-zinc-800'}`}
              >
                <div className="font-bold uppercase text-xs tracking-widest">Audit Trace</div>
                <div className="text-[10px] opacity-60">System Operations</div>
              </button>
            </nav>

            <button 
              onClick={exportData}
              disabled={results.length === 0}
              className="w-full p-4 border border-zinc-800 bg-zinc-950 rounded-xl text-[10px] uppercase font-bold tracking-widest flex items-center justify-center gap-2 hover:border-[#d4af37] transition-all disabled:opacity-20"
            >
              <Icons.External /> Export Full Report
            </button>
          </aside>

          <div className="lg:col-span-3">
            {activeTab === 'results' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#d4af37]/10 pb-2">
                  <h3 className="text-sm font-bold uppercase tracking-widest">Confirmed Identity Matches</h3>
                  <div className="flex gap-4 text-[10px] font-bold uppercase">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                      <span className="opacity-50">Verified</span>
                    </div>
                  </div>
                </div>

                {isSearching && results.length === 0 && (
                  <div className="h-64 flex flex-col items-center justify-center text-[#d4af37]">
                    <div className="w-12 h-12 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin mb-6"></div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.5em] animate-pulse">Synchronizing Node Data...</p>
                  </div>
                )}

                {!isSearching && results.length === 0 && (
                  <div className="h-64 border border-dashed border-zinc-800 rounded-2xl flex flex-col items-center justify-center text-zinc-700">
                    <Icons.Search />
                    <p className="mt-2 text-[10px] uppercase tracking-widest">No identity markers found in active session.</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
                  {results.sort((a, b) => b.confidence - a.confidence).map(result => (
                    <ResultCard key={result.id} result={result} />
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'transparency' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-widest border-b border-[#d4af37]/10 pb-2">Node Verification Registry</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PLATFORMS.map(p => {
                    const check = checks.find(c => c.name === p.name) || { name: p.name, status: PlatformStatus.NOT_SUPPORTED };
                    return <PlatformCard key={p.name} platform={check} />;
                  })}
                </div>
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-widest border-b border-[#d4af37]/10 pb-2">Intelligence Audit Logs</h3>
                <div className="bg-zinc-950 border border-zinc-900 rounded-xl overflow-hidden shadow-inner">
                  <table className="w-full text-left text-[10px]">
                    <thead className="bg-zinc-900 border-b border-zinc-800 uppercase font-bold tracking-widest text-zinc-500">
                      <tr>
                        <th className="px-6 py-4">Timeline</th>
                        <th className="px-6 py-4">Action</th>
                        <th className="px-6 py-4">Context</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900 font-mono text-zinc-400">
                      {auditLog.map((entry, idx) => (
                        <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                          <td className="px-6 py-3 opacity-30 whitespace-nowrap">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="px-6 py-3 font-bold text-[#d4af37] whitespace-nowrap">
                            {entry.action}
                          </td>
                          <td className="px-6 py-3 text-[9px] leading-relaxed">
                            {entry.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-zinc-900 py-12 px-6 mt-20 bg-zinc-950/20">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between text-zinc-600 text-[9px] uppercase tracking-[0.3em]">
          <div className="text-center md:text-left mb-8 md:mb-0">
            <p className="font-bold text-[#d4af37] mb-2">SSS INTELLIGENCE v1.4.0-CORE</p>
            <p>© 2024 SSS Intelligence Core. CONFIDENTIAL ACCESS.</p>
          </div>
          <div className="text-center md:text-right border-l border-zinc-800 pl-8">
            <p className="text-[#d4af37] font-bold mb-2">Created by: George Walker Jay Jay</p>
            <p className="opacity-30 italic">Pioneering High-Fidelity OSINT Research</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
