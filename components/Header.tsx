/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { MapPinIcon, TattooMachineIcon, BookmarkIcon } from './icons';

interface HeaderProps {
    onReset: () => void;
    onFindArtist: () => void;
    onShowMyDesigns: () => void;
}

const Header: React.FC<HeaderProps> = ({ onReset, onFindArtist, onShowMyDesigns }) => {
  return (
    <header className="w-full py-4 px-8 border-b border-amber-500/10 bg-black/30 backdrop-blur-sm sticky top-0 z-40">
      <div className="flex items-center justify-between">
          <div 
            className="flex items-center justify-center gap-3 cursor-pointer"
            onClick={onReset}
            title="Start New Design"
          >
              <TattooMachineIcon className="w-8 h-8 text-amber-400" />
              <h1 
                className="text-3xl font-bold tracking-wider text-gray-100" 
                style={{ fontFamily: "'Cinzel', serif" }}
              >
                InkGenius
              </h1>
          </div>
          
          <div className="flex items-center gap-4">
              <button
                onClick={onShowMyDesigns}
                className="flex items-center gap-2 bg-white/10 text-amber-300 font-bold py-2 px-5 rounded-lg transition-colors hover:bg-white/20 hover:text-amber-200"
                title="View your saved designs"
              >
                <BookmarkIcon className="w-5 h-5" />
                My Designs
              </button>
              <button
                onClick={onFindArtist}
                className="flex items-center gap-2 bg-white/10 text-amber-300 font-bold py-2 px-5 rounded-lg transition-colors hover:bg-white/20 hover:text-amber-200"
                title="Find a Tattoo Artist"
              >
                <MapPinIcon className="w-5 h-5" />
                Find an Artist
              </button>
          </div>
      </div>
    </header>
  );
};

export default Header;