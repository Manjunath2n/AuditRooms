'use client';

import { useState, useEffect } from 'react';
import type { AuditResponse, DungeonBlueprint } from '@/types/dungeon';
import ExorcismReport from '@/components/ExorcismReport';
import DungeonGame from '@/components/DungeonGame';

const PRESET_URLS = {
  clean: {
    label: 'Clean Sanctuary',
    url: 'https://1.1.1.1/',
  },
  cursed: {
    label: 'Cursed Mansion',
    url: 'http://httpforever.com',
  },
};

const RITUAL_VERSES = [
  "In silentio, inspectio incipit...",
  "May thy headers hold against the dark.",
  "Let no broken path lead thee astray.",
  "May thy markup compile without sin.",
  "We weigh thy payload in the stillness.",
  "The gates open. Step carefully.",
];

export default function HomePage() {
  const [url, setUrl] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [currentVerse, setCurrentVerse] = useState(0);
  const [dungeonBlueprint, setDungeonBlueprint] = useState<DungeonBlueprint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gamePhase, setGamePhase] = useState<'entry' | 'dungeon' | 'report'>('entry');
  const [showIntro, setShowIntro] = useState(true);

  // Intro fade effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIntro(false);
    }, 3200);
    return () => clearTimeout(timer);
  }, []);

  // Ritual verse cycling
  useEffect(() => {
    if (!isScanning) return;
    const interval = setInterval(() => {
      setCurrentVerse((prev) => (prev + 1) % RITUAL_VERSES.length);
    }, 2200);
    return () => clearInterval(interval);
  }, [isScanning]);

  const handleStartAudit = async (targetUrl: string) => {
    if (!targetUrl.trim()) {
      setError('Please enter a valid URL');
      return;
    }

    setIsScanning(true);
    setError(null);
    setCurrentVerse(0);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://auditrooms-api.onrender.com';
      const response = await fetch(`${apiUrl}/api/audit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: targetUrl }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data: AuditResponse = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      setDungeonBlueprint(data.dungeon_blueprint);
      setGamePhase('dungeon');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to audit URL. Please check the backend server is running.');
      console.error('Audit error:', err);
    } finally {
      setIsScanning(false);
    }
  };

  const handlePresetClick = (presetUrl: string) => {
    setUrl(presetUrl);
    handleStartAudit(presetUrl);
  };

  const handleCustomAudit = () => {
    handleStartAudit(url);
  };

  const handleReset = () => {
    setDungeonBlueprint(null);
    setUrl('');
    setError(null);
    setGamePhase('entry');
  };

  const handleDungeonComplete = () => {
    setGamePhase('report');
  };

  const skipIntro = () => {
    setShowIntro(false);
  };

  // Phase management: dungeon game -> final report
  if (dungeonBlueprint && gamePhase === 'dungeon') {
    return <DungeonGame blueprint={dungeonBlueprint} onComplete={handleDungeonComplete} />;
  }

  if (dungeonBlueprint && gamePhase === 'report') {
    return <ExorcismReport blueprint={dungeonBlueprint} onReset={handleReset} />;
  }

  // Intro screen with dying bulb flicker
  if (showIntro) {
    return (
      <div 
        className="fixed inset-0 bg-[#050505] flex items-center justify-center cursor-pointer z-50"
        onClick={skipIntro}
      >
        <h1 className="text-6xl text-[#f0f0f0] tracking-[0.3em] bulb-flicker" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
          A U D I T R O O M S
        </h1>
      </div>
    );
  }

  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center p-8 bg-[#050505] overflow-hidden">
      <div className="relative z-10 max-w-2xl w-full space-y-12">
        {/* Title section - minimalist stark */}
        <div className="text-center space-y-6">
          <h1 className="text-5xl text-[#f0f0f0] tracking-[0.2em]" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
            AUDITROOMS
          </h1>
          <p className="text-sm text-[#777777] italic" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
            Enter a domain. Walk the grounds.
          </p>
        </div>

        {/* URL Input section - clean monochrome */}
        <div className="space-y-6">
          <div className="relative">
            <input
              type="url"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isScanning) {
                  handleCustomAudit();
                }
              }}
              disabled={isScanning}
              className="w-full px-0 py-3 bg-transparent border-0 border-b border-[#222222] text-[#f0f0f0] placeholder-[#777777] focus:outline-none focus:border-[#f0f0f0] transition-colors text-base disabled:opacity-50"
              style={{ fontFamily: 'Consolas, Monaco, monospace' }}
            />
          </div>

          {/* Error display */}
          {error && (
            <div className="p-4 bg-[#0c0c0c] border border-[#222222]">
              <p className="text-xs text-[#777777] mb-1" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>ERROR</p>
              <p className="text-sm text-[#f0f0f0]">{error}</p>
            </div>
          )}

          {/* Main action button */}
          <button
            onClick={handleCustomAudit}
            disabled={isScanning || !url.trim()}
            className="w-full py-4 text-sm tracking-[0.15em] border border-[#222222] bg-[#050505] text-[#f0f0f0] hover:bg-[#f0f0f0] hover:text-[#050505] transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-[#050505] disabled:hover:text-[#f0f0f0]"
            style={{ fontFamily: 'Consolas, Monaco, monospace' }}
          >
            {isScanning ? 'AUDITING' : 'BEGIN AUDIT'}
          </button>
        </div>

        {/* Preset links - understated text links */}
        <div className="flex gap-8 justify-center text-xs" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
          <button
            onClick={() => handlePresetClick(PRESET_URLS.clean.url)}
            disabled={isScanning}
            className="text-[#777777] hover:text-[#f0f0f0] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {PRESET_URLS.clean.label}
          </button>
          <button
            onClick={() => handlePresetClick(PRESET_URLS.cursed.url)}
            disabled={isScanning}
            className="text-[#777777] hover:text-[#f0f0f0] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {PRESET_URLS.cursed.label}
          </button>
        </div>
      </div>

      {/* Ritual verse loading screen */}
      {isScanning && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#050505] ritual-screen">
          <p 
            className="text-2xl text-[#f0f0f0] text-center px-8 italic ritual-verse" 
            style={{ fontFamily: 'Georgia, Times New Roman, serif' }}
            key={currentVerse}
          >
            {RITUAL_VERSES[currentVerse]}
          </p>
          <p 
            className="absolute bottom-16 text-xs text-[#777777]"
            style={{ fontFamily: 'Consolas, Monaco, monospace' }}
          >
            {url}
          </p>
        </div>
      )}
    </main>
  );
}
