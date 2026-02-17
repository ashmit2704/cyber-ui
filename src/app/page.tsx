'use client'

import Image from "next/image";
import { geo } from "./fonts";
import { useEffect, useRef, useState } from "react";

type Lang = 'AUS' | 'ENG'

export default function Home() {
  const [language, setLanguage] = useState<Lang>('ENG');
  const [isListening, setIsListening] = useState(false);

  const changeLanguage = (languageToChange: Lang) => {
    setLanguage(languageToChange)
  }

  // ── Bracket positioning ───────────────────────────────────────────────────
  const textRef = useRef<HTMLDivElement>(null);
  const [bracketOffset, setBracketOffset] = useState({ top: 0, bottom: 0, left: 0, right: 0 });

  useEffect(() => {
    const updateBrackets = () => {
      if (textRef.current) {
        const rect = textRef.current.getBoundingClientRect();
        setBracketOffset({
          top: rect.top + 50,
          bottom: window.innerHeight - rect.bottom + 50,
          left: rect.left - 32,
          right: window.innerWidth - rect.right - 32,
        });
      }
    };
    updateBrackets();
    window.addEventListener('resize', updateBrackets);
    return () => window.removeEventListener('resize', updateBrackets);
  }, []);

  // ── Canvas visualizer ─────────────────────────────────────────────────────
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const smoothedRef = useRef<Float32Array | null>(null);

  const startAnimationLoop = (canvas: HTMLCanvasElement) => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const ctx2d = canvas.getContext('2d')!;

    const BAR_WIDTH = 8;
    const GAP = 4;
    const STEP = BAR_WIDTH + GAP;
    const SMOOTH_DOWN = 0.82;
    const SMOOTH_UP = 0.55;

    const tick = () => {
      animFrameRef.current = requestAnimationFrame(tick);
      analyser.getByteFrequencyData(dataArray);

      const W = canvas.width;
      const H = canvas.height;
      const maxH = H - 16;
      const midY = H / 2;

      // Total bars that fit on screen
      const totalBars = Math.floor(W / STEP);
      // Half-count: bars on each side of center
      const halfBars = Math.floor(totalBars / 2);

      // Init or resize smoothed array
      if (!smoothedRef.current || smoothedRef.current.length !== halfBars) {
        smoothedRef.current = new Float32Array(halfBars).fill(4);
      }
      const smoothed = smoothedRef.current;

      // Frequency mapping:
      // - index 0 = center bar (loudest / most interesting frequencies)
      // - index halfBars-1 = outermost bar (edge frequencies)
      // We map the MIDDLE of the frequency spectrum to index 0
      // and spread outward — so center reacts to midrange/bass, edges to extremes
      const startBin = 1;
      const endBin = Math.min(700, bufferLength - 1);
      const range = endBin - startBin;

      // Build halfBars raw values, where i=0 is CENTER frequency, i=halfBars-1 is EDGE
      // We achieve this by sampling from the MIDDLE of the bin range outward
      const midBin = startBin + Math.floor(range / 2);

      for (let i = 0; i < halfBars; i++) {
        // i=0 → midBin (center of spectrum), i=halfBars-1 → edges of spectrum
        const offset = Math.floor((i / halfBars) * (range / 2));
        // Average left and right side of spectrum at this offset for richer signal
        const binLeft = Math.max(startBin, midBin - offset);
        const binRight = Math.min(endBin, midBin + offset);
        const value = (dataArray[binLeft] + dataArray[binRight]) / 2;

        const normalized = value / 255;
        const boosted = Math.pow(normalized, 0.65);
        const target = Math.max(4, boosted * maxH);

        const factor = target > smoothed[i] ? SMOOTH_UP : SMOOTH_DOWN;
        smoothed[i] = smoothed[i] * factor + target * (1 - factor);
      }

      // Clear canvas
      ctx2d.clearRect(0, 0, W, H);
      ctx2d.fillStyle = '#171716';

      // Draw center bar
      const centerX = Math.floor(W / 2) - Math.floor(BAR_WIDTH / 2);
      const centerH = smoothed[0];
      ctx2d.fillRect(centerX, midY - centerH / 2, BAR_WIDTH, centerH);

      // Draw left and right bars simultaneously, mirrored from center outward
      for (let i = 1; i < halfBars; i++) {
        const barH = smoothed[i];
        const y = midY - barH / 2;

        // Right side: center + i steps right
        const xRight = centerX + i * STEP;
        if (xRight + BAR_WIDTH <= W) {
          ctx2d.fillRect(xRight, y, BAR_WIDTH, barH);
        }

        // Left side: center - i steps left (mirror)
        const xLeft = centerX - i * STEP;
        if (xLeft >= 0) {
          ctx2d.fillRect(xLeft, y, BAR_WIDTH, barH);
        }
      }
    };

    tick();
  };

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 96;
  };

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const stopAudio = () => {
    cancelAnimationFrame(animFrameRef.current);
    sourceRef.current?.disconnect();
    sourceRef.current = null;
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    analyserRef.current = null;
    smoothedRef.current = null;
    setIsListening(false);
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const startSystemAudio = async () => {
    try {
      const stream = await (navigator.mediaDevices as MediaDevices & {
        getDisplayMedia: (c: MediaStreamConstraints) => Promise<MediaStream>
      }).getDisplayMedia({ video: true, audio: true });

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach(t => t.stop());
        alert('No audio shared. Please tick "Share audio" in the dialog and try again.');
        return;
      }

      stream.getVideoTracks().forEach(t => t.stop());
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.5;
      analyserRef.current = analyser;

      const audioSource = ctx.createMediaStreamSource(stream);
      audioSource.connect(analyser);
      sourceRef.current = audioSource;

      stream.getAudioTracks()[0].onended = stopAudio;
      setIsListening(true);

      requestAnimationFrame(() => {
        if (canvasRef.current) startAnimationLoop(canvasRef.current);
      });
    } catch {
      // User cancelled
    }
  };

  useEffect(() => () => stopAudio(), []);

  return (
    <div className="flex h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black p-12 relative">

      {/* INSTA MUSIC title */}
      <div className={`${geo.className} absolute flex gap-[10vw]`}>
        <div ref={textRef} className="relative flex gap-[10vw]">
          <div className="font-bold z-10" style={{ fontSize: 'clamp(3rem, 16vw, 18rem)' }}>
            INSTA
          </div>
          <div className="font-bold z-50" style={{ fontSize: 'clamp(3rem, 16vw, 18rem)' }}>
            MUSIC
          </div>
        </div>
      </div>

      {/* Corner brackets */}
      <span className="fixed border-t-4 border-l-4 border-[#88fc00] h-7 w-7 z-30"
        style={{ left: bracketOffset.left, top: bracketOffset.top + 20 }} />
      <span className="fixed border-b-4 border-l-4 border-[#88fc00] h-7 w-7 z-30"
        style={{ left: bracketOffset.left, bottom: bracketOffset.bottom + 20 }} />
      <span className="fixed w-7 h-7 border-t-4 border-r-4 border-[#88fc00] z-30"
        style={{ top: bracketOffset.top + 20, right: bracketOffset.right }} />
      <span className="fixed w-7 h-7 border-b-4 border-r-4 border-[#88fc00] z-30"
        style={{ bottom: bracketOffset.bottom + 20, right: bracketOffset.right }} />

      {/* Canvas visualizer */}
      <canvas
        ref={canvasRef}
        className="absolute z-0"
        style={{ top: '48px', left: 0 }}
      />


      <main className="h-full w-full">
        {/* Corner squares */}
        <div className="bg-[#88fc00] h-2 w-2 absolute left-11.5 top-11.5 z-50"></div>
        <div className="bg-[#88fc00] h-2 w-2 absolute right-11.5 top-11.5 z-50"></div>
        <div className="bg-[#88fc00] h-2 w-2 absolute left-11.5 bottom-11.5 z-50"></div>
        <div className="bg-[#88fc00] h-2 w-2 absolute right-11.5 bottom-11.5 z-50"></div>
        {/* Borders */}
        <div className="border-l border-neutral-600 left-12.5 h-[94%] top-5 absolute z-40"></div>
        <div className="border-r border-neutral-600 right-12.5 h-[94%] top-5 absolute z-40"></div>
        <div className="border-t border-neutral-600 left-5 w-[97%] top-12.5 absolute z-40"></div>
        <div className="border-b border-neutral-600 left-5 w-[97%] bottom-12.5 absolute z-40"></div>
        {/* Image */}
        <Image
          src="/Canva-cyber-without-bg.png"
          width={388}
          height={388}
          alt="Cyber Image"
          className="absolute inset-0 m-auto z-10 max-w-[53vh]"
        />
        {/* Header */}
        <div className={`flex justify-between ${geo.className} p-4 pt-3`}>
          <div className="flex justify-between items-center z-30">
            <div
              onClick={isListening ? stopAudio : startSystemAudio}
              className="font-bold text-xl hover:scale-110 cursor-pointer transition-transform"
            >
              {isListening ? 'STOP' : 'PLAY'}
            </div>
            <Image
              src="/headphone2-removebg.png"
              width={40}
              height={40}
              alt="Headphone Image"
            />
            <div className="font-bold text-xl hover:scale-110 cursor-pointer transition-transform">MUSIC</div>
            <div className="ml-10 flex gap-4 text-[#88fc00] text-lg">
              <div className="hover:scale-105 cursor-pointer transition-transform">AUTHORS</div>
              <div className="hover:scale-105 cursor-pointer transition-transform">SET LISTS</div>
              <div className="hover:scale-105 cursor-pointer transition-transform">GENERATE MUSIC</div>
            </div>
          </div>
          <div className="flex gap-4 text-xl items-center z-30">
            <div onClick={() => changeLanguage('AUS')} className={`hover:scale-110 cursor-pointer transition-transform underline-offset-4 ${language === 'AUS' ? 'underline text-[#88fc00]' : ''}`}>AUS</div>
            <div onClick={() => changeLanguage('ENG')} className={`hover:scale-110 cursor-pointer transition-transform underline-offset-4 ${language === 'ENG' ? 'underline text-[#88fc00]' : ''}`}>ENG</div>
          </div>
          <div className="flex items-center">
            <div className="text-xl mr-6 hover:scale-110 cursor-pointer transition-transform z-30">
              <span className="text-[#88fc00]">[ </span>SIGN IN<span className="text-[#88fc00]"> ]</span>
            </div>
            <div className="grid grid-cols-3 gap-1 cursor-pointer group z-30">
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[50ms]"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[100ms]"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[150ms]"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[200ms]"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[250ms]"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[300ms]"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[350ms]"></div>
              <div className="bg-[#88fc00] text-white text-center p-1 shadow-md group-hover:scale-90 transition-all delay-[400ms]"></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}