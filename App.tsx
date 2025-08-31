/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { generateTattooDesign, performVirtualTryOn, applyImageAdjustment, findTattooArtists, removeImageBackground, generateInquiryMessage, Artist, findArtistByUrlOrHandle, findArtistByImage } from './services/geminiService';
import Header from './components/Header';
import Spinner from './components/Spinner';
import StartScreen from './components/StartScreen';
import AdjustmentPanel from './components/AdjustmentPanel';
import ArtistCard from './components/ArtistCard';
import Editor from './components/Editor';
import ControlPanel from './components/ControlPanel';
import ArtistFinder from './components/ArtistFinder';
import ArtistSourcesModal from './components/ArtistSourcesModal';
import BookingInquiryModal from './components/BookingInquiryModal';
import MyDesignsGallery from './components/MyDesignsGallery';
import DepositModal from './components/DepositModal';
import { ImageIcon, TattooMachineIcon } from './components/icons';
import ArtistFilterPanel from './components/ArtistFilterPanel';

// Helper to convert a data URL string to a File object
const dataURLtoFile = (dataurl: string, filename: string): File => {
    const arr = dataurl.split(',');
    if (arr.length < 2) throw new Error("Invalid data URL");
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch || !mimeMatch[1]) throw new Error("Could not parse MIME type from data URL");

    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, {type:mime});
}

// Helper to convert File to data URL
const fileToDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

type AppStep = 'DESIGN' | 'TRY_ON' | 'FINALIZE';
type View = 'START' | 'WORKSPACE' | 'ARTIST_FINDER' | 'MY_DESIGNS';
type TattooTransform = { x: number; y: number; scale: number; rotation: number; opacity: number; };
type GroundingChunk = { web: { uri: string; title: string; } };

export type SavedDesign = {
  id: number;
  prompt: string;
  selectedTattooDataUrl: string;
  tryOnImageDataUrl: string;
  finalImageDataUrl: string;
  transform: TattooTransform;
  timestamp: number;
};


