/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { Artist } from '../services/geminiService';
import { XIcon, ExternalLinkIcon, MailIcon } from './icons';

interface ArtistSourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
  artist: Artist | null;
  onStartInquiry: (artist: Artist) => void;
  showInquiryButton: boolean;
}

const ArtistSourcesModal: React.FC<ArtistSourcesModalProps> = ({ isOpen, onClose, artist, onStartInquiry, showInquiryButton }) => {
  if (!isOpen || !artist) return null;

  return (
    <div 
        className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="artist-sources-title"
    >
      <div 
        className="bg-gray-900 border border-amber-500/20 rounded-xl shadow-2xl w-full max-w-lg flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700/50 flex justify-between items-start">
            <div>
                <h2 id="artist-sources-title" className="text-2xl font-bold text-amber-400">{artist.artistName}</h2>
                <p className="text-md text-gray-400 font-semibold">{artist.studioName}</p>
            </div>
            <button onClick={onClose} className="p-2 -m-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close modal">
                <XIcon className="w-6 h-6 text-gray-400" />
            </button>
        </div>
        
        <div className="px-6 py-2 space-y-3">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Available Sources</h3>
            {artist.sources && artist.sources.length > 0 ? (
                artist.sources.map((source, index) => (
                    <a 
                        key={index} 
                        href={source.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 p-4 rounded-lg transition-colors w-full"
                    >
                        <span className="font-semibold text-gray-200 text-lg">{source.type || 'Portfolio'}</span>
                        <ExternalLinkIcon className="w-5 h-5 text-gray-400" />
                    </a>
                ))
            ) : (
                <p className="text-gray-500 italic p-4 text-center">No online sources were found for this artist.</p>
            )}
        </div>

        {artist.contactInfo && artist.contactInfo.length > 0 && (
            <div className="px-6 py-2 space-y-3 border-t border-gray-700/50">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Contact Information</h3>
                {artist.contactInfo.map((contact, index) => {
                    const isEmail = contact.type.toLowerCase() === 'email';
                    const href = isEmail ? `mailto:${contact.value}` : contact.value;
                    return (
                        <a 
                            key={index} 
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 p-4 rounded-lg transition-colors w-full"
                        >
                            <div className="flex flex-col">
                                <span className="font-semibold text-gray-200 text-lg capitalize">{contact.type}</span>
                                <span className="text-sm text-gray-400">{contact.value}</span>
                            </div>
                            <ExternalLinkIcon className="w-5 h-5 text-gray-400" />
                        </a>
                    );
                })}
            </div>
        )}

        {showInquiryButton && (
            <div className="p-6 mt-2 border-t border-gray-700/50">
                <button
                    onClick={() => onStartInquiry(artist)}
                    className="w-full flex items-center justify-center gap-3 bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-4 px-6 rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner text-lg"
                >
                    <MailIcon className="w-6 h-6" />
                    Contact Artist for this Design
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default ArtistSourcesModal;