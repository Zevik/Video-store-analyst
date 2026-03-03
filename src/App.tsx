import React, { useState, useRef, useCallback } from 'react';
import { 
  Upload, 
  FileVideo, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  ChevronRight, 
  LayoutDashboard,
  ClipboardList,
  History,
  Trash2,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { analyzeStoreVideo } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AuditResult {
  id: string;
  timestamp: string;
  fileName: string;
  report: string;
}

export default function App() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentReport, setCurrentReport] = useState<string | null>(null);
  const [history, setHistory] = useState<AuditResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        setVideoFile(file);
        setVideoPreview(URL.createObjectURL(file));
        setError(null);
        setCurrentReport(null);
      } else {
        setError("Please upload a valid video file.");
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('video/')) {
      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
      setError(null);
      setCurrentReport(null);
    } else {
      setError("Please upload a valid video file.");
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const runAnalysis = async () => {
    if (!videoFile) return;

    setIsAnalyzing(true);
    setError(null);
    
    try {
      const base64 = await fileToBase64(videoFile);
      const report = await analyzeStoreVideo(base64, videoFile.type);
      
      setCurrentReport(report);
      
      const newResult: AuditResult = {
        id: Date.now().toString(),
        timestamp: new Date().toLocaleString(),
        fileName: videoFile.name,
        report: report
      };
      
      setHistory(prev => [newResult, ...prev]);
    } catch (err: any) {
      setError(err.message || "An error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearCurrent = () => {
    setVideoFile(null);
    setVideoPreview(null);
    setCurrentReport(null);
    setError(null);
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 p-6 flex flex-col gap-8">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500 p-2 rounded-lg">
            <LayoutDashboard className="text-white w-6 h-6" />
          </div>
          <h1 className="font-bold text-xl tracking-tight">StoreAuditor</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <button className="flex items-center gap-3 px-4 py-2 bg-slate-100 text-slate-900 rounded-lg font-medium transition-colors">
            <ClipboardList className="w-5 h-5" />
            New Audit
          </button>
          <div className="mt-4">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-4 mb-2">Recent Audits</h2>
            <div className="flex flex-col gap-1">
              {history.length === 0 ? (
                <p className="px-4 text-sm text-slate-400 italic">No history yet</p>
              ) : (
                history.slice(0, 5).map((item) => (
                  <button 
                    key={item.id}
                    onClick={() => setCurrentReport(item.report)}
                    className="flex items-center justify-between group px-4 py-2 hover:bg-slate-50 rounded-lg text-sm text-slate-600 transition-all"
                  >
                    <span className="truncate max-w-[120px]">{item.fileName}</span>
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))
              )}
            </div>
          </div>
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-100">
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
            <p className="text-xs font-medium text-amber-800 mb-1">AI Powered</p>
            <p className="text-[10px] text-amber-700 leading-tight">
              Using Gemini 3 Flash for high-precision retail analysis.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          <header className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900">Retail Audit Dashboard</h2>
            <p className="text-slate-500 mt-2">Upload store footage to identify shelf deficiencies and safety risks.</p>
          </header>

          <div className="grid grid-cols-1 gap-8">
            {/* Upload Section */}
            {!currentReport && !isAnalyzing && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "relative border-2 border-dashed rounded-3xl p-12 flex flex-col items-center justify-center transition-all",
                  videoFile ? "border-amber-500 bg-amber-50/30" : "border-slate-200 bg-white hover:border-amber-400 hover:bg-slate-50"
                )}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="video/*"
                  className="hidden"
                />

                {videoFile ? (
                  <div className="flex flex-col items-center gap-6 w-full">
                    <div className="relative w-full max-w-md aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl">
                      <video 
                        src={videoPreview!} 
                        className="w-full h-full object-contain"
                        controls
                      />
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-slate-900">{videoFile.name}</p>
                      <p className="text-sm text-slate-500">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                    <div className="flex gap-4">
                      <button 
                        onClick={runAnalysis}
                        className="bg-amber-500 hover:bg-amber-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-amber-200 transition-all flex items-center gap-2"
                      >
                        <Play className="w-5 h-5 fill-current" />
                        Start AI Analysis
                      </button>
                      <button 
                        onClick={clearCurrent}
                        className="bg-white border border-slate-200 text-slate-600 px-6 py-3 rounded-xl font-semibold hover:bg-slate-50 transition-all"
                      >
                        Change Video
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 text-center">
                    <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mb-2">
                      <Upload className="text-amber-600 w-10 h-10" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">Upload Store Footage</h3>
                      <p className="text-slate-500 mt-1">Drag and drop your video file here, or click to browse</p>
                    </div>
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 bg-slate-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-slate-800 transition-all"
                    >
                      Select Video
                    </button>
                    <p className="text-xs text-slate-400 mt-4">Supports MP4, MOV, AVI (Max 3-4 minutes recommended)</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* Analysis Loading State */}
            {isAnalyzing && (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
                <Loader2 className="w-16 h-16 text-amber-500 animate-spin mb-6" />
                <h3 className="text-2xl font-bold text-slate-900">Analyzing Footage...</h3>
                <p className="text-slate-500 mt-2 text-center max-w-md">
                  Our AI is scanning the video for missing prices, empty shelves, and safety hazards. This may take a minute.
                </p>
                <div className="mt-8 w-full max-w-xs bg-slate-100 h-2 rounded-full overflow-hidden">
                  <motion.div 
                    className="bg-amber-500 h-full"
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 30, ease: "linear" }}
                  />
                </div>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="bg-red-50 border border-red-100 rounded-2xl p-6 flex items-start gap-4">
                <AlertCircle className="text-red-500 w-6 h-6 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-red-900">Analysis Failed</h4>
                  <p className="text-red-700 text-sm mt-1">{error}</p>
                  <button 
                    onClick={() => setError(null)}
                    className="mt-3 text-sm font-bold text-red-900 underline"
                  >
                    Try again
                  </button>
                </div>
              </div>
            )}

            {/* Report Display */}
            {currentReport && !isAnalyzing && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden"
              >
                <div className="bg-slate-900 p-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="text-emerald-400 w-6 h-6" />
                    <h3 className="text-white font-bold text-lg">Audit Report Generated</h3>
                  </div>
                  <button 
                    onClick={clearCurrent}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-8 md:p-12">
                  <div className="markdown-body">
                    <Markdown>{currentReport}</Markdown>
                  </div>
                  <div className="mt-12 pt-8 border-t border-slate-100 flex justify-between items-center">
                    <p className="text-sm text-slate-400">Audit completed on {new Date().toLocaleDateString()}</p>
                    <button 
                      onClick={() => window.print()}
                      className="bg-slate-100 text-slate-900 px-6 py-2 rounded-lg font-bold hover:bg-slate-200 transition-all"
                    >
                      Export PDF
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
