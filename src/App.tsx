/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Power, Mic, MicOff, Info, Github, User, X, Sliders } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { useLiveSession } from './hooks/useLiveSession';
import { Visualizer } from './components/Visualizer';
import { PersonalitySettings } from './types';

const DEFAULT_SETTINGS: PersonalitySettings = {
  sassiness: 60,
  flirtiness: 50,
  wit: 70,
};

export default function App() {
  const [settings, setSettings] = useState<PersonalitySettings>(() => {
    const saved = localStorage.getItem('nova_personality');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });
  const [showProfile, setShowProfile] = useState(false);
  
  const { state, error, startSession, stopSession, getVolume, getFrequencyData } = useLiveSession();

  const isConnected = state !== 'disconnected';

  useEffect(() => {
    localStorage.setItem('nova_personality', JSON.stringify(settings));
  }, [settings]);

  const toggleSession = () => {
    if (isConnected) {
      stopSession();
    } else {
      startSession(settings);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-pink-500/30 overflow-hidden font-sans">
      {/* Background Ambient Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-pink-900/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-900/10 blur-[120px] rounded-full" />
      </div>

      {/* Header */}
      <header className="relative z-50 p-6 flex items-center justify-between">
        <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 to-amber-500 flex items-center justify-center">
                <span className="font-bold text-lg">N</span>
            </div>
            <h1 className="text-xl font-display font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                Nova Live
            </h1>
        </div>
        <div className="flex items-center space-x-4">
            <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowProfile(true)}
                className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors"
            >
                <User className="w-5 h-5 text-pink-400" />
            </motion.button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center justify-center pt-10 md:pt-20 px-6">
        <Visualizer 
            state={state} 
            getVolume={getVolume}
            getFrequencyData={getFrequencyData}
        />

        <div className="mt-12 text-center max-w-md">
            <AnimatePresence mode="wait">
                <motion.div
                    key={state}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                >
                    <h2 className="text-3xl md:text-4xl font-display font-bold tracking-tighter">
                        {state === 'disconnected' && "Ready to talk?"}
                        {state === 'connecting' && "Waking her up..."}
                        {state === 'listening' && "She's listening..."}
                        {state === 'speaking' && "Nova's speaking"}
                    </h2>
                    <p className="text-gray-400 text-lg">
                        {state === 'disconnected' && "Nova's waiting. Don't be shy."}
                        {state === 'connecting' && "Wait a sec, I'm getting her... "}
                        {state === 'listening' && "Say something bold."}
                        {state === 'speaking' && "Pay attention, she doesn't repeat herself."}
                    </p>
                </motion.div>
            </AnimatePresence>
        </div>

        {/* Action Button */}
        <div className="mt-16 relative">
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleSession}
                className={`relative z-20 group flex items-center justify-center w-24 h-24 rounded-full transition-all duration-500 ${
                    isConnected 
                    ? 'bg-red-500/20 border-2 border-red-500 text-red-500' 
                    : 'bg-white/10 border-2 border-white/20 text-white hover:border-pink-500 hover:text-pink-500'
                }`}
            >
                {isConnected ? (
                    <MicOff className="w-10 h-10 group-hover:animate-pulse" />
                ) : (
                    <Power className="w-10 h-10" />
                )}
                
                {/* Button Glow Effects */}
                {!isConnected && (
                    <div className="absolute inset-0 rounded-full bg-pink-500/0 group-hover:bg-pink-500/10 blur-xl transition-all duration-300" />
                )}
            </motion.button>
            
            {/* Status Indicator */}
            {isConnected && (
                <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full border-4 border-black"
                />
            )}
        </div>

        {error && (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-8 p-4 bg-red-900/20 border border-red-500/50 rounded-xl text-red-400 text-sm max-w-sm text-center"
            >
                {error}
            </motion.div>
        )}
      </main>

      {/* Profile/Personality Sidebar/Modal */}
      <AnimatePresence>
        {showProfile && (
            <>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setShowProfile(false)}
                    className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60]"
                />
                <motion.div
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-gray-900 border-l border-white/10 z-[70] overflow-y-auto p-8"
                >
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-2xl font-display font-bold">Nova's Profile</h3>
                        <button 
                            onClick={() => setShowProfile(false)}
                            className="p-2 hover:bg-white/5 rounded-full"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Avatar Display */}
                    <div className="flex flex-col items-center mb-10">
                        <div className="relative w-32 h-32 mb-4">
                            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-amber-500 animate-pulse blur-xl opacity-50" />
                            <div className="relative w-full h-full rounded-full border-2 border-white/20 overflow-hidden bg-gray-800 flex items-center justify-center">
                                {/* Simulated Avatar */}
                                <div className="absolute inset-x-0 bottom-0 top-[30%] bg-gradient-to-t from-black/80 to-transparent z-10" />
                                <div className="w-16 h-16 bg-pink-500/20 rounded-full blur-2xl" />
                                <User className="w-16 h-16 text-white/20" />
                                {/* Overlay sparkles/tech dots */}
                                <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 opacity-30">
                                    {[...Array(16)].map((_, i) => (
                                        <div key={i} className="border-[0.5px] border-white/10" />
                                    ))}
                                </div>
                            </div>
                        </div>
                        <h4 className="text-xl font-bold">Nova</h4>
                        <p className="text-pink-400 text-sm font-medium">Cyber AI Assistant</p>
                    </div>

                    {/* Personality Sliders */}
                    <div className="space-y-8">
                        <div className="flex items-center space-x-2 text-gray-400 mb-2">
                            <Sliders className="w-4 h-4" />
                            <span className="text-sm font-semibold uppercase tracking-wider">Personality Core</span>
                        </div>

                        <SliderField 
                            label="Sassiness" 
                            value={settings.sassiness} 
                            onChange={(v) => setSettings(s => ({...s, sassiness: v}))}
                            color="from-pink-500 to-rose-600"
                        />
                        <SliderField 
                            label="Flirtiness" 
                            value={settings.flirtiness} 
                            onChange={(v) => setSettings(s => ({...s, flirtiness: v}))}
                            color="from-amber-400 to-orange-500"
                        />
                        <SliderField 
                            label="Wit" 
                            value={settings.wit} 
                            onChange={(v) => setSettings(s => ({...s, wit: v}))}
                            color="from-cyan-400 to-blue-500"
                        />
                    </div>

                    <div className="mt-12 p-6 rounded-2xl bg-white/5 border border-white/10">
                        <p className="text-sm text-gray-400 italic leading-relaxed">
                            "Adjust my vibe to suit your mood. Just remember, I'm unpredictable even at zero sass."
                        </p>
                    </div>
                </motion.div>
            </>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <footer className="fixed bottom-0 left-0 right-0 p-6 flex justify-center opacity-40 text-xs">
        <p>© 2026 Powered by Gemini 3.1 Flash</p>
      </footer>
    </div>
  );
}

function SliderField({ label, value, onChange, color }: { label: string, value: number, onChange: (v: number) => void, color: string }) {
    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-gray-300">{label}</label>
                <span className="text-xs font-mono text-white/60 bg-white/5 px-2 py-1 rounded">{value}%</span>
            </div>
            <div className="relative h-2 w-full bg-gray-800 rounded-full overflow-hidden group">
                <motion.div 
                    initial={false}
                    animate={{ width: `${value}%` }}
                    className={`absolute inset-y-0 left-0 bg-gradient-to-r ${color}`}
                />
                <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={value} 
                    onChange={(e) => onChange(parseInt(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
            </div>
        </div>
    );
}

