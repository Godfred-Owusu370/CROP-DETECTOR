/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Camera, Upload, Leaf, AlertCircle, CheckCircle2, ChevronRight, Loader2, RefreshCcw, Info, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzePlantImage, DiagnosisResult } from './services/geminiService';

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const processFile = (selectedFile: File) => {
    if (!selectedFile.type.startsWith('image/')) {
      setError('Please upload a valid image file.');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) processFile(droppedFile);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const startAnalysis = async () => {
    if (!image || !file) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const base64Data = image.split(',')[1];
      const analysis = await analyzePlantImage(base64Data, file.type);
      setResult(analysis);
      setHistory(prev => [...prev, { ...analysis, timestamp: new Date().toISOString() }]);
    } catch (err) {
      setError('Analysis failed. Please try again with a clearer image.');
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setImage(null);
    setFile(null);
    setResult(null);
    setError(null);
  };

  const exportToCSV = () => {
    if (history.length === 0) return;

    const headers = ['Timestamp', 'Crop', 'Status', 'Disease', 'Cause', 'Severity', 'Confidence', 'Symptoms'];
    const rows = history.map(item => [
      item.timestamp,
      `"${item.crop}"`,
      item.status,
      `"${item.disease}"`,
      item.cause,
      item.severity,
      item.confidence,
      `"${item.symptoms?.replace(/"/g, '""') || ''}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `godyagri_scan_history_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#0A0B0C] text-[#D1D5DB] flex flex-col font-sans border-8 border-[#1A1C1E] selection:bg-emerald-500/30">
      {/* Header */}
      <header className="h-24 md:h-20 border-b border-white/5 flex flex-col md:flex-row items-center justify-between px-6 md:px-10 bg-[#0E1012] sticky top-0 z-20">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-sm md:text-xs tracking-[0.3em] uppercase text-emerald-500 font-bold">GodyAgri Pro</h1>
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          </div>
          <p className="text-[10px] uppercase tracking-widest text-white/40">Advanced Phytopathology Suite v4.2.0</p>
        </div>

        <div className="hidden md:flex gap-8 text-[11px] uppercase tracking-tighter">
          <div className="flex flex-col items-end">
            <span className="text-white/30">System Status</span>
            <span className="text-emerald-400">Operational</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-white/30">History Log</span>
            <span className="text-emerald-400 tabular-nums">{history.length} ENTRIES</span>
          </div>
          {history.length > 0 && (
            <button 
              onClick={exportToCSV}
              className="flex flex-col items-end group hover:text-emerald-400 transition-colors"
            >
              <span className="text-white/30 group-hover:text-emerald-500/50 flex items-center gap-1">
                Data Export <Download className="w-2 h-2" />
              </span>
              <span className="text-emerald-400 uppercase tracking-widest border-b border-emerald-500/20">Download CSV</span>
            </button>
          )}
        </div>

        {image && !result && (
          <button 
            onClick={reset}
            className="text-[10px] bg-white/5 hover:bg-white/10 px-3 py-1 rounded border border-white/10 text-white/60 tracking-widest uppercase transition-all"
          >
            Reset Feed
          </button>
        )}
      </header>

      <main className="flex-1 flex flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.section 
              key="upload"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col p-6 md:p-10 gap-6"
            >
              <div 
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => !image && fileInputRef.current?.click()}
                className={`relative flex-1 bg-black border border-white/10 rounded-sm overflow-hidden group transition-colors cursor-pointer
                  ${!image ? 'hover:border-emerald-500/30' : ''}
                `}
              >
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                
                {/* Visual Technical Overlays */}
                <div className="absolute top-0 left-0 w-full h-full opacity-40 bg-[radial-gradient(circle_at_50%_50%,_#10B98133_0%,_transparent_70%)]"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-emerald-500/5 rounded-full pointer-events-none"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] border border-emerald-500/10 rounded-full pointer-events-none"></div>
                <div className="absolute top-10 left-10 text-[9px] font-mono text-emerald-500/40 uppercase tracking-widest hidden md:block">
                  X_COORD: 142.09 // Y_COORD: 891.43 // TRK_LOCKED
                </div>
                <div className="absolute bottom-10 right-10 text-[9px] font-mono text-emerald-500/40 uppercase tracking-widest hidden md:block">
                  ISO: 1200 // Shutter: 1/4000 // F: 1.8
                </div>

                <div className="w-full h-full flex flex-col items-center justify-center p-4">
                  {image ? (
                    <div className="relative w-full h-full flex flex-col items-center justify-center">
                      <div className="relative max-w-2xl w-full h-full">
                        <img 
                          src={image} 
                          alt="Subject" 
                          className="w-full h-full object-contain rounded shadow-2xl border border-white/5"
                          referrerPolicy="no-referrer"
                        />
                        <AnimatePresence>
                          {isAnalyzing && (
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="absolute inset-0 bg-emerald-500/10 flex items-center justify-center"
                            >
                              <div className="relative">
                                <Loader2 className="w-16 h-16 text-emerald-500 animate-spin opacity-50" />
                                <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 text-center whitespace-nowrap">
                                  <p className="text-[10px] font-mono tracking-[0.3em] uppercase text-emerald-500">Processing Spectrum</p>
                                  <div className="w-full h-0.5 bg-emerald-500/20 mt-1 overflow-hidden">
                                     <motion.div 
                                       animate={{ x: [-100, 100] }}
                                       transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                       className="w-1/2 h-full bg-emerald-500"
                                     />
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                        
                        {/* Interactive Scan Line if Not Analyzing */}
                        {!isAnalyzing && (
                          <div className="absolute top-1/4 left-1/4 w-32 h-32 border-2 border-dashed border-amber-500/30 rounded-lg flex items-start justify-end p-2 pointer-events-none group-hover:border-amber-500/60 transition-all">
                             <span className="text-[8px] bg-amber-500 text-black px-1 font-bold animate-pulse">LENS_READY</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center space-y-6 z-10">
                      <div className="w-24 h-24 border border-white/10 rounded-full mx-auto flex items-center justify-center bg-white/5 hover:border-emerald-500/50 transition-all group">
                        <Camera className="w-8 h-8 text-white/40 group-hover:text-emerald-500 transition-colors" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold uppercase tracking-[0.4em] text-white">Initialize Feed</p>
                        <p className="text-[10px] text-white/40 uppercase tracking-widest">DRAG AND DROP OR CLICK TO BEGIN SCAN</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {image && !isAnalyzing && (
                <div className="flex gap-4">
                  <button 
                    onClick={startAnalysis}
                    className="flex-1 py-5 bg-white text-black text-[11px] uppercase font-bold tracking-[0.3em] hover:bg-emerald-400 transition-colors shadow-2xl active:scale-[0.98]"
                  >
                    Generate Diagnostic Report
                  </button>
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="px-8 py-5 border border-white/10 text-white/60 text-[10px] uppercase font-bold tracking-widest hover:bg-white/5 transition-all"
                  >
                    Retake
                  </button>
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 p-4 font-mono text-[10px] text-red-500 uppercase flex items-center gap-3">
                  <AlertCircle className="w-4 h-4" />
                  [ERROR]: {error}
                </div>
              )}

              <footer className="h-24 grid grid-cols-3 gap-4">
                <div className="bg-[#141517] border border-white/5 p-4 flex flex-col justify-between">
                  <span className="text-[9px] uppercase tracking-widest text-white/30">Capture Efficiency</span>
                  <div className="flex items-end gap-2">
                    <span className="text-2xl font-light text-white">100</span>
                    <span className="text-[10px] text-emerald-500 mb-1">%</span>
                  </div>
                </div>
                <div className="bg-[#141517] border border-white/5 p-4 flex flex-col justify-between">
                  <span className="text-[9px] uppercase tracking-widest text-white/30">Scan Precision</span>
                  <div className="flex items-end gap-2">
                    <span className="text-2xl font-light text-white">±0.02</span>
                    <span className="text-[10px] text-amber-500 mb-1">μM</span>
                  </div>
                </div>
                <div className="bg-[#141517] border border-white/5 p-4 flex flex-col justify-between">
                  <span className="text-[9px] uppercase tracking-widest text-white/30">Network Response</span>
                  <div className="flex items-end gap-2">
                    <span className="text-2xl font-light text-white">12</span>
                    <span className="text-[10px] text-emerald-500 mb-1">MS</span>
                  </div>
                </div>
              </footer>
            </motion.section>
          ) : (
            <motion.section 
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col md:flex-row overflow-hidden"
            >
              <div className="w-full md:w-3/5 p-6 md:p-10 flex flex-col gap-6 overflow-y-auto border-b md:border-b-0 md:border-r border-white/5">
                <div className="relative flex-1 bg-black border border-white/10 rounded-sm overflow-hidden min-h-[300px]">
                   <img 
                    src={image!} 
                    alt="Scan Result" 
                    className="w-full h-full object-contain opacity-80"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_#10B98122_0%,_transparent_50%)]"></div>
                  
                  {/* Digital Crosshair */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                    <div className="w-64 h-64 border border-emerald-500/50 rounded-full"></div>
                    <div className="absolute w-[1px] h-full bg-emerald-500/50"></div>
                    <div className="absolute h-[1px] w-full bg-emerald-500/50"></div>
                  </div>

                  <div className="absolute top-6 left-6 flex flex-col gap-1">
                    <span className="text-[9px] font-mono text-emerald-500/60 uppercase tracking-[0.2em]">Subject Identification</span>
                    <span className="text-xs text-white font-bold tracking-widest uppercase">{result.crop}</span>
                  </div>

                  <div className="absolute bottom-6 right-6 text-right">
                    <span className="text-[9px] font-mono text-emerald-500/60 uppercase tracking-[0.2em]">Coordinates</span>
                    <p className="text-[10px] text-white/40 tabular-nums">LAT_4.593 // LONG_72.102</p>
                  </div>
                </div>

                <div className="h-28 grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-[#141517] border border-white/5 p-4 flex flex-col justify-between">
                    <span className="text-[9px] uppercase tracking-widest text-white/30">Result Confidence</span>
                    <div className="flex items-end gap-2">
                      <span className="text-2xl font-light text-white">{result.confidence}</span>
                      <span className="text-[10px] text-emerald-500 mb-1">%</span>
                    </div>
                  </div>
                  <div className="bg-[#141517] border border-white/5 p-4 flex flex-col justify-between">
                    <span className="text-[9px] uppercase tracking-widest text-white/30">Severity Index</span>
                    <div className="flex items-end gap-2">
                       <span className={`text-2xl font-light ${result.severity === 'High' ? 'text-red-500' : 'text-white'}`}>{result.severity}</span>
                    </div>
                  </div>
                  <div className="hidden md:flex bg-[#141517] border border-white/5 p-4 flex-col justify-between">
                    <span className="text-[9px] uppercase tracking-widest text-white/30">Diagnostic Pulse</span>
                    <div className="flex items-end gap-2">
                      <span className="text-2xl font-light text-emerald-500 transition-all" style={{ opacity: Math.random() }}>|||||</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 bg-[#0E1012] p-6 md:p-10 flex flex-col gap-8 overflow-y-auto">
                <div className="space-y-1">
                  <h2 className="font-serif italic text-4xl md:text-3xl text-white">Diagnostic Report</h2>
                  <p className="text-[11px] text-white/40 uppercase tracking-[0.2em]">Batch ID: SCAN-{Date.now().toString().slice(-6)}</p>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span className="text-[11px] uppercase tracking-widest text-white/30">Target Crop</span>
                    <span className="text-[11px] text-white font-medium uppercase tracking-widest">{result.crop}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span className="text-[11px] uppercase tracking-widest text-white/30">System Status</span>
                    <span className={`text-[11px] font-bold tracking-widest uppercase ${result.status === 'Healthy' ? 'text-emerald-500' : 'text-amber-400'}`}>
                      {result.status}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span className="text-[11px] uppercase tracking-widest text-white/30">Pathology</span>
                    <span className="text-[11px] text-white font-medium italic">{result.disease === 'None' ? 'Undetected' : result.disease}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span className="text-[11px] uppercase tracking-widest text-white/30">Classification</span>
                    <span className="text-[11px] text-white font-medium uppercase tracking-widest">{result.cause}</span>
                  </div>

                  <div className="mt-8 bg-emerald-500/5 p-6 border border-emerald-500/10 rounded-sm">
                    <div className="flex justify-between mb-2">
                      <span className="text-[10px] uppercase font-bold text-emerald-500 tracking-widest">AI Validation Index</span>
                      <span className="text-[10px] font-bold text-emerald-500 tabular-nums">{result.confidence}%</span>
                    </div>
                    <div className="w-full h-1 bg-emerald-500/20">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${result.confidence}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="h-full bg-emerald-500 shadow-[0_0_10px_#10B981]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col gap-6">
                  <h3 className="text-[11px] uppercase tracking-[0.3em] text-white/40 border-b border-white/10 pb-1">Protocols & Countermeasures</h3>
                  <div className="space-y-6">
                    <div className="flex gap-4">
                      <div className="w-1 bg-amber-500 shrink-0 shadow-[0_0_10px_#F59E0B]"></div>
                      <div className="space-y-1.5">
                        <p className="text-[10px] uppercase font-bold text-white/80 tracking-widest">Immediate Response</p>
                        <ul className="space-y-2">
                          {result.recommendations.immediate.map((item, idx) => (
                            <li key={idx} className="text-xs leading-relaxed text-white/60">• {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <div className="w-1 bg-emerald-500 shrink-0 shadow-[0_0_10px_#10B981]"></div>
                      <div className="space-y-1.5">
                        <p className="text-[10px] uppercase font-bold text-white/80 tracking-widest">Preventative Standards</p>
                        <ul className="space-y-2">
                          {result.recommendations.preventive.map((item, idx) => (
                            <li key={idx} className="text-xs leading-relaxed text-white/60">• {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={reset}
                  className="w-full py-5 bg-white text-black text-[11px] uppercase font-bold tracking-[0.3em] hover:bg-emerald-400 transition-colors shadow-2xl active:scale-[0.98]"
                >
                  Clear System Memory & Reset
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="h-10 border-t border-white/5 bg-[#0E1012] flex items-center justify-center px-10">
        <p className="text-[9px] uppercase tracking-[0.5em] text-white/20">Secure Analysis Protocol // G-TECHNOLOGIES</p>
      </footer>
    </div>
  );
}
