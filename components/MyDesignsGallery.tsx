/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { SavedDesign } from '../App';
import DesignCard from './DesignCard';
import { BookmarkIcon, XIcon } from './icons';

interface MyDesignsGalleryProps {
  designs: SavedDesign[];
  onLoadDesign: (design: SavedDesign) => void;
  onDeleteDesign: (id: number) => void;
  onClose: () => void;
}

const MyDesignsGallery: React.FC<MyDesignsGalleryProps> = ({ designs, onLoadDesign, onDeleteDesign, onClose }) => {
  return (
    <div className="w-full h-full flex flex-col animate-fade-in bg-gray-900/40">
      <div className="flex-shrink-0 p-6 flex items-center justify-between border-b border-amber-500/10 bg-black/20">
        <div className="flex items-center gap-3">
          <BookmarkIcon className="w-8 h-8 text-amber-400" />
          <div>
            <h2 className="text-2xl font-bold text-gray-100">My Designs</h2>
            <p className="text-gray-400">Your personal gallery of saved tattoo concepts.</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close my designs">
          <XIcon className="w-6 h-6 text-gray-400" />
        </button>
      </div>

      <div className="flex-grow p-8 overflow-y-auto">
        {designs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {designs.map(design => (
              <DesignCard
                key={design.id}
                design={design}
                onLoad={onLoadDesign}
                onDelete={onDeleteDesign}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
            <BookmarkIcon className="w-20 h-20 text-gray-700/50 mb-4" />
            <h3 className="text-2xl font-bold text-gray-400">Your Gallery is Empty</h3>
            <p className="mt-1 max-w-md">
              Create a design, finalize it, and click "Save Design" to add it here for later.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyDesignsGallery;