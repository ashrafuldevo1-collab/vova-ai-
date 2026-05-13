import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SessionState } from '../types';

// Using a ultra-reliable high-quality model from GitHub which has open CORS
const MODEL_URL = "https://raw.githubusercontent.com/pmndrs/drei-assets/master/ccm.glb";

interface Avatar3DProps {
  state: SessionState;
  getVolume: () => number;
  getFrequencyData: () => Uint8Array | null;
}

export function Avatar3D({ state, getVolume, getFrequencyData }: Avatar3DProps) {
  const { scene } = useGLTF(MODEL_URL); 
  const group = useRef<THREE.Group>(null);
  
  // Find the skinned mesh with morph targets
  const headMesh = useMemo(() => {
    let mesh: THREE.SkinnedMesh | null = null;
    scene.traverse((child) => {
      if (child instanceof THREE.SkinnedMesh && child.morphTargetInfluences) {
        mesh = child;
      }
    });
    return mesh;
  }, [scene]);

  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';

  // Refs for tracking states across frames
  const blinkState = useRef({ nextBlink: 0, isBlinking: false });
  const mouthState = useRef({ currentOpen: 0 });

  useFrame((stateFrame) => {
    const time = stateFrame.clock.getElapsedTime();
    const volume = getVolume();

    // 1. Natural Breathing & Idle Motion
    if (group.current) {
      // Subtle swaying
      group.current.rotation.y = Math.sin(time * 0.3) * 0.05;
      group.current.rotation.x = Math.sin(time * 0.2) * 0.02;
      
      // Chest breathing (RPM models have a neck/spine rig, but we can jiggle the group or scale slightly)
      group.current.position.y = -0.5 + Math.sin(time * 0.8) * 0.01;
    }

    if (headMesh && headMesh.morphTargetDictionary && headMesh.morphTargetInfluences) {
      const dict = headMesh.morphTargetDictionary;
      const influences = headMesh.morphTargetInfluences;

      // 2. Automatic Blinking
      if (time > blinkState.current.nextBlink) {
        blinkState.current.isBlinking = true;
        if (time > blinkState.current.nextBlink + 0.12) {
          blinkState.current.isBlinking = false;
          blinkState.current.nextBlink = time + 3 + Math.random() * 4;
        }
      }
      
      const eyeBlinkIndex = dict['eyeBlinkLeft'] ?? dict['eyesClosed'];
      const eyeBlinkRightIndex = dict['eyeBlinkRight'] ?? dict['eyesClosed'];
      const blinkVal = blinkState.current.isBlinking ? 1 : 0;
      if (eyeBlinkIndex !== undefined) influences[eyeBlinkIndex] = THREE.MathUtils.lerp(influences[eyeBlinkIndex], blinkVal, 0.5);
      if (eyeBlinkRightIndex !== undefined) influences[eyeBlinkRightIndex] = THREE.MathUtils.lerp(influences[eyeBlinkRightIndex], blinkVal, 0.5);

      // 3. Realistic Lip Sync
      if (isSpeaking) {
        // Map volume to major mouth shapes
        const targetOpen = volume * 1.5; 
        mouthState.current.currentOpen += (targetOpen - mouthState.current.currentOpen) * 0.6;
        
        // Common morph targets across different standards (RPM, ARKit, VRM)
        const jawOpenIdx = dict['jawOpen'] ?? dict['mouthOpen'] ?? dict['MouthOpen'];
        const visemeAAIdx = dict['viseme_AA'] ?? dict['mouthOpen'] ?? dict['A'];
        const visemeOIdx = dict['viseme_O'] ?? dict['mouthPucker'] ?? dict['O'];
        
        if (jawOpenIdx !== undefined) influences[jawOpenIdx] = mouthState.current.currentOpen * 0.8;
        if (visemeAAIdx !== undefined && visemeAAIdx !== jawOpenIdx) influences[visemeAAIdx] = mouthState.current.currentOpen * 0.5;
        
        // Frequency-based mouth shape adjustment
        const freq = getFrequencyData();
        if (freq && visemeOIdx !== undefined) {
             const highEnergy = freq[60] + freq[80] + freq[100];
             influences[visemeOIdx] = THREE.MathUtils.lerp(influences[visemeOIdx], highEnergy / 500, 0.3);
        }
      } else {
        // Reset mouth
        const jawOpenIdx = dict['jawOpen'] ?? dict['mouthOpen'] ?? dict['MouthOpen'];
        const visemeAAIdx = dict['viseme_AA'] ?? dict['mouthOpen'] ?? dict['A'];
        if (jawOpenIdx !== undefined) influences[jawOpenIdx] = THREE.MathUtils.lerp(influences[jawOpenIdx], 0, 0.2);
        if (visemeAAIdx !== undefined) influences[visemeAAIdx] = THREE.MathUtils.lerp(influences[visemeAAIdx], 0, 0.2);
      }

      // 4. Expression adjustment (Smile for friendly vibe)
      const mouthSmileIdx = dict['mouthSmile'];
      if (mouthSmileIdx !== undefined) {
          influences[mouthSmileIdx] = isListening ? 0.3 : 0.1;
      }
    }
  });

  return (
    <group ref={group} position={[0, -4.5, 0]} scale={[4, 4, 4]}>
      <primitive object={scene} />
      
      {/* Cinematic Lighting specifically for the human face */}
      <spotLight 
        position={[2, 3, 4]} 
        intensity={3} 
        angle={0.4} 
        penumbra={1} 
        color="#ffffff" 
        castShadow
      />
      <pointLight position={[-3, 2, 2]} intensity={1} color="#ec4899" />
      <pointLight position={[3, 1, 2]} intensity={1} color="#06b6d4" />
      <ambientLight intensity={0.5} />
    </group>
  );
}

// Preloading is disabled to allow the component-level Error Boundary to handle fetch failures gracefully
// useGLTF.preload(MODEL_URL);
