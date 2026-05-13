
import { Suspense, Component, ErrorInfo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, Environment, ContactShadows, Html } from '@react-three/drei';
import { SessionState } from '../types';
import { Avatar3D } from './Avatar3D';

class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Avatar Load Error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function LoadingPlaceholder() {
  return (
    <Html center>
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-t-cyan-500 border-gray-800 rounded-full animate-spin" />
        <span className="text-cyan-500/50 text-xs font-mono tracking-widest uppercase">Initializing Neural Link...</span>
      </div>
    </Html>
  );
}

function FallbackAvatar({ state }: { state: SessionState }) {
    const isSpeaking = state === 'speaking';
    const isListening = state === 'listening';
    return (
        <div className="flex flex-col items-center justify-center p-8 text-center space-y-8 bg-black/40 backdrop-blur-2xl rounded-[40px] w-full h-full border border-white/5 relative overflow-hidden">
            {/* Animated background particles for fallback */}
            <div className="absolute inset-0 opacity-20">
                {[...Array(15)].map((_, i) => (
                    <motion.div
                        key={i}
                        animate={{
                            y: [-20, 420],
                            opacity: [0, 1, 0]
                        }}
                        transition={{
                            duration: 5 + Math.random() * 5,
                            repeat: Infinity,
                            delay: Math.random() * 5
                        }}
                        className="absolute w-px h-12 bg-gradient-to-b from-transparent via-cyan-400 to-transparent"
                        style={{ left: `${Math.random() * 100}%` }}
                    />
                ))}
            </div>

            <div className="relative w-56 h-56 z-10">
                {/* Outer pulsing ring */}
                <motion.div 
                    animate={{ 
                        scale: [1, 1.25, 1],
                        opacity: [0.1, 0.4, 0.1],
                        rotate: 360
                    }}
                    transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-500/30"
                />
                
                {/* Central Neural Sphere */}
                <motion.div 
                    animate={{ 
                        scale: isSpeaking ? [1, 1.2, 1] : isListening ? [1, 1.08, 1] : 1,
                        boxShadow: isSpeaking 
                            ? ["0 0 30px #ec4899", "0 0 60px #ec4899", "0 0 30px #ec4899"] 
                            : ["0 0 15px #06b6d4", "0 0 40px #06b6d4", "0 0 15px #06b6d4"]
                    }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                    className={`w-full h-full rounded-full flex items-center justify-center border-2 transition-colors duration-700 ${
                        isSpeaking ? 'border-pink-500/60 bg-pink-500/10' : 'border-cyan-500/60 bg-cyan-500/10'
                    }`}
                >
                    <div className="text-8xl drop-shadow-[0_0_20px_rgba(255,255,255,0.6)]">
                        {isSpeaking ? '🔮' : isListening ? '🧬' : '🤖'}
                    </div>
                </motion.div>
            </div>
            
            <div className="space-y-3 z-10">
                <h3 className="text-white font-medium tracking-[0.2em] uppercase text-xs opacity-90">Core Intelligence Active</h3>
                <p className="text-[10px] text-white/40 lowercase font-mono">
                    {isSpeaking ? 'Synthesizing response context...' : isListening ? 'Awaiting vocal frequency...' : 'System standby...'}
                </p>
                <div className="flex justify-center gap-2 pt-3">
                    {[...Array(5)].map((_, i) => (
                        <motion.div
                            key={i}
                            animate={{ 
                                height: isSpeaking ? [6, 24, 6] : isListening ? [6, 12, 6] : 6,
                                opacity: isSpeaking ? 1 : 0.5
                            }}
                            transition={{ duration: 0.3, delay: i * 0.08, repeat: Infinity }}
                            className={`w-1 rounded-full ${isSpeaking ? 'bg-pink-500 shadow-[0_0_10px_#ec4899]' : 'bg-cyan-500'}`}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

interface VisualizerProps {
  state: SessionState;
  getVolume: () => number;
  getFrequencyData: () => Uint8Array | null;
}

export function Visualizer({ state, getVolume, getFrequencyData }: VisualizerProps) {
  const isIdle = state === 'disconnected';
  const isConnecting = state === 'connecting';
  const isListening = state === 'listening';
  const isSpeaking = state === 'speaking';

  return (
    <div className="relative flex items-center justify-center w-[300px] h-[300px] md:w-[600px] md:h-[600px]">
      {/* Background Glow */}
      <AnimatePresence>
        {(isListening || isSpeaking || isConnecting) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ 
              opacity: [0.1, 0.25, 0.1], 
              scale: isSpeaking ? [1, 1.1, 1] : [1, 1.05, 1],
            }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ 
              duration: isSpeaking ? 1.5 : 3, 
              repeat: Infinity,
              ease: "easeInOut" 
            }}
            className={`absolute inset-0 rounded-full blur-[120px] ${
              isConnecting ? 'bg-amber-500/20' : 
              isSpeaking ? 'bg-pink-500/30' : 
              'bg-cyan-500/25'
            }`}
          />
        )}
      </AnimatePresence>

      {/* Main Container - High quality glass effect */}
      <motion.div
        animate={{
          scale: isIdle ? 0.98 : 1,
        }}
        transition={{ duration: 0.8 }}
        className="relative z-10 w-full h-full rounded-[40px] border border-white/10 flex items-center justify-center bg-black shadow-[0_0_100px_rgba(0,0,0,1)] overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-gray-900/50 via-gray-950 to-black z-0" />
        <div className="absolute inset-0 z-10 opacity-10 pointer-events-none mix-blend-overlay" 
             style={{ backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))', backgroundSize: '100% 2px, 3px 100%' }} />

        <ErrorBoundary fallback={<FallbackAvatar state={state} />}>
            <Canvas className="w-full h-full relative z-20" shadows gl={{ alpha: true }}>
                <PerspectiveCamera makeDefault position={[0, 0, 3.5]} fov={35} />
                <Suspense fallback={<LoadingPlaceholder />}>
                    <Avatar3D 
                        state={state} 
                        getVolume={getVolume} 
                        getFrequencyData={getFrequencyData} 
                    />
                </Suspense>
                <Environment preset="studio" blur={1} />
                <ContactShadows opacity={0.4} scale={10} blur={2.5} far={10} resolution={256} color="#000000" />
            </Canvas>
        </ErrorBoundary>

        <div className="absolute bottom-12 left-0 right-0 flex justify-center gap-2 z-30 pointer-events-none">
            {isListening && (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium backdrop-blur-md"
                >
                    Listening...
                </motion.div>
            )}
            {isSpeaking && (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="px-4 py-1.5 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400 text-xs font-medium backdrop-blur-md"
                >
                    AI Assistant
                </motion.div>
            )}
        </div>
      </motion.div>
    </div>
  );
}
