/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useRef } from 'react';
import { ImageIcon, CameraIcon, MapPinIcon, ChevronDownIcon, MagicWandIcon, BookmarkIcon, AtSymbolIcon, UploadIcon } from './icons';

type AppStep = 'DESIGN' | 'TRY_ON' | 'FINALIZE';
type TattooTransform = { x: number; y: number; scale: number; rotation: number; opacity: number; };

interface ControlPanelProps {
  step: AppStep;
  setStep: React.Dispatch<React.SetStateAction<AppStep>>;
  tattooPrompt: string;
  setTattooPrompt: (prompt: string) => void;
  handleGenerateTattoo: () => void;
  isGenerating: boolean;
  hasGenerated: boolean;
  selectedTattoo: string | null;
  bodyPart: string;
  setBodyPart: (part: string) => void;
  tryOnUploaderRef: React.RefObject<HTMLInputElement>;
  handleSelectTryOnImage: (files: FileList | null) => void;
  tryOnImage: File | null;
  handleRemoveBackground: () => void;
  tattooTransform: TattooTransform;
  setTattooTransform: React.Dispatch<React.SetStateAction<TattooTransform>>;
  handleVirtualTryOn: () => void;
  isTryingOn: boolean;
  finalImage: string | null;
  onSaveDesign: () => void;
  saveButtonText: string;
  artistLocation: string;
  setArtistLocation: (location: string) => void;
  artistStyles: string[];
  setArtistStyles: (styles: string[] | ((prev: string[]) => string[])) => void;
  artistSearchRadius: number;
  setArtistSearchRadius: (radius: number) => void;
  handleFindArtists: () => void;
  isFindingArtists: boolean;
  handleFindArtistByUrlOrHandle: (query: string) => void;
  handleFindArtistByImage: (file: File) => void;
  isFindingSpecificArtist: boolean;
  handleFindMoreArtists: () => void;
  isFindingMoreArtists: boolean;
  foundArtistsCount: number;
  handleReset: () => void;
}

const TATTOO_STYLES = [
    'Fine Line', 'Realism', 'Japanese', 'Minimalist', 'American Traditional', 'Blackwork', 'Geometric', 'Watercolor', 'Tribal', 'Neo-Traditional'
];

const AccordionSection: React.FC<{
  title: string;
  stepNumber: number;
  isActive: boolean;
  isCompleted: boolean;
  isDisabled: boolean;
  onHeaderClick: () => void;
  children: React.ReactNode;
}> = ({ title, stepNumber, isActive, isCompleted, isDisabled, onHeaderClick, children }) => (
  <div className={`border-b border-white/10 transition-all duration-300 ${isDisabled ? 'opacity-40' : ''}`}>
    <button
      onClick={onHeaderClick}
      disabled={isDisabled}
      className="w-full flex items-center justify-between p-5 text-left"
      aria-expanded={isActive}
    >
      <div className="flex items-center gap-4">
        <div className={`flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-lg transition-colors duration-300 ${isActive ? 'bg-amber-500 border-amber-400 text-black' : isCompleted ? 'bg-green-500/50 border-green-400 text-gray-100' : 'bg-gray-700 border-gray-600'}`}>
          {isCompleted && !isActive ? '✓' : stepNumber}
        </div>
        <h3 className={`text-xl font-bold tracking-wide ${isActive ? 'text-amber-400' : 'text-gray-200'}`}>{title}</h3>
      </div>
      <ChevronDownIcon className={`w-6 h-6 text-gray-400 transition-transform duration-300 ${isActive ? 'rotate-180' : ''}`} />
    </button>
    {isActive && (
      <div className="px-5 pb-6 space-y-4 animate-fade-in">
        {children}
      </div>
    )}
  </div>
);

