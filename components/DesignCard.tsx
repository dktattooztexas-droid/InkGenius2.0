/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { SavedDesign } from '../App';
import { TrashIcon } from './icons';

interface DesignCardProps {
  design: SavedDesign;
  onLoad: (design: SavedDesign) => void;
  onDelete: (id: number) => void;
}

const DesignCard: React.FC<DesignCardProps> = ({ design, onLoad, onDelete }) => {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation(); // prevent triggering the onLoad for the whole card
    if (window.confirm('Are you sure you want to delete this design? This action cannot be undone.')) {
      onDelete(design.id);
    }
  };

  return (
    <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg flex flex-col h-full animate-fade-in group cursor-pointer" onClick={() => onLoad(design)}>
      <div className="relative w-full aspect-square bg-black/20 rounded-t-lg overflow-hidden">
        <img src={design.finalImageDataUrl} alt="Saved tattoo design" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
        <p className="absolute bottom-0 left-0 p-3 text-sm text-gray-200 line-clamp-2">{design.prompt}</p>
        <button
          onClick={handleDelete}
          className="absolute top-2 right-2 p-2 bg-black/50 rounded-full text-gray-300 hover:bg-red-500/80 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
          aria-label="Delete design"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>
      <div className="p-4 bg-gray-800 rounded-b-lg">
        <button
          onClick={() => onLoad(design)}
          className="w-full bg-amber-500 hover:bg-amber-600 text-gray-900 font-bold py-3 px-5 rounded-lg transition-colors text-center"
        >
          Load & Edit Design
        </button>
      </div>
    </div>
  );
};

export default DesignCard;