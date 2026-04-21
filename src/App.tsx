/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Activity, Bell, Cpu, Shield, Zap, Settings, Languages } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useCallback } from 'react';
import { SignDetector } from './components/SignDetector';

export default function App() {
  const [detection, setDetection] = useState<{ gesture: string; confidence: number; metrics?: any }>({
    gesture: "جاري التحليل (Analyzing...)",
    confidence: 0
  });

  const handleDetection = useCallback((data: any) => {
    setDetection(data);
  }, []);

  return (
    <div className="flex flex-col h-screen p-6 space-y-6 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-4 glass rounded-3xl shrink-0">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-200">
            M
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">MediSign AI</h1>
            <p className="text-xs text-slate-500 font-medium">نظام الترجمة الفورية للغة الإشارة</p>
          </div>
        </div>

        <div className="hidden md:flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></span>
            <span className="text-sm font-semibold text-slate-700">الكاميرا متصلة</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 bg-blue-500 rounded-full"></span>
            <span className="text-sm font-semibold text-slate-700">Python AI Core Active</span>
          </div>
          <div className="h-8 w-px bg-slate-200 mx-2" />
          <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors">
            <Bell size={20} />
          </button>
          <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors">
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 grid grid-cols-12 gap-6 min-h-0">
        {/* Left Section: Camera View */}
        <div className="col-span-12 lg:col-span-8 relative">
          <SignDetector onDetection={handleDetection} />
          
          {/* Overlay Features */}
          <div className="absolute bottom-8 left-8 right-8 flex justify-between items-end pointer-events-none">
            <div className="bg-black/40 backdrop-blur-md p-5 rounded-2xl border border-white/10 shadow-2xl">
              <div className="flex items-center space-x-2 mb-3">
                <Cpu size={14} className="text-blue-400" />
                <span className="text-[10px] text-blue-300 font-mono uppercase tracking-widest">Hand Metrics (Real-time)</span>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-white/90 text-[11px] font-mono">
                <div className="flex justify-between space-x-4">
                  <span className="text-white/40">Squeeze Intensity</span>
                  <span className="text-green-400">{detection.metrics?.intensity || "0"} cycles</span>
                </div>
                <div className="flex justify-between space-x-4">
                  <span className="text-white/40">Contact Prox.</span>
                  <span className="text-yellow-400">{detection.metrics?.contact_dist || "OFF"}</span>
                </div>
                <div className="flex justify-between space-x-4">
                  <span className="text-white/40">AI-Logic</span>
                  <span className="text-blue-400">Temporal Engine</span>
                </div>
                <div className="flex justify-between space-x-4">
                  <span className="text-white/40">Hand Engine</span>
                  <span className="text-purple-400">Multi-Sync</span>
                </div>
              </div>
            </div>

            <div className="flex space-x-3 items-end h-32">
              {[60, 40, 80, 50, 90, 30].map((h, i) => (
                <motion.div 
                  key={i}
                  initial={{ height: 10 }}
                  animate={{ height: detection.confidence > 0.5 ? h : 10 }}
                  transition={{ 
                    duration: 0.3, 
                    type: "spring",
                    stiffness: 300,
                    delay: i * 0.05
                  }}
                  className={`w-2.5 rounded-full ${i % 2 === 0 ? 'bg-blue-500' : 'bg-blue-500/30'}`} 
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Section: Translation Result */}
        <div className="col-span-12 lg:col-span-4 flex flex-col space-y-6">
          {/* Main Translation Result */}
          <div className="flex-1 glass rounded-[32px] p-8 flex flex-col items-center justify-center text-center">
            <div className="flex items-center space-x-2 mb-6">
                <Languages size={16} className="text-slate-400" />
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">الترجمة الحالية</h3>
            </div>
            
            <AnimatePresence mode="wait">
                <motion.div 
                    key={detection.gesture}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.1 }}
                    className="mb-8"
                >
                    <div className={`text-7xl font-black tracking-tight leading-tight transition-colors duration-300 ${
                        detection.gesture.includes('ألم') ? 'text-red-500' : 
                        detection.gesture.includes('مستشفى') ? 'text-emerald-500' : 
                        'text-blue-600/40' 
                    }`}>
                        {detection.gesture.includes('في انتظار') ? (
                          <div className="text-3xl font-bold opacity-50">في انتظار الحركة...</div>
                        ) : (
                          detection.gesture.split(' ')[0]
                        )}
                    </div>
                </motion.div>
            </AnimatePresence>

            <div className="w-full bg-slate-100/50 rounded-full h-3 mb-4 overflow-hidden border border-slate-200/50">
              <motion.div 
                animate={{ width: `${detection.confidence * 100}%` }}
                className={`${
                    detection.gesture.includes('ألم') ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.4)]' : 
                    detection.gesture.includes('مستشفى') ? 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]' : 
                    'bg-blue-600 shadow-[0_0_12px_rgba(37,99,235,0.4)]'
                } h-full rounded-full transition-all duration-300`} 
              />
            </div>
            <div className="text-sm font-bold text-slate-700">
                استجابة فورية: {Math.round(detection.confidence * 100)}%
            </div>
            <p className="mt-4 text-[10px] text-slate-400 uppercase font-bold tracking-widest">
                Zero-Latency Client Engine Active
            </p>
          </div>

          {/* Activity/Stability Section */}
          <div className="glass rounded-[32px] p-6">
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em] mb-6">مراقبة الجودة</h3>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <Activity size={16} className="text-blue-500" />
                  <span className="text-xs font-bold text-slate-700">استقرار الإشارة</span>
                </div>
                <span className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border transition-colors ${detection.confidence > 0.8 ? 'text-blue-600 bg-blue-50 border-blue-100' : 'text-slate-400 bg-slate-50 border-slate-100'}`}>
                    {detection.confidence > 0.8 ? 'STABLE' : 'CALIBRATING'}
                </span>
              </div>
              
              <div className="h-16 w-full bg-slate-100/30 rounded-2xl flex items-end justify-between p-3 overflow-hidden border border-slate-200/50">
                {[30, 45, 25, 60, 40, 70, 85, 55, 65, 45].map((h, i) => (
                  <motion.div 
                    key={i} 
                    animate={{ height: detection.confidence > 0.1 ? `${h}%` : '10%' }}
                    className="bg-blue-200 w-[7%] rounded-md hover:bg-blue-500 transition-colors" 
                  />
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <Shield size={16} className="text-emerald-500" />
                    <span className="text-xs font-bold text-slate-700">التعرف على المستخدم</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-600 font-bold tracking-widest italic">ACTIVE</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex-1 h-2 bg-slate-100/50 rounded-full overflow-hidden">
                    <div className="bg-emerald-500/50 h-full w-[100%]" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 font-bold italic">Dynamic</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Instructions */}
      <footer className="grid grid-cols-1 md:grid-cols-2 gap-6 shrink-0">
        <div className="glass rounded-2xl py-4 px-8 flex items-center space-x-6">
          <div className="p-2 bg-blue-50 rounded-lg">
            <Zap size={16} className="text-blue-600" />
          </div>
          <div className="text-xs font-semibold text-slate-600">
            طريقة الإشارة: <span className="text-blue-600">ألم</span> = عصر وإرخاء الأصابع بقوة (تكرار) | <span className="text-blue-600">مستشفى</span> = لمس باطن الكوع بالسبابة
          </div>
        </div>

        <div className="glass rounded-2xl py-4 px-8 flex items-center justify-end space-x-4">
          <button className="bg-blue-600 text-white px-8 py-2 rounded-full text-xs font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95">
            بدء التشخيص الكامل
          </button>
        </div>
      </footer>
    </div>
  );
}

