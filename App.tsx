
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Upload, 
  Settings2, 
  RotateCcw, 
  Camera, 
  Image as ImageIcon, 
  Sparkles, 
  Loader2, 
  ChevronRight, 
  Info, 
  Key, 
  ExternalLink,
  X,
  Lock,
  Zap,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Trophy,
  History
} from 'lucide-react';
import { CameraParams, GenerationSettings } from './types';
import CameraVisualizer from './components/CameraVisualizer';
import { generateEditedImage } from './services/geminiService';

const App: React.FC = () => {
  const [inputImage, setInputImage] = useState<string | null>(null);
  const [outputImage, setOutputImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<{message: string, type: string} | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [hasSelectedKey, setHasSelectedKey] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [params, setParams] = useState<CameraParams>({
    azimuth: 0,
    elevation: 0,
    distance: 1.0,
  });

  const [settings, setSettings] = useState<GenerationSettings>({
    seed: 0,
    randomizeSeed: true,
    modelMode: 'flash', 
  });

  const [prompt, setPrompt] = useState<string>('<sks> front view eye-level shot medium shot');

  useEffect(() => {
    const checkKey = async () => {
      // @ts-ignore
      if (window.aistudio?.hasSelectedApiKey) {
        // @ts-ignore
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasSelectedKey(selected);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    let azimuthDesc = "front view";
    const az = params.azimuth;
    if (az >= 345 || az < 15) azimuthDesc = "directly front view";
    else if (az >= 15 && az < 75) azimuthDesc = "front-right diagonal view";
    else if (az >= 75 && az < 105) azimuthDesc = "directly right side view";
    else if (az >= 105 && az < 165) azimuthDesc = "rear-right side view";
    else if (az >= 165 && az < 195) azimuthDesc = "directly back view (rear view)";
    else if (az >= 195 && az < 255) azimuthDesc = "rear-left side view";
    else if (az >= 255 && az < 285) azimuthDesc = "directly left side view";
    else if (az >= 285 && az < 345) azimuthDesc = "front-left diagonal view";

    let elevationDesc = "eye-level shot";
    const el = params.elevation;
    if (el > 45) elevationDesc = "extreme high-angle bird's-eye view"; 
    else if (el > 20) elevationDesc = "high angle shot"; 
    else if (el > 5) elevationDesc = "slightly high angle"; 
    else if (el < -20) elevationDesc = "low angle worm-eye view"; 
    else if (el < -5) elevationDesc = "slightly low angle shot"; 

    let distanceDesc = "medium shot";
    const dist = params.distance;
    if (dist < 0.8) distanceDesc = "close-up shot";
    else if (dist > 1.25) distanceDesc = "wide shot"; 

    setPrompt(`<sks> ${azimuthDesc}, ${elevationDesc}, ${distanceDesc}`);
  }, [params]);

  const handleParamsChange = useCallback((newParams: Partial<CameraParams>) => {
    setParams(prev => ({ ...prev, ...newParams }));
  }, []);

  const handleOpenKeyConfig = async () => {
    try {
      // @ts-ignore
      if (window.aistudio?.openSelectKey) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
        setIsKeyModalOpen(false);
        // Assume success after triggering the selection as per race condition guidelines
        setHasSelectedKey(true);
        setError(null);
      } else {
        window.open("https://aistudio.google.com/app/apikey", "_blank");
      }
    } catch (err) {
      console.error("Failed to open key selector:", err);
    }
  };

  const handleGenerate = async () => {
    if (!inputImage) return;
    setIsGenerating(true);
    setError(null);
    try {
      const result = await generateEditedImage(inputImage, params, prompt, settings.modelMode);
      if (result) setOutputImage(result);
    } catch (err: any) {
      const msg = err.message || "";
      let type = "error";
      if (msg.startsWith("QUOTA_EXCEEDED")) type = "quota";
      if (msg.startsWith("AUTH_ERROR")) type = "auth";
      if (msg.startsWith("MISSING_KEY")) type = "key";
      
      // If requested entity not found, reset key selection state and prompt user to re-select
      if (msg.startsWith("NOT_FOUND_ERROR")) {
        setHasSelectedKey(false);
        handleOpenKeyConfig();
        return;
      }
      
      setError({ message: msg.split(': ')[1] || msg, type });
      
      if (type === "key") setIsKeyModalOpen(true);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50 bg-[#0f172a]/90 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-500/20">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Gemini 3D 镜头控图</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`flex h-1.5 w-1.5 rounded-full ${process.env.API_KEY || hasSelectedKey ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`}></span>
              <span className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">
                {process.env.API_KEY || hasSelectedKey ? 'API 已就绪' : '等待 Key 配置'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 shadow-inner">
            <button 
              onClick={() => setSettings(s => ({...s, modelMode: 'flash'}))}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${settings.modelMode === 'flash' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Cpu size={14} /> 标准
            </button>
            <button 
              onClick={() => setSettings(s => ({...s, modelMode: 'pro'}))}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${settings.modelMode === 'pro' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Zap size={14} /> 专业
            </button>
          </div>

          <div className="h-6 w-px bg-slate-800 mx-1"></div>

          <button 
            onClick={() => setIsKeyModalOpen(true)}
            className={`p-2 rounded-xl border transition-all hover:scale-105 active:scale-95 ${
              hasSelectedKey || process.env.API_KEY
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
            }`}
          >
            {hasSelectedKey || process.env.API_KEY ? <CheckCircle2 size={18} /> : <Key size={18} />}
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-[1600px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
            <div className="p-6">
              <div 
                onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true); }}
                onDragLeave={() => setIsDraggingOver(false)}
                onDrop={(e) => { e.preventDefault(); setIsDraggingOver(false); const f = e.dataTransfer.files?.[0]; if(f) {
                   const r = new FileReader(); r.onload = (ev) => setInputImage(ev.target?.result as string); r.readAsDataURL(f);
                }}}
                className={`relative aspect-video rounded-xl border-2 border-dashed transition-all bg-slate-950/50 flex flex-col items-center justify-center overflow-hidden ${isDraggingOver ? 'border-blue-500 bg-blue-500/5' : 'border-slate-700 hover:border-slate-600'}`}
              >
                {inputImage ? (
                  <img src={inputImage} alt="Input" className="w-full h-full object-contain cursor-pointer" onClick={() => fileInputRef.current?.click()} />
                ) : (
                  <label className="cursor-pointer text-center p-8 group">
                    <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-700 group-hover:scale-110 transition-transform">
                      <Upload className="w-8 h-8 text-slate-500 group-hover:text-blue-400 transition-colors" />
                    </div>
                    <p className="text-sm font-medium text-slate-300">上传原始图片</p>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => {
                      const f = e.target.files?.[0]; if(f) { const r = new FileReader(); r.onload = (ev) => setInputImage(ev.target?.result as string); r.readAsDataURL(f); }
                    }} />
                  </label>
                )}
              </div>
            </div>
          </section>

          <section className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
            <div className="p-4 relative bg-slate-950/20">
              <div className="aspect-[16/10] w-full">
                <CameraVisualizer params={params} imageUrl={inputImage} onParamsChange={handleParamsChange} />
              </div>
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-slate-950/90 backdrop-blur-md px-6 py-2.5 rounded-full border border-slate-700 shadow-2xl pointer-events-none border-b-2 border-b-blue-500/50">
                 <p className="font-mono text-blue-400 text-[10px] uppercase tracking-[0.2em] font-black text-center whitespace-nowrap">{prompt}</p>
              </div>
            </div>

            <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-800 bg-slate-950/40">
               <div className="space-y-4">
                  <div className="flex justify-between items-center text-[10px] font-black text-slate-500 tracking-widest uppercase">
                    <span>方位</span>
                    <span className="text-blue-400 font-mono">{params.azimuth}°</span>
                  </div>
                  <input type="range" min="0" max="360" value={params.azimuth} onChange={(e) => setParams(p => ({...p, azimuth: parseInt(e.target.value)}))} className="w-full accent-blue-500" />
               </div>
               <div className="space-y-4">
                  <div className="flex justify-between items-center text-[10px] font-black text-slate-500 tracking-widest uppercase">
                    <span>俯仰</span>
                    <span className="text-pink-400 font-mono">{params.elevation}°</span>
                  </div>
                  <input type="range" min="-30" max="60" value={params.elevation} onChange={(e) => setParams(p => ({...p, elevation: parseInt(e.target.value)}))} className="w-full accent-pink-500" />
               </div>
               <div className="space-y-4">
                  <div className="flex justify-between items-center text-[10px] font-black text-slate-500 tracking-widest uppercase">
                    <span>变焦</span>
                    <span className="text-orange-400 font-mono">{params.distance.toFixed(1)}x</span>
                  </div>
                  <input type="range" min="0.6" max="1.5" step="0.1" value={params.distance} onChange={(e) => setParams(p => ({...p, distance: parseFloat(e.target.value)}))} className="w-full accent-orange-500" />
               </div>
            </div>
          </section>

          <button 
            disabled={!inputImage || isGenerating}
            onClick={handleGenerate}
            className={`w-full py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all transform active:scale-[0.98] ${
              !inputImage || isGenerating 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-900/40'
            }`}
          >
            {isGenerating ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
            {isGenerating ? '正在重塑镜头...' : `立即重绘视角 (${settings.modelMode.toUpperCase()})`}
          </button>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden h-full flex flex-col min-h-[500px] shadow-sm">
            <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Trophy size={16} className="text-amber-400" />
                <h2 className="font-bold text-sm tracking-tight">预览成果</h2>
              </div>
              {outputImage && <a href={outputImage} download="output.png" className="text-[10px] font-bold bg-blue-500/20 text-blue-400 px-2 py-1 rounded-md hover:bg-blue-500 hover:text-white">下载 PNG</a>}
            </div>
            <div className="p-8 flex-1 flex flex-col justify-center items-center bg-slate-950/20">
               {outputImage ? (
                  <img src={outputImage} alt="Output" className="max-w-full max-h-full rounded-xl shadow-2xl border border-slate-700" />
               ) : (
                  <div className="text-center space-y-4 max-w-[200px]">
                    <ImageIcon size={40} className="text-slate-700 mx-auto" />
                    <p className="text-xs text-slate-500">上传图片后调整 3D 摄影机</p>
                  </div>
               )}
            </div>
          </section>
        </div>
      </main>

      {isKeyModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-10 shadow-2xl">
            <button onClick={() => setIsKeyModalOpen(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors"><X size={24}/></button>
            <div className="flex flex-col items-center text-center mb-8">
               <div className="p-5 bg-blue-600/20 rounded-[2.5rem] border border-blue-500/30 text-blue-400 mb-6 shadow-lg shadow-blue-500/10">
                  <Key size={48} />
               </div>
               <h3 className="text-2xl font-black mb-2">配置项目 API Key</h3>
               <p className="text-sm text-slate-400 leading-relaxed">
                 使用专业版模型或本地运行，需要配置您的 API Key。
                 您可以从 <span className="text-blue-400 font-bold">Google AI Studio</span> 获取它。
               </p>
            </div>
            
            <div className="space-y-4 mb-10 text-center">
              <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl flex gap-3 text-xs text-slate-400 text-left">
                <Info className="w-5 h-5 text-blue-500 shrink-0" />
                <p>Gemini 2.5 Flash 提供免费层级。使用专业版建议使用付费项目 Key 以获得最佳体验。</p>
              </div>
              <a 
                href="https://ai.google.dev/gemini-api/docs/billing" 
                target="_blank" 
                rel="noreferrer"
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center justify-center gap-1 mt-2"
              >
                查看计费与配额文档 <ExternalLink size={12}/>
              </a>
            </div>

            <button onClick={handleOpenKeyConfig} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-black transition-all shadow-xl shadow-blue-900/40">
              {window.aistudio ? "选择项目 API Key" : "获取免费 Key"}
            </button>
            
            <button onClick={() => setIsKeyModalOpen(false)} className="w-full mt-4 py-2 text-xs font-bold text-slate-500">
              关闭窗口
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className={`fixed bottom-8 left-1/2 -translate-x-1/2 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-4 z-[100] max-w-[90%] md:max-w-lg border animate-in fade-in slide-in-from-bottom-8 ${
          error.type === 'quota' ? 'bg-amber-600 border-amber-400/50' : 'bg-red-600 border-red-400/50'
        }`}>
          {error.type === 'quota' ? <History className="w-6 h-6 shrink-0" /> : <AlertCircle className="w-6 h-6 shrink-0" />}
          <div className="flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest mb-0.5 opacity-80">
              {error.type === 'quota' ? 'API 配额已耗尽' : '服务通知'}
            </p>
            <p className="text-sm font-bold leading-tight">{error.message}</p>
            {error.type === 'quota' && (
              <div className="mt-2 flex gap-3">
                <a href="https://aistudio.google.com/app/plan" target="_blank" className="text-[10px] bg-black/20 hover:bg-black/40 px-2 py-1 rounded flex items-center gap-1">
                  查看配额限制 <ExternalLink size={10} />
                </a>
              </div>
            )}
          </div>
          <button onClick={() => setError(null)} className="p-1 hover:bg-black/20 rounded-lg">
            <X size={20} />
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
