/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { TattooMachineIcon, ImageIcon, PaletteIcon, MapPinIcon } from './icons';

interface StartScreenProps {
  onStart: () => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  return (
    <div className="w-full flex-grow flex items-center justify-start p-8 md:p-16 lg:p-24">
      <div className="w-full max-w-3xl mx-auto md:mx-0 text-center md:text-left">
        <div className="flex flex-col items-center md:items-start gap-6 animate-fade-in">
          <h1 
              className="text-5xl font-bold tracking-wider text-gray-100 sm:text-6xl md:text-7xl"
              style={{ fontFamily: "'Cinzel', serif", textShadow: '0 0 15px rgba(217, 119, 6, 0.4)' }}
          >
            Ink Your Vision. <br /> The Ultimate Tattoo Studio, <br />
            <span className="animated-gradient-text">Powered by AI.</span>
          </h1>
          <p className="max-w-xl text-lg text-gray-400 md:text-xl">
            From first spark to final booking, InkGenius is your complete toolkit for creating the perfect tattoo.
          </p>

          <ul className="space-y-4 text-lg text-gray-300 mt-4 text-left">
            <li className="flex items-center gap-4">
              <div className="w-8 h-8 flex-shrink-0 bg-gray-800 rounded-full flex items-center justify-center"><PaletteIcon className="w-5 h-5 text-amber-400" /></div>
              <span><span className="font-bold text-gray-100">Generate Concepts:</span> Describe any idea, get unique designs.</span>
            </li>
            <li className="flex items-center gap-4">
              <div className="w-8 h-8 flex-shrink-0 bg-gray-800 rounded-full flex items-center justify-center"><ImageIcon className="w-5 h-5 text-amber-400" /></div>
              <span><span className="font-bold text-gray-100">Virtual Try-On:</span> See it on your skin before the needle.</span>
            </li>
             <li className="flex items-center gap-4">
              <div className="w-8 h-8 flex-shrink-0 bg-gray-800 rounded-full flex items-center justify-center"><MapPinIcon className="w-5 h-5 text-amber-400" /></div>
              <span><span className="font-bold text-gray-100">Find an Artist:</span> Connect with local talent to make it real.</span>
            </li>
          </ul>

          <div className="mt-8 flex flex-col items-center gap-4">
              <button 
                onClick={onStart} 
                className="bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-5 px-10 text-xl rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner flex items-center gap-3 animate-pulse-subtle"
              >
                  <TattooMachineIcon className="w-7 h-7" />
                  Start Designing
              </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StartScreen;