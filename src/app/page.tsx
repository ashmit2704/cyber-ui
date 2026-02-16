'use client'

import Image from "next/image";
import { geo } from "./fonts";
import { useState } from "react";

type Lang = 'AUS' | 'ENG'

export default function Home() {
  const [language, setLanguage] = useState<Lang>('ENG');

  const changeLanguage = (languageToChange: Lang) => {
    setLanguage(languageToChange)
  }

  return (
    <div className="flex h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black p-12 relative">
      <main className="h-full w-full">
        {/* Squares */}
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
          className="absolute inset-0 m-auto z-0 max-w-[53vh]" 
        />
        {/* Header */}
        <div className={`flex justify-between ${geo.className} p-4 pt-3`}>
          <div className="flex justify-between items-center">
            <div className="font-bold text-xl hover:scale-110 cursor-pointer transition-transform">PLAY</div>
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
            <div className="text-xl mr-6 hover:scale-110 cursor-pointer transition-transform"><span className="text-[#88fc00]">[ </span>SIGN IN<span className="text-[#88fc00]"> ]</span></div>
            <div className="grid grid-cols-3 gap-1 cursor-pointer group">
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
