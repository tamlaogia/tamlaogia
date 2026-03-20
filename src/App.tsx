/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Music, 
  Upload, 
  Bell, 
  Zap, 
  RotateCcw, 
  Settings2
} from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  // Music Player State
  const [musicTrack, setMusicTrack] = useState<{ name: string; url: string } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);

  // Zen Mode State
  const [moSound, setMoSound] = useState<string | null>(null);
  const [chuongSound, setChuongSound] = useState<string | null>(null);
  const [level, setLevel] = useState(() => {
    const saved = localStorage.getItem('zen_level');
    return saved ? parseInt(saved) : 10;
  });
  const [reps, setReps] = useState(() => {
    const saved = localStorage.getItem('zen_reps');
    return saved ? parseInt(saved) : 3;
  });
  const [currentSecond, setCurrentSecond] = useState(0);
  const [currentPhase, setCurrentPhase] = useState(0); // 0: Hít, 1: Nén, 2: Thở, 3: Giữ
  const [currentCycle, setCurrentCycle] = useState(0);
  const [isZenActive, setIsZenActive] = useState(false);

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('zen_level', level.toString());
  }, [level]);

  useEffect(() => {
    localStorage.setItem('zen_reps', reps.toString());
  }, [reps]);

  const phases = [
    { name: 'Hít vào', hasMo: true, color: 'text-emerald-500' },
    { name: 'Nén lại', hasMo: false, color: 'text-amber-500' },
    { name: 'Thở ra', hasMo: true, color: 'text-blue-500' },
    { name: 'Giữ hơi', hasMo: false, color: 'text-purple-500' }
  ];

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const moAudioRef = useRef<HTMLAudioElement | null>(null);
  const chuongAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const moInputRef = useRef<HTMLInputElement>(null);
  const chuongInputRef = useRef<HTMLInputElement>(null);
  const zenTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Handle file upload for Music
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.type.startsWith('audio/')) {
      const url = URL.createObjectURL(file);
      setMusicTrack({
        name: file.name.replace(/\.[^/.]+$/, ""),
        url
      });
    }
  };

  // Zen Sound Uploads
  const handleMoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setMoSound(URL.createObjectURL(file));
  };

  const handleChuongUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setChuongSound(URL.createObjectURL(file));
  };

  // Zen Logic
  const startZen = () => {
    if (!moSound && !chuongSound) {
      alert("Vui lòng nạp tiếng Mõ và tiếng Chuông để bắt đầu!");
      return;
    }
    setIsZenActive(true);
    setCurrentSecond(0);
    setCurrentPhase(0);
    setCurrentCycle(0);

    // Start music if track exists
    if (musicTrack) {
      setIsPlaying(true);
      if (audioRef.current) {
        audioRef.current.play().catch(e => console.error("Music play failed", e));
      }
    }
  };

  const stopZen = () => {
    setIsZenActive(false);
    setCurrentSecond(0);
    setCurrentPhase(0);
    // We don't reset currentCycle here so user can see their progress
    if (zenTimerRef.current) clearTimeout(zenTimerRef.current);

    // Stop music
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  useEffect(() => {
    if (!isZenActive) return;

    // Check if all cycles completed
    if (currentCycle >= reps) {
      setIsZenActive(false);
      // Final bell to signal completion
      if (chuongAudioRef.current) {
        chuongAudioRef.current.currentTime = 0;
        chuongAudioRef.current.play().catch(() => {});
      }
      // Stop music as well
      setIsPlaying(false);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      return;
    }

    // Check if we need to move to next cycle
    if (currentPhase >= 4) {
      setCurrentPhase(0);
      setCurrentCycle(prev => prev + 1);
      return;
    }

    // Phase transition logic
    if (currentSecond >= level) {
      // End of a phase: Move to next phase
      // User wants bell when entering 'Nén lại' (from phase 0) and 'Giữ hơi' (from phase 2)
      const isEnteringHoldPhase = currentPhase === 0 || currentPhase === 2;
      
      if (isEnteringHoldPhase && chuongAudioRef.current) {
        chuongAudioRef.current.currentTime = 0;
        chuongAudioRef.current.play().catch(e => console.error("Chuông play failed", e));
      }
      setCurrentSecond(0);
      setCurrentPhase(prev => prev + 1);
      return;
    }

    // Within a phase: Play Mõ every second
    const timer = setTimeout(() => {
      if (phases[currentPhase].hasMo && moAudioRef.current) {
        moAudioRef.current.currentTime = 0;
        moAudioRef.current.play().catch(e => console.error("Mõ play failed", e));
      }
      setCurrentSecond(prev => prev + 1);
    }, 1000);

    zenTimerRef.current = timer;
    return () => clearTimeout(timer);
  }, [isZenActive, currentSecond, currentPhase, currentCycle, level, reps, moSound, chuongSound]);

  // Music Player Logic
  const togglePlay = () => {
    if (!audioRef.current || !musicTrack) return;
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) setDuration(audioRef.current.duration);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) audioRef.current.volume = val;
    if (moAudioRef.current) moAudioRef.current.volume = val;
    if (chuongAudioRef.current) chuongAudioRef.current.volume = val;
    if (val > 0) setIsMuted(false);
  };

  const toggleMute = () => {
    const newMute = !isMuted;
    setIsMuted(newMute);
    if (audioRef.current) audioRef.current.muted = newMute;
    if (moAudioRef.current) moAudioRef.current.muted = newMute;
    if (chuongAudioRef.current) chuongAudioRef.current.muted = newMute;
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (audioRef.current && musicTrack) {
      audioRef.current.src = musicTrack.url;
      if (isPlaying) audioRef.current.play().catch(e => console.error("Playback failed", e));
    }
  }, [musicTrack]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => {
      audio.currentTime = 0;
      audio.play();
    };
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0502] text-white font-sans selection:bg-orange-500/30 overflow-hidden relative">
      {/* Atmospheric Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-orange-900/20 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/10 blur-[100px]" />
      </div>

      <main className="relative z-10 flex-1 flex flex-col overflow-hidden pb-24">
        {/* Header */}
        <header className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Zap size={18} className="text-black" />
            </div>
            <div>
              <h1 className="font-black tracking-tighter text-base leading-none">ĐIỀU TỨC CÔNG</h1>
              <span className="text-[8px] text-orange-500 font-mono tracking-[0.2em] uppercase opacity-80">Super Edition</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => moInputRef.current?.click()}
              className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${moSound ? 'bg-orange-500/10 border-orange-500/30 text-orange-500' : 'bg-zinc-900/50 border-white/5 text-zinc-500'}`}
            >
              <Bell size={18} />
            </button>
            <button 
              onClick={() => chuongInputRef.current?.click()}
              className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${chuongSound ? 'bg-orange-500/10 border-orange-500/30 text-orange-500' : 'bg-zinc-900/50 border-white/5 text-zinc-500'}`}
            >
              <Settings2 size={18} />
            </button>
          </div>
        </header>

        <div className="flex-1 flex flex-col items-center justify-center px-6 overflow-y-auto custom-scrollbar">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md flex flex-col items-center gap-8 py-4"
          >
            {/* Zen Visualizer */}
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
              <motion.div 
                animate={isZenActive ? { 
                  scale: [1, 1.15, 1], 
                  opacity: [0.1, 0.25, 0.1],
                } : {}}
                transition={{ duration: level || 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 bg-orange-500/20 rounded-full blur-[60px] sm:blur-[80px]"
              />
              <div className="relative z-10 w-56 h-56 sm:w-64 sm:h-64 bg-zinc-900/80 backdrop-blur-md rounded-full border-[10px] sm:border-[12px] border-zinc-800/30 flex flex-col items-center justify-center shadow-2xl overflow-hidden">
                <motion.div 
                  animate={isZenActive ? { 
                    backgroundColor: 
                      currentPhase % 4 === 0 ? 'rgba(16, 185, 129, 0.1)' : 
                      currentPhase % 4 === 1 ? 'rgba(245, 158, 11, 0.1)' :
                      currentPhase % 4 === 2 ? 'rgba(59, 130, 246, 0.1)' : 
                      'rgba(168, 85, 247, 0.1)'
                  } : {}}
                  className="absolute inset-0 transition-colors duration-700"
                />
                <div className="relative z-20 flex flex-col items-center">
                  <div className="flex items-baseline justify-center gap-1.5">
                    <span className="text-7xl font-black font-mono tracking-tighter text-white">{currentSecond}</span>
                    <span className="text-zinc-600 text-xl font-bold">/ {level}</span>
                  </div>
                  <p className={`text-[10px] font-black uppercase tracking-[0.3em] mt-3 ${isZenActive ? phases[currentPhase % 4].color : 'text-zinc-500'}`}>
                    {isZenActive ? phases[currentPhase % 4].name : 'Sẵn sàng'}
                  </p>
                  <div className="mt-5 px-5 py-1.5 bg-white/5 rounded-full border border-white/10 text-white/60 font-mono text-[10px] font-black uppercase tracking-widest min-w-[140px] text-center">
                    {isZenActive ? (
                      <span>Chu kỳ: <span className="text-white">{currentCycle + 1}</span> / {reps}</span>
                    ) : (
                      <span className={currentCycle > 0 && currentCycle === reps ? "text-emerald-400" : ""}>
                        {currentCycle === reps && currentCycle > 0 ? "★ Đã hoàn thành ★" : `Đã xong: ${currentCycle} / ${reps}`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Zen Controls */}
            <div className="w-full grid grid-cols-2 gap-4">
              <div className="col-span-2 bg-zinc-900/40 p-6 rounded-[2rem] border border-white/5 backdrop-blur-xl space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Cấp độ</label>
                  <span className="text-orange-500 font-mono font-black text-xl">{level}s</span>
                </div>
                <input 
                  type="range" min="1" max="108" value={level} 
                  onChange={(e) => setLevel(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              <div className="col-span-2 bg-zinc-900/40 p-6 rounded-[2rem] border border-white/5 backdrop-blur-xl space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Chu kỳ</label>
                  <span className="text-orange-500 font-mono font-black text-xl">{reps}</span>
                </div>
                <input 
                  type="range" min="1" max="108" value={reps} 
                  onChange={(e) => setReps(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              <div className="col-span-2 flex gap-4">
                <button 
                  onClick={isZenActive ? stopZen : startZen}
                  disabled={!moSound && !chuongSound}
                  className={`flex-1 py-6 rounded-[2rem] font-black text-xl flex items-center justify-center gap-4 transition-all active:scale-95 ${isZenActive ? 'bg-red-500 text-white shadow-2xl shadow-red-500/30' : 'bg-white text-black shadow-2xl shadow-white/10 disabled:opacity-30'}`}
                >
                  {isZenActive ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} />}
                  {isZenActive ? 'DỪNG' : 'BẮT ĐẦU'}
                </button>
                <button 
                  onClick={() => { stopZen(); setCurrentSecond(0); setCurrentPhase(0); setCurrentCycle(0); }}
                  className="w-20 py-6 rounded-[2rem] bg-zinc-900/50 border border-white/5 text-zinc-500 flex items-center justify-center active:scale-95 transition-all"
                >
                  <RotateCcw size={24} />
                </button>
              </div>

              {/* Integrated Music Controls */}
              <div className="col-span-2 bg-zinc-900/60 p-5 rounded-[2.5rem] border border-white/5 backdrop-blur-xl mt-4">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                    <Music size={20} className={isPlaying ? 'animate-spin-slow' : ''} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black truncate uppercase tracking-tight">
                      {musicTrack ? musicTrack.name : 'Chưa chọn nhạc'}
                    </p>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                      {musicTrack ? 'Nhạc nền' : 'Vui lòng nạp MP3'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-10 h-10 bg-zinc-800 text-zinc-400 rounded-full flex items-center justify-center active:scale-90 transition-all"
                    >
                      <Upload size={16} />
                    </button>
                    <button 
                      onClick={togglePlay}
                      disabled={!musicTrack}
                      className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center active:scale-90 transition-all disabled:opacity-30"
                    >
                      {isPlaying ? <Pause size={18} fill="black" /> : <Play size={18} fill="black" className="ml-0.5" />}
                    </button>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <input 
                    type="range" min="0" max={duration || 0} value={currentTime} onChange={handleSeek} 
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500" 
                  />
                  <div className="flex items-center justify-end">
                    <div className="flex items-center gap-3">
                      <button onClick={toggleMute} className="text-zinc-500">
                        {isMuted || volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      </button>
                      <input 
                        type="range" min="0" max="1" step="0.01" value={isMuted ? 0 : volume} onChange={handleVolumeChange} 
                        className="w-16 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-500" 
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* No Navigation needed for single view */}
      </main>

      {/* Audio Elements */}
      <audio ref={audioRef} onTimeUpdate={handleTimeUpdate} onLoadedMetadata={handleLoadedMetadata} />
      <audio ref={moAudioRef} src={moSound || undefined} />
      <audio ref={chuongAudioRef} src={chuongSound || undefined} />

      {/* Inputs */}
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="audio/*" className="hidden" />
      <input type="file" ref={moInputRef} onChange={handleMoUpload} accept="audio/*" className="hidden" />
      <input type="file" ref={chuongInputRef} onChange={handleChuongUpload} accept="audio/*" className="hidden" />

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
      `}</style>
    </div>
  );
}
