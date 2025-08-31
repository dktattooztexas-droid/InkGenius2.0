/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Artist } from '../services/geminiService';
import { MapPinIcon, XIcon, AtSymbolIcon, UploadIcon } from './icons';
import ArtistCard from './ArtistCard';
import Spinner from './Spinner';
import ArtistFilterPanel from './ArtistFilterPanel';

type GroundingChunk = { web: { uri: string; title: string; } };

interface ArtistFinderProps {
    onClose: () => void;
    onFindArtists: (location: string, styles: string[], radius: number) => Promise<void>;
    onFindArtistByUrlOrHandle: (query: string) => void;
    onFindArtistByImage: (file: File) => void;
    foundArtists: Artist[];
    citations: GroundingChunk[];
    isFinding: boolean;
    error: string | null;
    clearError: () => void;
    onSelectArtist: (artist: Artist) => void;
    onFindMoreArtists: () => void;
    isFindingMore: boolean;
}

const TATTOO_STYLES = [
    'Fine Line', 'Realism', 'Japanese', 'Minimalist', 'American Traditional', 'Blackwork', 'Geometric', 'Watercolor', 'Tribal', 'Neo-Traditional'
];

const ArtistFinder: React.FC<ArtistFinderProps> = ({ onClose, onFindArtists, onFindArtistByUrlOrHandle, onFindArtistByImage, foundArtists, citations, isFinding, error, clearError, onSelectArtist, onFindMoreArtists, isFindingMore }) => {
    const [location, setLocation] = useState('');
    const [styles, setStyles] = useState<string[]>([]);
    const [radius, setRadius] = useState<number>(25);
    const [artistProfileQuery, setArtistProfileQuery] = useState('');
    const artistImageUploaderRef = useRef<HTMLInputElement>(null);
    const [sortOrder, setSortOrder] = useState<'default' | 'experience'>('default');
    const [filterBooksOpen, setFilterBooksOpen] = useState<boolean>(false);


    useEffect(() => {
        // Clear previous errors when the component mounts or inputs change
        clearError();
    }, [location, styles, radius, artistProfileQuery, clearError]);

    const filteredAndSortedArtists = useMemo(() => {
        let artists = [...foundArtists];

        // Filter
        if (filterBooksOpen) {
            artists = artists.filter(artist => artist.bookingStatus?.toLowerCase().includes('open'));
        }

        // Sort
        if (sortOrder === 'experience') {
            artists.sort((a, b) => (b.yearsExperience ?? 0) - (a.yearsExperience ?? 0));
        }
        
        return artists;
    }, [foundArtists, sortOrder, filterBooksOpen]);

    const handleSubmitLocation = (e: React.FormEvent) => {
        e.preventDefault();
        setSortOrder('default');
        setFilterBooksOpen(false);
        onFindArtists(location, styles, radius);
    };

    const handleSubmitUrl = (e: React.FormEvent) => {
        e.preventDefault();
        onFindArtistByUrlOrHandle(artistProfileQuery);
    };

    const handleArtistImageSelect = (files: FileList | null) => {
        if (files && files[0]) {
            onFindArtistByImage(files[0]);
        }
    };

    const handleStyleToggle = (style: string) => {
        setStyles(prev =>
            prev.includes(style)
                ? prev.filter(s => s !== style)
                : [...prev, style]
        );
    };
    
    return (
        <div className="w-full h-full flex flex-col animate-fade-in bg-gray-900/40">
            <div className="flex-shrink-0 p-6 flex items-center justify-between border-b border-amber-500/10 bg-black/20">
                <div className="flex items-center gap-3">
                    <MapPinIcon className="w-8 h-8 text-amber-400" />
                    <div>
                        <h2 className="text-2xl font-bold text-gray-100">Artist Finder</h2>
                        <p className="text-gray-400">Discover top-rated tattoo artists near you.</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close artist finder">
                    <XIcon className="w-6 h-6 text-gray-400" />
                </button>
            </div>

            <div className="p-6 border-b border-amber-500/10 bg-black/20">
              <form onSubmit={handleSubmitLocation} className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                          <label htmlFor="artist-finder-location" className="block text-sm font-medium text-gray-300 mb-2">Location</label>
                          <div className="relative">
                              <MapPinIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"/>
                              <input
                                  id="artist-finder-location"
                                  type="text"
                                  value={location}
                                  onChange={(e) => setLocation(e.target.value)}
                                  placeholder="Enter your City"
                                  className="w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 pl-10 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                                  disabled={isFinding}
                                  required
                              />
                          </div>
                      </div>
                      <div>
                          <label htmlFor="finder-radius-slider" className="flex justify-between text-sm font-medium text-gray-300 mb-2">
                              <span>Search Radius</span>
                              <span className="font-bold text-amber-400">{radius} miles</span>
                          </label>
                          <input
                              id="finder-radius-slider"
                              type="range"
                              min="1"
                              max="100"
                              step="1"
                              value={radius}
                              onChange={(e) => setRadius(parseInt(e.target.value, 10))}
                              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-amber-500 mt-3"
                              aria-label="Search radius in miles"
                              disabled={isFinding}
                          />
                      </div>
                  </div>
                   <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                        Tattoo Style(s) <span className="text-gray-400 font-normal">(optional)</span>
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                        {TATTOO_STYLES.map(style => (
                            <button
                                key={style}
                                type="button"
                                onClick={() => handleStyleToggle(style)}
                                disabled={isFinding}
                                className={`py-2 px-1 text-center rounded-lg text-sm font-semibold transition-all duration-200 active:scale-95 ${
                                    styles.includes(style)
                                    ? 'bg-gradient-to-br from-amber-600 to-amber-500 text-white shadow-md shadow-amber-500/20' 
                                    : 'bg-white/10 hover:bg-white/20 text-gray-200'
                                }`}
                            >
                                {style}
                            </button>
                        ))}
                    </div>
                  </div>
                   <div className="w-full pt-2">
                      <button 
                          type="submit"
                          className="w-full bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-6 rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner disabled:from-gray-600 disabled:to-gray-500 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed disabled:transform-none"
                          disabled={isFinding || !location.trim()}
                      >
                          {isFinding ? 'Searching...' : 'Find Artists by Location'}
                      </button>
                  </div>
              </form>

              <div className="relative flex py-4 items-center">
                  <div className="flex-grow border-t border-gray-700"></div>
                  <span className="flex-shrink mx-4 text-gray-500 font-semibold text-xs">OR</span>
                  <div className="flex-grow border-t border-gray-700"></div>
              </div>

              <div className="space-y-3">
                  <label htmlFor="artist-finder-url" className="block text-sm font-medium text-gray-300">Find a Specific Artist</label>
                  <form onSubmit={handleSubmitUrl} className="w-full flex flex-col gap-3">
                      <div className="relative">
                          <AtSymbolIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"/>
                          <input
                              id="artist-finder-url"
                              type="text"
                              value={artistProfileQuery}
                              onChange={(e) => setArtistProfileQuery(e.target.value)}
                              placeholder="URL or social media handle (e.g., @artistname)"
                              className="w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 pl-10 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                              disabled={isFinding}
                          />
                      </div>
                      <button
                          type="submit"
                          className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed"
                          disabled={isFinding || !artistProfileQuery.trim()}
                      >
                         Find by URL / Handle
                      </button>
                  </form>
                   <div className="relative flex items-center">
                    <div className="flex-grow border-t border-gray-700"></div>
                    <span className="flex-shrink mx-2 text-gray-500 text-xs">OR</span>
                    <div className="flex-grow border-t border-gray-700"></div>
                  </div>
                  <input type="file" ref={artistImageUploaderRef} className="hidden" accept="image/*" onChange={(e) => handleArtistImageSelect(e.target.files)} />
                  <button
                      onClick={() => artistImageUploaderRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed"
                      disabled={isFinding}
                  >
                      <UploadIcon className="w-5 h-5"/> Upload Screenshot
                  </button>
              </div>
            </div>
            
            {/* Results */}
            <div className="flex-grow p-8 overflow-y-auto">
                {isFinding && !foundArtists.length && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <Spinner />
                        <p className="mt-4 text-gray-400">Scouting for artists...</p>
                    </div>
                )}
                
                {error && <p className="text-red-400 text-center text-lg">{error}</p>}
                
                {!isFinding && foundArtists.length === 0 && !error &&(
                     <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
                        <MapPinIcon className="w-20 h-20 text-gray-700/50 mb-4" />
                        <h3 className="text-2xl font-bold text-gray-400">Ready to Find Your Artist?</h3>
                        <p className="mt-1 max-w-md">Use the form above to search for professional tattoo artists by location and style.</p>
                    </div>
                )}

                {foundArtists.length > 0 && (
                    <>
                        <ArtistFilterPanel
                            sortOrder={sortOrder}
                            setSortOrder={setSortOrder}
                            filterBooksOpen={filterBooksOpen}
                            setFilterBooksOpen={setFilterBooksOpen}
                            filteredCount={filteredAndSortedArtists.length}
                            totalCount={foundArtists.length}
                        />
                        <div className="flex flex-col gap-8">
                           {filteredAndSortedArtists.length > 0 ? (
                                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {filteredAndSortedArtists.map((artist, index) => (
                                        <ArtistCard key={`${artist.artistName}-${index}`} artist={artist} onSelectArtist={onSelectArtist} />
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-10 text-gray-500">
                                    <h3 className="text-xl font-semibold">No artists match your filters.</h3>
                                    <p>Try adjusting your filter settings.</p>
                                </div>
                            )}
                            <div className="text-center">
                               <button
                                    onClick={onFindMoreArtists}
                                    disabled={isFindingMore || isFinding}
                                    className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-8 rounded-lg transition-colors text-base disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed"
                                >
                                    {isFindingMore ? 'Finding more...' : 'Find More Artists'}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {citations.length > 0 && (
                <div className="flex-shrink-0 text-center p-4 border-t border-gray-700">
                    <p className="text-xs text-gray-500">Information sourced from:</p>
                    <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-1">
                        {citations.map((citation, index) => (
                            <a key={index} href={citation.web.uri} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-400 hover:text-amber-400 transition-colors" title={citation.web.title}>
                                { (new URL(citation.web.uri)).hostname }
                            </a>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ArtistFinder;