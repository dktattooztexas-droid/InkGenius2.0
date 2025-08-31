/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { Artist } from '../services/geminiService';
import { StarIcon, BriefcaseIcon, CalendarDaysIcon } from './icons';

interface ArtistCardProps {
    artist: Artist;
    onSelectArtist: (artist: Artist) => void;
}

const ArtistCard: React.FC<ArtistCardProps> = ({ artist, onSelectArtist }) => {
    const bookingStatusLower = artist.bookingStatus?.toLowerCase();
    const isBooksOpen = bookingStatusLower?.includes('open');

    return (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-5 flex flex-col h-full animate-fade-in">
            <div className="flex-grow">
                <h5 className="text-xl font-bold text-amber-400">{artist.artistName}</h5>
                <p className="text-sm text-gray-400 mb-3 font-semibold">{artist.studioName}</p>
                
                <div className="flex flex-wrap gap-x-4 gap-y-2 mb-4 text-sm">
                    {artist.bookingStatus && (
                        <div className="flex items-center gap-2 font-semibold" title="Booking Status">
                            <CalendarDaysIcon className="w-5 h-5 text-gray-400" />
                            <span className={isBooksOpen ? 'text-green-400' : 'text-gray-400'}>
                                {artist.bookingStatus}
                            </span>
                        </div>
                    )}
                    {artist.yearsExperience != null && (
                        <div className="flex items-center gap-2 font-semibold" title="Years of Experience">
                            <BriefcaseIcon className="w-5 h-5 text-gray-400" />
                            <span className="text-gray-300">
                                {artist.yearsExperience} {artist.yearsExperience === 1 ? 'year' : 'years'} exp.
                            </span>
                        </div>
                    )}
                </div>

                {artist.specialties?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                        {artist.specialties.map((spec, index) => (
                            <span key={index} className="bg-amber-400/10 text-amber-300 text-xs font-semibold px-2.5 py-1 rounded-full">
                                {spec}
                            </span>
                        ))}
                    </div>
                )}

                <p className="text-gray-300 text-base mb-4">{artist.styleDescription}</p>

                {artist.ratingSummary && (
                    <div className="flex items-start gap-2.5 text-sm text-gray-400 border-t border-gray-700/60 pt-3">
                        <StarIcon className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-px" />
                        <p>{artist.ratingSummary}</p>
                    </div>
                )}
            </div>
            <button
                onClick={() => onSelectArtist(artist)}
                className="mt-4 inline-flex items-center justify-center gap-2 w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-5 rounded-lg transition-colors"
            >
                View Sources & Contact
            </button>
        </div>
    );
};

export default ArtistCard;