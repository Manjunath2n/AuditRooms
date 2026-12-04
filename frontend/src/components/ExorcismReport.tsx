'use client';

import { useState } from 'react';
import type { DungeonBlueprint, Room, ErrorDetail } from '@/types/dungeon';

interface ExorcismReportProps {
  blueprint: DungeonBlueprint;
  onReset: () => void;
}

const ROOM_LABELS: Record<string, string> = {
  security: 'Security Headers',
  broken_links: 'Broken Links',
  wcag: 'WCAG Accessibility',
  performance: 'Performance',
};

export default function ExorcismReport({ blueprint, onReset }: ExorcismReportProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(id);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const renderErrorDetails = (room: Room) => {
    if (!room.errors || room.errors.length === 0) return null;

    return (
      <div className="space-y-6 print:block">
        {room.errors.map((error: ErrorDetail, idx: number) => {
          const errorId = `${room.name}-error-${idx}`;
          
          return (
            <div key={errorId} className="pb-6 border-b border-[#222222] last:border-0">
              <div className="mb-3">
                <div className="text-xs text-[#777777] mb-1" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
                  {error.severity.toUpperCase()}
                </div>
                <h4 className="text-base text-[#f0f0f0] mb-2">{error.message}</h4>
                <p className="text-xs text-[#777777] mb-1">
                  <span className="text-[#f0f0f0]">Element:</span> {error.element}
                </p>
                <p className="text-xs text-[#777777]">
                  <span className="text-[#f0f0f0]">Context:</span> {error.context}
                </p>
              </div>

              {error.code_fix && (
                <div className="space-y-3">
                  <div>
                    <h5 className="text-sm text-[#f0f0f0] mb-1">{error.code_fix.title}</h5>
                    <p className="text-xs text-[#777777]">{error.code_fix.description}</p>
                  </div>

                  <div className="relative">
                    <pre className="bg-[#0c0c0c] border border-[#222222] p-4 overflow-x-auto text-xs text-[#f0f0f0]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
                      <code>{error.code_fix.code}</code>
                    </pre>
                    <button
                      onClick={() => handleCopyCode(error.code_fix.code, errorId)}
                      className="absolute top-2 right-2 px-2 py-1 bg-[#050505] hover:bg-[#f0f0f0] text-[#f0f0f0] hover:text-[#050505] border border-[#222222] transition-colors text-xs print:hidden"
                      title="Copy code"
                      style={{ fontFamily: 'Consolas, Monaco, monospace' }}
                    >
                      {copiedCode === errorId ? 'COPIED' : 'COPY'}
                    </button>
                  </div>

                  <p className="text-xs text-[#777777]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
                    {error.code_fix.file}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const stats = blueprint.overall_statistics;
  const passedRooms = blueprint.rooms.filter((r) => r.pass_status === 'passed').length;
  const failedRooms = blueprint.rooms.filter((r) => r.pass_status === 'failed').length;
  const totalIssues = blueprint.rooms.reduce((sum, r) => sum + (r.errors?.length || 0), 0);

  return (
    <div className="min-h-screen p-8 bg-[#050505]">
      <div className="max-w-4xl mx-auto space-y-12">
        {/* On-screen concise summary */}
        <div className="space-y-8 print:hidden">
          {/* Header */}
          <div className="text-center space-y-4 pb-8 border-b border-[#222222]">
            <h1 className="text-4xl text-[#f0f0f0] tracking-[0.2em]" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              Audit Report
            </h1>
            <p className="text-sm text-[#777777]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
              {blueprint.audit_url}
            </p>
            <p className="text-xs text-[#777777]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
              {new Date(blueprint.timestamp).toLocaleString()}
            </p>
          </div>

          {/* Overall status line */}
          <div className="text-center py-6">
            <p className="text-lg text-[#f0f0f0]" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              {failedRooms === 0 
                ? `${passedRooms} of ${passedRooms} checks passed` 
                : `${failedRooms} of ${blueprint.rooms.length} checks failed — ${totalIssues} issue${totalIssues !== 1 ? 's' : ''} detected`
              }
            </p>
          </div>

          {/* Summary table */}
          <div className="border border-[#222222]">
            <div className="grid grid-cols-4 gap-px bg-[#222222]">
              <div className="bg-[#050505] p-3 text-xs text-[#777777]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>Test</div>
              <div className="bg-[#050505] p-3 text-xs text-[#777777]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>Status</div>
              <div className="bg-[#050505] p-3 text-xs text-[#777777]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>Severity</div>
              <div className="bg-[#050505] p-3 text-xs text-[#777777]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>Issues</div>
            </div>
            {blueprint.rooms.map((room) => {
              const isPassed = room.pass_status === 'passed';
              const roomLabel = ROOM_LABELS[room.name] || room.name;
              const issueCount = room.errors?.length || 0;
              return (
                <div key={room.name} className="grid grid-cols-4 gap-px bg-[#222222]">
                  <div className="bg-[#050505] p-3 text-sm text-[#f0f0f0]">{roomLabel}</div>
                  <div className="bg-[#050505] p-3 text-sm" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
                    <span className={isPassed ? 'text-[#f0f0f0]' : 'text-[#777777] underline'}>
                      {isPassed ? 'Passed' : 'Failed'}
                    </span>
                  </div>
                  <div className="bg-[#050505] p-3 text-sm text-[#f0f0f0]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
                    {room.severity_score}
                  </div>
                  <div className="bg-[#050505] p-3 text-sm text-[#f0f0f0]" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
                    {issueCount}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action buttons */}
          <div className="flex gap-4 justify-center pt-4">
            <button 
              onClick={handlePrint}
              className="px-6 py-3 border border-[#222222] bg-[#050505] text-[#f0f0f0] hover:bg-[#f0f0f0] hover:text-[#050505] transition-colors text-xs tracking-[0.1em]"
              style={{ fontFamily: 'Consolas, Monaco, monospace' }}
            >
              Download Detailed Report (PDF)
            </button>
            <button 
              onClick={onReset}
              className="px-6 py-3 border border-[#222222] bg-[#050505] text-[#f0f0f0] hover:bg-[#f0f0f0] hover:text-[#050505] transition-colors text-xs tracking-[0.1em]"
              style={{ fontFamily: 'Consolas, Monaco, monospace' }}
            >
              New Audit
            </button>
          </div>

          {/* Kiro call-to-action */}
          <div className="pt-8 border-t border-[#222222] text-center space-y-4">
            <a 
              href="https://kiro.dev" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 mb-3 hover:opacity-80 transition-opacity"
            >
              <img 
                src="/image/kiro.svg" 
                alt="Kiro" 
                className="h-10 w-auto"
              />
              <span className="text-2xl text-[#f0f0f0] tracking-[0.2em] font-light" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
                KIRO
              </span>
            </a>
            <p className="text-sm text-[#777777] italic" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              {failedRooms === 0
                ? 'Your site stood firm. Continue to refine and improve it with '
                : 'Flaws remain in the dark. Cleanse and repair your site with '}
              <a 
                href="https://kiro.dev" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[#f0f0f0] hover:underline"
              >
                Kiro
              </a>.
            </p>
          </div>
        </div>

        {/* Hidden detailed report for PDF export */}
        <div className="hidden print:block">
          <div className="mb-12">
            <h1 className="text-3xl mb-2" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              Detailed Audit Report
            </h1>
            <p className="text-sm mb-1" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
              {blueprint.audit_url}
            </p>
            <p className="text-xs text-gray-600" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
              Scan completed: {new Date(blueprint.timestamp).toLocaleString()}
            </p>
          </div>

          <div className="mb-8">
            <h2 className="text-xl mb-4" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>Summary</h2>
            <p className="text-sm mb-4">
              {failedRooms === 0 
                ? `All ${passedRooms} checks passed. No issues detected.` 
                : `${failedRooms} of ${blueprint.rooms.length} checks failed with ${totalIssues} total issue${totalIssues !== 1 ? 's' : ''} detected.`
              }
            </p>
          </div>

          {blueprint.rooms.map((room) => {
            const roomLabel = ROOM_LABELS[room.name] || room.name;
            const isPassed = room.pass_status === 'passed';
            const issueCount = room.errors?.length || 0;
            
            return (
              <div key={room.name} className="mb-10 page-break-inside-avoid">
                <h2 className="text-2xl mb-3 pb-2 border-b border-gray-300" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
                  {roomLabel}
                </h2>
                <div className="mb-4 text-sm space-y-1">
                  <p><strong>Status:</strong> {isPassed ? 'Passed' : 'Failed'}</p>
                  <p><strong>Severity Score:</strong> {room.severity_score}</p>
                  <p><strong>Issues Detected:</strong> {issueCount}</p>
                </div>
                
                {issueCount > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg mb-4" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
                      Issues & Fixes
                    </h3>
                    {renderErrorDetails(room)}
                  </div>
                )}
                
                {issueCount === 0 && (
                  <p className="text-sm text-gray-600 italic">No issues detected in this category.</p>
                )}
              </div>
            );
          })}

          <div className="mt-12 pt-6 border-t border-gray-300 text-center text-xs text-gray-600">
            <p>AuditRooms — Automated Website Auditing</p>
            <p className="mt-1">
              Continue improving your site with <a href="https://kiro.dev" className="underline">Kiro</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