const App: React.FC = () => {
  const [view, setView] = useState<View>('START');
  const [step, setStep] = useState<AppStep>('DESIGN');
  const [tattooPrompt, setTattooPrompt] = useState<string>('');
  const [generatedTattoos, setGeneratedTattoos] = useState<string[]>([]);
  const [selectedTattoo, setSelectedTattoo] = useState<string | null>(null);
  const [tryOnImage, setTryOnImage] = useState<File | null>(null);
  const [tryOnImageURL, setTryOnImageURL] = useState<string | null>(null);
  const [tryOnImageDimensions, setTryOnImageDimensions] = useState<{width: number, height: number} | null>(null);
  const [bodyPart, setBodyPart] = useState<string>('Arm');
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('AI is working its magic...');
  const [error, setError] = useState<string | null>(null);
  
  const [artistLocation, setArtistLocation] = useState<string>('');
  const [artistStyles, setArtistStyles] = useState<string[]>([]);
  const [artistSearchRadius, setArtistSearchRadius] = useState<number>(25);
  const [foundArtists, setFoundArtists] = useState<Artist[]>([]);
  const [artistCitations, setArtistCitations] = useState<GroundingChunk[]>([]);
  const [isFindingArtists, setIsFindingArtists] = useState<boolean>(false);
  const [isFindingMoreArtists, setIsFindingMoreArtists] = useState<boolean>(false);
  const [isFindingSpecificArtist, setIsFindingSpecificArtist] = useState<boolean>(false);
  const [specificArtistLoadingMessage, setSpecificArtistLoadingMessage] = useState<string>('');
  const [artistSearchError, setArtistSearchError] = useState<string | null>(null);
  const [artistSortOrder, setArtistSortOrder] = useState<'default' | 'experience'>('default');
  const [artistFilterBooksOpen, setArtistFilterBooksOpen] = useState<boolean>(false);
  
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [isSourcesModalOpen, setIsSourcesModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [isInquiryLoading, setIsInquiryLoading] = useState(false);

  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [saveButtonText, setSaveButtonText] = useState('Save to My Designs');

  const tryOnUploaderRef = useRef<HTMLInputElement>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const [tattooTransform, setTattooTransform] = useState<TattooTransform>({
    x: 50,
    y: 50,
    scale: 0.3,
    rotation: 0,
    opacity: 0.85,
  });

  const filteredAndSortedArtists = useMemo(() => {
    let artists = [...foundArtists];

    // Filter
    if (artistFilterBooksOpen) {
        artists = artists.filter(artist => artist.bookingStatus?.toLowerCase().includes('open'));
    }

    // Sort
    if (artistSortOrder === 'experience') {
        artists.sort((a, b) => (b.yearsExperience ?? 0) - (a.yearsExperience ?? 0));
    }

    return artists;
  }, [foundArtists, artistSortOrder, artistFilterBooksOpen]);

  useEffect(() => {
    try {
      const storedDesigns = localStorage.getItem('inkgenius-designs');
      if (storedDesigns) {
        setSavedDesigns(JSON.parse(storedDesigns));
      }
    } catch (e) {
      console.error("Failed to load designs from local storage", e);
      localStorage.removeItem('inkgenius-designs');
    }
  }, []);

  const handleStart = () => setView('WORKSPACE');

  const handleGenerateTattoo = async () => {
    if (!tattooPrompt.trim()) {
      setError('Please describe the tattoo you want to create.');
      return;
    }
    setIsLoading(true);
    setLoadingMessage('Generating tattoo concepts...');
    setError(null);
    setGeneratedTattoos([]);
    setSelectedTattoo(null);

    try {
      const designs = await generateTattooDesign(tattooPrompt);
      setGeneratedTattoos(designs);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to generate designs. ${errorMessage}`);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const generateCompositeImage = (): Promise<File> => {
    return new Promise((resolve, reject) => {
      if (!tryOnImage || !selectedTattoo || !tryOnImageDimensions) {
        return reject(new Error("Missing images or dimensions for composite generation"));
      }
  
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error("Could not get canvas context"));
  
      const userImg = new Image();
      userImg.crossOrigin = "anonymous";
      userImg.src = URL.createObjectURL(tryOnImage);
  
      userImg.onload = () => {
        canvas.width = tryOnImageDimensions.width;
        canvas.height = tryOnImageDimensions.height;
        ctx.drawImage(userImg, 0, 0, canvas.width, canvas.height);
  
        const tattooImg = new Image();
        tattooImg.crossOrigin = "anonymous";
        tattooImg.src = selectedTattoo;
  
        tattooImg.onload = () => {
          const { x, y, scale, rotation, opacity } = tattooTransform;
          
          const editorRect = editorContainerRef.current?.getBoundingClientRect();
          if (!editorRect) return reject(new Error("Could not get editor dimensions"));
          
          const scaleX = canvas.width / editorRect.width;
          const scaleY = canvas.height / editorRect.height;

          const canvasX = x * scaleX;
          const canvasY = y * scaleY;
          const tattooBaseWidth = tattooImg.width * scale; 
          const canvasWidth = tattooBaseWidth * scaleX;
          const canvasHeight = (tattooImg.height * (tattooBaseWidth / tattooImg.width)) * scaleY;
  
          ctx.save();
          ctx.globalAlpha = opacity;
          ctx.translate(canvasX + canvasWidth / 2, canvasY + canvasHeight / 2);
          ctx.rotate(rotation * Math.PI / 180);
          ctx.drawImage(tattooImg, -canvasWidth / 2, -canvasHeight / 2, canvasWidth, canvasHeight);
          ctx.restore();
  
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(new File([blob], 'composite.png', { type: 'image/png' }));
            } else {
              reject(new Error('Canvas to Blob conversion failed'));
            }
          }, 'image/png');
        };
        tattooImg.onerror = (err) => reject(new Error(`Tattoo image failed to load: ${err}`));
      };
      userImg.onerror = (err) => reject(new Error(`User image failed to load: ${err}`));
    });
  };

  const handleVirtualTryOn = async () => {
    if (!selectedTattoo || !tryOnImage) {
        setError('Please select a tattoo design and upload an image to try it on.');
        return;
    }
    setIsLoading(true);
    setLoadingMessage('Applying tattoo to your photo...');
    setError(null);

    try {
        const compositeImageFile = await generateCompositeImage();
        const finalImageUrl = await performVirtualTryOn(tryOnImage, compositeImageFile, bodyPart);
        setFinalImage(finalImageUrl);
        setStep('FINALIZE');
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to perform virtual try-on. ${errorMessage}`);
        console.error(err);
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleApplyAdjustment = async (prompt: string) => {
    if (!finalImage) {
        setError('No final image to adjust.');
        return;
    }
    setIsLoading(true);
    setLoadingMessage('Applying adjustment...');
    setError(null);
    try {
        const imageFile = dataURLtoFile(finalImage, 'final-image.png');
        const adjustedImageUrl = await applyImageAdjustment(imageFile, prompt);
        setFinalImage(adjustedImageUrl);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to apply adjustment. ${errorMessage}`);
        console.error(err);
    } finally {
        setIsLoading(false);
    }
  };

  const handleFindArtists = async (location: string, styles: string[], radius: number) => {
    setArtistLocation(location);
    setArtistStyles(styles);
    setArtistSearchRadius(radius);

    if (!location.trim()) {
      setArtistSearchError('Please enter a city or location.');
      return;
    }
    setIsFindingArtists(true);
    setArtistSearchError(null);
    setFoundArtists([]);
    setArtistCitations([]);
    setArtistSortOrder('default');
    setArtistFilterBooksOpen(false);

    try {
      const { artists, citations } = await findTattooArtists(location, styles, radius);
      setFoundArtists(artists);
      setArtistCitations(citations);
      if (artists.length === 0) {
        setArtistSearchError('No artists found matching your criteria. Try a different location or style.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setArtistSearchError(`Failed to find artists. ${errorMessage}`);
      console.error(err);
    } finally {
      setIsFindingArtists(false);
    }
  };

  const handleFindArtistByUrlOrHandle = async (query: string) => {
    if (!query.trim()) {
        setArtistSearchError('Please enter a valid URL or handle.');
        return;
    }

    setIsFindingSpecificArtist(true);
    setSpecificArtistLoadingMessage('Analyzing artist profile...');
    setArtistSearchError(null);

    try {
        const { artist: newArtist, citations: newCitations } = await findArtistByUrlOrHandle(query);
        setFoundArtists(prev => {
            const existing = prev.find(a => a.artistName.toLowerCase() === newArtist.artistName.toLowerCase());
            if (existing) {
                setArtistSearchError(`Artist "${newArtist.artistName}" is already in the list.`);
                return prev;
            }
            return [newArtist, ...prev];
        });
        setArtistCitations(prev => {
            const combined = [...prev, ...newCitations];
            return [...new Map(combined.map(item => [item.web.uri, item])).values()];
        });
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setArtistSearchError(`Failed to find artist from URL/handle. ${errorMessage}`);
        console.error(err);
    } finally {
        setIsFindingSpecificArtist(false);
    }
  };

  const handleFindArtistByImage = async (file: File) => {
    setIsFindingSpecificArtist(true);
    setSpecificArtistLoadingMessage('Analyzing screenshot & searching web...');
    setArtistSearchError(null);
    try {
        const { artist: newArtist, citations: newCitations } = await findArtistByImage(file);
        setFoundArtists(prev => {
            const existing = prev.find(a => a.artistName.toLowerCase() === newArtist.artistName.toLowerCase());
            if (existing) {
                setArtistSearchError(`Artist "${newArtist.artistName}" is already in the list.`);
                return prev;
            }
            return [newArtist, ...prev];
        });
        setArtistCitations(prev => {
            const combined = [...prev, ...newCitations];
            return [...new Map(combined.map(item => [item.web.uri, item])).values()];
        });
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setArtistSearchError(`Failed to find artist from image. ${errorMessage}`);
        console.error(err);
    } finally {
        setIsFindingSpecificArtist(false);
    }
  };

  const handleFindMoreArtists = async () => {
      if (!artistLocation.trim() || isFindingMoreArtists || isFindingArtists) {
        return;
      }
      setIsFindingMoreArtists(true);
      setArtistSearchError(null);

      const existingArtistNames = foundArtists.map(a => a.artistName);

      try {
        const { artists: newArtists, citations: newCitations } = await findTattooArtists(artistLocation, artistStyles, artistSearchRadius, existingArtistNames);
        setFoundArtists(prev => [...prev, ...newArtists]);
        setArtistCitations(prev => {
            const combined = [...prev, ...newCitations];
            return [...new Map(combined.map(item => [item.web.uri, item])).values()];
        });

        if (newArtists.length === 0) {
          // Use a temporary message that can be cleared on the next search
          setArtistSearchError('No additional artists found matching your criteria.');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setArtistSearchError(`Failed to find more artists. ${errorMessage}`);
        console.error(err);
      } finally {
        setIsFindingMoreArtists(false);
      }
  };

  const handleSelectTryOnImage = (files: FileList | null) => {
    if (files && files[0]) {
      const file = files[0];
      setTryOnImage(file);
      const url = URL.createObjectURL(file);
      setTryOnImageURL(url);

      const img = new Image();
      img.onload = () => {
        setTryOnImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      }
      img.src = url;
    }
  };
  
  const handleRemoveBackground = async () => {
    if (!tryOnImage) {
        setError('Please upload an image first.');
        return;
    }
    setIsLoading(true);
    setLoadingMessage('Removing image background...');
    setError(null);
    try {
        const cleanedImageUrl = await removeImageBackground(tryOnImage);
        const cleanedImageFile = dataURLtoFile(cleanedImageUrl, 'cleaned-' + tryOnImage.name);
        
        const img = new Image();
        img.onload = () => {
          setTryOnImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        }
        img.src = cleanedImageUrl;

        setTryOnImage(cleanedImageFile);
        setTryOnImageURL(cleanedImageUrl);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to remove background. ${errorMessage}`);
        console.error(err);
    } finally {
        setIsLoading(false);
    }
  };

  const handleSelectTattoo = (tattoo: string) => {
    setSelectedTattoo(tattoo);
    setStep('TRY_ON');
  };
  
  const handleReset = () => {
    setView('WORKSPACE');
    setStep('DESIGN');
    setTattooPrompt('');
    setGeneratedTattoos([]);
    setSelectedTattoo(null);
    setTryOnImage(null);
    setTryOnImageURL(null);
    setTryOnImageDimensions(null);
    setFinalImage(null);
    setError(null);
    setBodyPart('Arm');
    setTattooTransform({ x: 50, y: 50, scale: 0.3, rotation: 0, opacity: 0.85 });
    setArtistLocation('');
    setArtistStyles([]);
    setFoundArtists([]);
    setArtistCitations([]);
    setArtistSearchError(null);
  };
  
  const handleStartOver = () => {
      handleReset();
      setView('START');
  }

  const handleCloseNavigationViews = () => {
    // Return to workspace if a design process has started, otherwise return to start
    if (generatedTattoos.length > 0 || tryOnImage) {
        setView('WORKSPACE');
    } else {
        setView('START');
    }
  }

  const handleSelectArtist = (artist: Artist) => {
    setSelectedArtist(artist);
    setIsSourcesModalOpen(true);
  };

  const handleStartInquiry = async (artist: Artist) => {
    if (!tattooPrompt) {
        // This should ideally not happen if the button is only shown with a final image
        setError("Cannot start inquiry without a tattoo design prompt.");
        return;
    }
    
    setIsSourcesModalOpen(false);
    setIsBookingModalOpen(true);
    setIsInquiryLoading(true);
    setInquiryMessage('');
    
    try {
        const message = await generateInquiryMessage(artist.artistName, tattooPrompt);
        setInquiryMessage(message);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        console.error("Failed to generate inquiry message:", err);
        setInquiryMessage(`Hello ${artist.artistName},\n\nI'm interested in getting a tattoo and was impressed by your work. I used an app called InkGenius to create a concept based on the idea of "${tattooPrompt}".\n\nI've attached the design and a virtual try-on for your reference. I'd love to book a consultation to discuss this further.\n\nThank you,\n\n(Error: Could not auto-generate message, please edit this template.)`);
    } finally {
        setIsInquiryLoading(false);
    }
  };
  
  const handleProceedToDeposit = () => {
      setIsBookingModalOpen(false);
      setIsDepositModalOpen(true);
  };

  const handleSaveDesign = async () => {
    if (!tattooPrompt || !selectedTattoo || !tryOnImage || !finalImage) {
        setError("Could not save design. Missing required information.");
        return;
    }
    
    setSaveButtonText("Saving...");
    try {
        const tryOnImageDataUrl = await fileToDataURL(tryOnImage);
        const newDesign: SavedDesign = {
            id: Date.now(),
            prompt: tattooPrompt,
            selectedTattooDataUrl: selectedTattoo,
            tryOnImageDataUrl: tryOnImageDataUrl,
            finalImageDataUrl: finalImage,
            transform: tattooTransform,
            timestamp: Date.now()
        };
        const updatedDesigns = [newDesign, ...savedDesigns];
        setSavedDesigns(updatedDesigns);
        localStorage.setItem('inkgenius-designs', JSON.stringify(updatedDesigns));
        setSaveButtonText("Saved!");
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to save design. ${errorMessage}`);
        console.error(err);
        setSaveButtonText("Save Failed");
    } finally {
        setTimeout(() => setSaveButtonText('Save to My Designs'), 2000);
    }
  };

  const handleLoadDesign = async (design: SavedDesign) => {
      setIsLoading(true);
      setLoadingMessage("Loading your design...");
      try {
          handleReset(); // Reset current state before loading
          
          const tryOnImageFile = dataURLtoFile(design.tryOnImageDataUrl, 'try-on-image.png');
          const tryOnImageObjectURL = URL.createObjectURL(tryOnImageFile);
          
          const img = new Image();
          img.onload = () => {
              setTryOnImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
          };
          img.src = tryOnImageObjectURL;

          setTattooPrompt(design.prompt);
          setSelectedTattoo(design.selectedTattooDataUrl);
          setTryOnImage(tryOnImageFile);
          setTryOnImageURL(tryOnImageObjectURL);
          setFinalImage(design.finalImageDataUrl);
          setTattooTransform(design.transform);
          
          setStep('FINALIZE');
          setView('WORKSPACE');
      } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
          setError(`Failed to load design. ${errorMessage}`);
          console.error(err);
      } finally {
          setIsLoading(false);
      }
  };
  
  const handleDeleteDesign = (id: number) => {
      const updatedDesigns = savedDesigns.filter(design => design.id !== id);
      setSavedDesigns(updatedDesigns);
      localStorage.setItem('inkgenius-designs', JSON.stringify(updatedDesigns));
  };

  const renderWorkspaceContent = () => {
    if (error) {
       return (
           <div className="w-full h-full flex items-center justify-center p-8">
             <div className="text-center animate-fade-in bg-red-500/10 border border-red-500/20 p-8 rounded-lg max-w-2xl mx-auto flex flex-col items-center gap-4">
              <h2 className="text-2xl font-bold text-red-300">An Error Occurred</h2>
              <p className="text-md text-red-400">{error}</p>
              <button
                  onClick={() => {
                    setError(null);
                    setIsLoading(false);
                    setIsFindingArtists(false);
                  }}
                  className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-6 rounded-lg text-md transition-colors"
                >
                  Try Again
              </button>
            </div>
          </div>
        );
    }

    if (step === 'DESIGN') {
      if (generatedTattoos.length > 0) {
        return (
          <div className="w-full h-full p-8 overflow-y-auto">
            <h3 className="text-3xl font-semibold text-center text-gray-200 mb-6 animate-fade-in">Select Your Favorite Design</h3>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {generatedTattoos.map((tattoo, index) => (
                <div key={index} className="relative group animate-fade-in" style={{animationDelay: `${index * 50}ms`}} onClick={() => handleSelectTattoo(tattoo)}>
                  <img src={tattoo} alt={`Generated tattoo ${index + 1}`} className="w-full h-auto object-cover rounded-lg aspect-square transition-all duration-300 cursor-pointer hover:scale-105 hover:shadow-2xl hover:shadow-amber-500/20" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg"><p className="text-white font-bold text-lg">Select</p></div>
                </div>
              ))}
            </div>
          </div>
        );
      }
      return (
        <div className="w-full h-full flex flex-col items-center justify-center text-center p-8">
          <TattooMachineIcon className="w-24 h-24 text-gray-700/50 mb-4" />
          <h2 className="text-3xl font-bold text-gray-400">Design Your Tattoo</h2>
          <p className="text-lg text-gray-500 mt-2 max-w-md">Use the control panel on the left to describe the tattoo you envision. Our AI will generate unique concepts for you.</p>
        </div>
      );
    }

    if (step === 'TRY_ON') {
      return (
        <div ref={editorContainerRef} className="w-full h-full bg-black/20 flex items-center justify-center overflow-hidden p-4">
            {tryOnImageURL && selectedTattoo ? 
              <Editor 
                userImageSrc={tryOnImageURL}
                tattooImageSrc={selectedTattoo}
                transform={tattooTransform}
                setTransform={setTattooTransform}
                imageDimensions={tryOnImageDimensions}
              /> :
              <div 
                className="text-center text-gray-500 flex flex-col items-center gap-4 cursor-pointer border-2 border-dashed border-gray-600 rounded-2xl p-12 hover:border-amber-500/50 hover:text-gray-400 transition-colors"
                onClick={() => tryOnUploaderRef.current?.click()}
              >
                <ImageIcon className="w-16 h-16" />
                <p className="font-bold text-2xl">Provide a Photo</p>
                <p className="text-base max-w-sm">Upload a clear photo of the body part, or use your camera. Your interactive editor will appear here.</p>
              </div>
            }
        </div>
      );
    }

    if (step === 'FINALIZE' && finalImage) {
        return (
            <div className="w-full h-full flex flex-col lg:flex-row items-stretch gap-8 p-8 overflow-y-auto">
                {/* Left Side: Final Image & Adjustments */}
                <div className="flex-1 flex flex-col items-center gap-6 min-w-0">
                    <div className="w-full text-center">
                        <h2 className="text-3xl font-bold text-green-400 tracking-wide">Your Tattoo is Ready!</h2>
                        <p className="text-gray-400 mt-1">Here's your virtual try-on. You can make adjustments below.</p>
                    </div>
                    <div className="w-full aspect-square bg-black/20 rounded-lg overflow-hidden flex items-center justify-center mx-auto max-w-lg shadow-2xl">
                        <img src={finalImage} alt="Final tattoo try-on" className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="w-full max-w-lg">
                        <AdjustmentPanel
                            onApplyAdjustment={handleApplyAdjustment}
                            isLoading={isLoading}
                        />
                    </div>
                </div>
            </div>
        );
    }
    return null;
  };
  
// Fix: Add handlers that also switch the view after finding an artist.
  const handleFindArtistsAndSwitchView = async () => {
    // Clear previous results and errors before new search from control panel
    setFoundArtists([]);
    setArtistCitations([]);
    setArtistSearchError(null);
    await handleFindArtists(artistLocation, artistStyles, artistSearchRadius);
    setView('ARTIST_FINDER');
  };

  const handleFindArtistByUrlOrHandleAndSwitchView = async (query: string) => {
    await handleFindArtistByUrlOrHandle(query);
    setView('ARTIST_FINDER');
  };

  const handleFindArtistByImageAndSwitchView = async (file: File) => {
    await handleFindArtistByImage(file);
    setView('ARTIST_FINDER');
  };

// Fix: Add the main return statement for the App component.
  return (
    <div className="bg-gray-900 text-gray-100 min-h-screen flex flex-col font-sans" style={{ backgroundImage: 'radial-gradient(circle at top left, rgba(217, 119, 6, 0.1), transparent 30%)' }}>
      <Header
        onReset={handleStartOver}
        onFindArtist={() => setView('ARTIST_FINDER')}
        onShowMyDesigns={() => setView('MY_DESIGNS')}
      />
      <main className="flex-grow flex flex-col relative overflow-hidden">
        {isLoading && view === 'WORKSPACE' && (
          <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center gap-4 animate-fade-in">
            <Spinner />
            <p className="text-lg text-amber-300 font-semibold">{loadingMessage}</p>
          </div>
        )}
        
        {view === 'START' && <StartScreen onStart={handleStart} />}
        
        {view === 'WORKSPACE' && (
          <div className="flex-grow flex items-stretch overflow-hidden">
            <ControlPanel
              step={step}
              setStep={setStep}
              tattooPrompt={tattooPrompt}
              setTattooPrompt={setTattooPrompt}
              handleGenerateTattoo={handleGenerateTattoo}
              isGenerating={isLoading && step === 'DESIGN'}
              hasGenerated={generatedTattoos.length > 0}
              selectedTattoo={selectedTattoo}
              bodyPart={bodyPart}
              setBodyPart={setBodyPart}
              tryOnUploaderRef={tryOnUploaderRef}
              handleSelectTryOnImage={handleSelectTryOnImage}
              tryOnImage={tryOnImage}
              handleRemoveBackground={handleRemoveBackground}
              tattooTransform={tattooTransform}
              setTattooTransform={setTattooTransform}
              handleVirtualTryOn={handleVirtualTryOn}
              isTryingOn={isLoading && step === 'TRY_ON'}
              finalImage={finalImage}
              onSaveDesign={handleSaveDesign}
              saveButtonText={saveButtonText}
              artistLocation={artistLocation}
              setArtistLocation={setArtistLocation}
              artistStyles={artistStyles}
              setArtistStyles={setArtistStyles}
              artistSearchRadius={artistSearchRadius}
              setArtistSearchRadius={setArtistSearchRadius}
              handleFindArtists={handleFindArtistsAndSwitchView}
              isFindingArtists={isFindingArtists}
              handleFindArtistByUrlOrHandle={handleFindArtistByUrlOrHandleAndSwitchView}
              handleFindArtistByImage={handleFindArtistByImageAndSwitchView}
              isFindingSpecificArtist={isFindingSpecificArtist}
              handleFindMoreArtists={handleFindMoreArtists}
              isFindingMoreArtists={isFindingMoreArtists}
              foundArtistsCount={foundArtists.length}
              handleReset={handleReset}
            />
            <div className="flex-grow relative bg-black/10">
              {renderWorkspaceContent()}
            </div>
          </div>
        )}
        
        {view === 'ARTIST_FINDER' && (
          <ArtistFinder
            onClose={handleCloseNavigationViews}
            onFindArtists={handleFindArtists}
            onFindArtistByUrlOrHandle={handleFindArtistByUrlOrHandle}
            onFindArtistByImage={handleFindArtistByImage}
            foundArtists={filteredAndSortedArtists}
            citations={artistCitations}
            isFinding={isFindingArtists || isFindingSpecificArtist}
            error={artistSearchError}
            clearError={() => setArtistSearchError(null)}
            onSelectArtist={handleSelectArtist}
            onFindMoreArtists={handleFindMoreArtists}
            isFindingMore={isFindingMoreArtists}
          />
        )}

        {view === 'MY_DESIGNS' && (
          <MyDesignsGallery
            designs={savedDesigns}
            onLoadDesign={handleLoadDesign}
            onDeleteDesign={handleDeleteDesign}
            onClose={handleCloseNavigationViews}
          />
        )}
      </main>
      
      {selectedArtist && (
        <ArtistSourcesModal
          isOpen={isSourcesModalOpen}
          onClose={() => setIsSourcesModalOpen(false)}
          artist={selectedArtist}
          onStartInquiry={handleStartInquiry}
          showInquiryButton={!!finalImage}
        />
      )}
      
      {selectedArtist && (
        <BookingInquiryModal
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
          artist={selectedArtist}
          finalImage={finalImage}
          generatedTattoo={selectedTattoo}
          inquiryMessage={inquiryMessage}
          isLoading={isInquiryLoading}
          onProceedToDeposit={handleProceedToDeposit}
        />
      )}

      {selectedArtist && (
        <DepositModal
          isOpen={isDepositModalOpen}
          onClose={() => setIsDepositModalOpen(false)}
          artist={selectedArtist}
        />
      )}
    </div>
  );
};

export default App;