const ControlPanel: React.FC<ControlPanelProps> = (props) => {
  const [artistProfileQuery, setArtistProfileQuery] = useState('');
  const artistImageUploaderRef = useRef<HTMLInputElement>(null);

  const handleStyleToggle = (style: string) => {
    props.setArtistStyles(prev =>
        prev.includes(style)
            ? prev.filter(s => s !== style)
            : [...prev, style]
    );
  };

  const handleArtistImageSelect = (files: FileList | null) => {
    if (files && files[0]) {
      props.handleFindArtistByImage(files[0]);
    }
  };
  
  return (
    <aside className="w-[400px] flex-shrink-0 bg-black/50 border-r border-amber-500/10 shadow-2xl flex flex-col">
      <div className="flex-grow overflow-y-auto">
        
        {/* Step 1: Design */}
        <AccordionSection
          title="Concept"
          stepNumber={1}
          isActive={props.step === 'DESIGN'}
          isCompleted={props.hasGenerated}
          isDisabled={false}
          onHeaderClick={() => props.setStep('DESIGN')}
        >
          <p className="text-sm text-gray-400">Describe the tattoo you want. Be as detailed as you like.</p>
          <form onSubmit={(e) => { e.preventDefault(); props.handleGenerateTattoo(); }} className="w-full flex flex-col gap-3">
              <textarea
                  value={props.tattooPrompt}
                  onChange={(e) => props.setTattooPrompt(e.target.value)}
                  placeholder="e.g., A photorealistic lion with a geometric crown"
                  rows={3}
                  className="bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition w-full resize-none"
                  disabled={props.isGenerating}
              />
              <button 
                  type="submit"
                  className="bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-6 text-base rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner disabled:from-gray-600 disabled:to-gray-500 disabled:shadow-none disabled:cursor-not-allowed disabled:transform-none"
                  disabled={props.isGenerating || !props.tattooPrompt.trim()}
              >
                  {props.isGenerating ? 'Generating...' : 'Generate Designs'}
              </button>
          </form>
        </AccordionSection>

        {/* Step 2: Try-On */}
        <AccordionSection
          title="Virtual Try-On"
          stepNumber={2}
          isActive={props.step === 'TRY_ON'}
          isCompleted={!!props.finalImage}
          isDisabled={!props.selectedTattoo}
          onHeaderClick={() => props.selectedTattoo && props.setStep('TRY_ON')}
        >
          <div>
              <label className="text-sm font-medium text-gray-300 mb-2 block">Body Part</label>
              <div className="grid grid-cols-2 gap-2">
                  {['Arm', 'Forearm', 'Shoulder', 'Hand', 'Back of Hand', 'Leg', 'Calf', 'Back', 'Chest', 'Neck'].map(part => (
                      <button
                          key={part}
                          onClick={() => props.setBodyPart(part)}
                          className={`py-2 px-1 text-center rounded-lg text-sm font-semibold transition-all duration-200 active:scale-95 ${
                              props.bodyPart === part 
                              ? 'bg-gradient-to-br from-amber-600 to-amber-500 text-white shadow-md shadow-amber-500/20' 
                              : 'bg-white/10 hover:bg-white/20 text-gray-200'
                          }`}
                      >
                          {part}
                      </button>
                  ))}
              </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Provide a Photo</label>
            <input type="file" ref={props.tryOnUploaderRef} className="hidden" accept="image/*" onChange={(e) => props.handleSelectTryOnImage(e.target.files)} />
            <div className="flex gap-3">
              <button
                onClick={() => {props.tryOnUploaderRef.current?.removeAttribute('capture'); props.tryOnUploaderRef.current?.click();}}
                className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors"
              >
                  <ImageIcon className="w-5 h-5"/> {props.tryOnImage ? 'Change' : 'Upload'}
              </button>
              <button
                onClick={() => {props.tryOnUploaderRef.current?.setAttribute('capture', 'environment'); props.tryOnUploaderRef.current?.click();}}
                className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors"
              >
                  <CameraIcon className="w-5 h-5"/> Capture
              </button>
            </div>
          </div>
          
          {props.tryOnImage && (
            <div className="animate-fade-in space-y-4 pt-4 border-t border-white/10">
                <p className="text-sm text-gray-400 -mb-2 text-center">Isolate your body part for a better result.</p>
                <button
                    onClick={props.handleRemoveBackground}
                    disabled={props.isTryingOn}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-4 rounded-lg transition-all shadow-md shadow-indigo-500/20 hover:shadow-lg hover:shadow-indigo-500/30 hover:-translate-y-px active:scale-95 active:shadow-inner disabled:bg-gray-600 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed disabled:transform-none"
                >
                    <MagicWandIcon className="w-5 h-5"/>
                    Remove Background
                </button>

                <div className="w-full border-t border-white/10 !mt-6"></div>

                <div>
                    <label htmlFor="opacity-slider" className="flex justify-between text-sm font-medium text-gray-300 mb-1">
                        <span>Tattoo Opacity</span>
                        <span>{Math.round(props.tattooTransform.opacity * 100)}%</span>
                    </label>
                    <input
                        id="opacity-slider"
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.01"
                        value={props.tattooTransform.opacity}
                        onChange={(e) => props.setTattooTransform(prev => ({...prev, opacity: parseFloat(e.target.value)}))}
                        className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-amber-500"
                        aria-label="Tattoo Opacity"
                    />
                </div>
                <p className="text-sm text-gray-400">Use the handles on the image to move, resize, and rotate the tattoo for the perfect fit.</p>
                <button
                    onClick={props.handleVirtualTryOn}
                    disabled={props.isTryingOn}
                    className="w-full bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-6 rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 text-base disabled:from-gray-600 disabled:cursor-not-allowed"
                >
                    {props.isTryingOn ? 'Applying...' : 'Apply Tattoo'}
                </button>
            </div>
          )}
        </AccordionSection>

        {/* Step 3: Finalize */}
        <AccordionSection
          title="Finalize & Find Artist"
          stepNumber={3}
          isActive={props.step === 'FINALIZE'}
          isCompleted={false}
          isDisabled={!props.finalImage}
          onHeaderClick={() => props.finalImage && props.setStep('FINALIZE')}
        >
          <p className="text-sm text-gray-400">Your design is complete! You can save it to your gallery or find an artist.</p>
          <button
            onClick={props.onSaveDesign}
            disabled={props.saveButtonText !== 'Save to My Designs'}
            className="w-full flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md shadow-indigo-500/20 hover:shadow-lg hover:shadow-indigo-500/30 hover:-translate-y-px active:scale-95 active:shadow-inner disabled:bg-green-600 disabled:cursor-not-allowed"
          >
            <BookmarkIcon className="w-5 h-5" />
            {props.saveButtonText}
          </button>
          
          <div className="relative flex py-3 items-center">
            <div className="flex-grow border-t border-gray-600"></div>
            <span className="flex-shrink mx-4 text-gray-400">Then</span>
            <div className="flex-grow border-t border-gray-600"></div>
          </div>
           <p className="text-sm text-gray-400 -mt-2 text-center">Find a professional artist to bring it to life.</p>
          
          <form onSubmit={(e) => { e.preventDefault(); props.handleFindArtists(); }} className="w-full flex flex-col gap-4">
            <div>
                <label htmlFor="artist-location" className="block text-sm font-medium text-gray-300 mb-2">Location</label>
                <div className="relative">
                    <MapPinIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"/>
                    <input
                        id="artist-location"
                        type="text"
                        value={props.artistLocation}
                        onChange={(e) => props.setArtistLocation(e.target.value)}
                        placeholder="Enter your City"
                        className="w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 pl-10 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                        disabled={props.isFindingArtists || props.isFindingSpecificArtist}
                    />
                </div>
            </div>
             <div>
                <label htmlFor="radius-slider" className="flex justify-between text-sm font-medium text-gray-300 mb-1">
                    <span>Search Radius</span>
                    <span className="font-bold text-amber-400">{props.artistSearchRadius} miles</span>
                </label>
                <input
                    id="radius-slider"
                    type="range"
                    min="1"
                    max="100"
                    step="1"
                    value={props.artistSearchRadius}
                    onChange={(e) => props.setArtistSearchRadius(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    aria-label="Search radius in miles"
                    disabled={props.isFindingArtists || props.isFindingSpecificArtist}
                />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                  Tattoo Style(s) <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                  {TATTOO_STYLES.map(style => (
                      <button
                          key={style}
                          type="button"
                          onClick={() => handleStyleToggle(style)}
                          disabled={props.isFindingArtists || props.isFindingSpecificArtist}
                          className={`py-2 px-1 text-center rounded-lg text-sm font-semibold transition-all duration-200 active:scale-95 ${
                              props.artistStyles.includes(style)
                              ? 'bg-gradient-to-br from-amber-600 to-amber-500 text-white shadow-md shadow-amber-500/20' 
                              : 'bg-white/10 hover:bg-white/20 text-gray-200'
                          }`}
                      >
                          {style}
                      </button>
                  ))}
              </div>
            </div>
            <button 
                type="submit"
                className="w-full bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-6 rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner disabled:from-gray-600 disabled:to-gray-500 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed disabled:transform-none"
                disabled={props.isFindingArtists || props.isFindingSpecificArtist || !props.artistLocation.trim()}
            >
                {props.isFindingArtists ? 'Searching...' : 'Find Artists by Location'}
            </button>
          </form>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-gray-600"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-xs">OR</span>
            <div className="flex-grow border-t border-gray-600"></div>
          </div>
          
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-300">Find a Specific Artist</label>
            <form onSubmit={(e) => { e.preventDefault(); props.handleFindArtistByUrlOrHandle(artistProfileQuery); }} className="w-full flex flex-col gap-3">
              <div className="relative">
                  <AtSymbolIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"/>
                  <input
                      id="artist-url"
                      type="text"
                      value={artistProfileQuery}
                      onChange={(e) => setArtistProfileQuery(e.target.value)}
                      placeholder="URL or social media handle (e.g., @artistname)"
                      className="w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 pl-10 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                      disabled={props.isFindingArtists || props.isFindingSpecificArtist}
                  />
              </div>
              <button 
                  type="submit"
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed"
                  disabled={props.isFindingArtists || props.isFindingSpecificArtist || !artistProfileQuery.trim()}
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
              disabled={props.isFindingArtists || props.isFindingSpecificArtist}
            >
                <UploadIcon className="w-5 h-5"/> Upload Screenshot
            </button>
          </div>

          {props.foundArtistsCount > 0 && (
            <div className="pt-4 border-t border-gray-600">
                <button
                    onClick={props.handleFindMoreArtists}
                    disabled={props.isFindingMoreArtists || props.isFindingArtists || props.isFindingSpecificArtist}
                    className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors text-base disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed"
                >
                    {props.isFindingMoreArtists ? 'Finding more...' : 'Find More Artists'}
                </button>
            </div>
          )}
        </AccordionSection>
      </div>
      <div className="p-5 border-t border-white/10">
        <button
            onClick={props.handleReset}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors text-base"
        >
            Start New Design
        </button>
      </div>
    </aside>
  );
};

export default ControlPanel;