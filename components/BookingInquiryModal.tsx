/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState } from 'react';
import { Artist } from '../services/geminiService';
import { XIcon } from './icons';
import Spinner from './Spinner';

interface BookingInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  artist: Artist | null;
  finalImage: string | null;
  generatedTattoo: string | null;
  inquiryMessage: string;
  isLoading: boolean;
  onProceedToDeposit: () => void;
}

const BookingInquiryModal: React.FC<BookingInquiryModalProps> = ({ isOpen, onClose, artist, finalImage, generatedTattoo, inquiryMessage, isLoading, onProceedToDeposit }) => {
  const [copyButtonText, setCopyButtonText] = useState('Copy Message & Images');
  const [isCopied, setIsCopied] = useState(false);
    
  if (!isOpen || !artist) return null;

  const handleCopy = async () => {
    if (!navigator.clipboard) {
        setCopyButtonText('Copy not supported');
        return;
    }
    const textToCopy = `Subject: Tattoo Inquiry - Design from InkGenius\n\n${inquiryMessage}`;
    try {
        await navigator.clipboard.writeText(textToCopy);
        setCopyButtonText('Message Copied!');
        setIsCopied(true);
        setTimeout(() => setCopyButtonText('Copy Message & Images'), 2000);
    } catch (err) {
        setCopyButtonText('Failed to copy');
        console.error('Could not copy text: ', err);
    }
  };

  return (
    <div 
        className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-inquiry-title"
    >
        <div 
            className="bg-gray-900 border border-amber-500/20 rounded-xl shadow-2xl w-full max-w-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="p-6 border-b border-gray-700/50 flex justify-between items-start">
                <div>
                    <h2 id="booking-inquiry-title" className="text-2xl font-bold text-amber-400">Booking Inquiry for {artist.artistName}</h2>
                    <p className="text-md text-gray-400">Step 1: Copy the message to send to the artist.</p>
                </div>
                <button onClick={onClose} className="p-2 -m-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close modal">
                    <XIcon className="w-6 h-6 text-gray-400" />
                </button>
            </div>
            
            <div className="p-6 flex-grow overflow-y-auto max-h-[70vh] flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-4">
                    <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">AI-Generated Message</h3>
                    {isLoading ? (
                        <div className="h-48 flex flex-col items-center justify-center text-center bg-gray-800/50 rounded-lg">
                           <Spinner />
                           <p className="mt-2 text-gray-400">Drafting your message...</p>
                        </div>
                    ) : (
                        <textarea
                            value={inquiryMessage}
                            readOnly
                            rows={10}
                            className="w-full bg-gray-800 border border-gray-600 text-gray-300 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition resize-none"
                        />
                    )}
                    <button
                        onClick={handleCopy}
                        disabled={isLoading}
                        className={`w-full font-bold py-3 px-5 rounded-lg transition-colors disabled:opacity-50 ${isCopied ? 'bg-green-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-white'}`}
                    >
                        {copyButtonText}
                    </button>
                    <p className="text-xs text-center text-gray-500">Also, remember to download your final image and attach it to your email!</p>
                </div>
                <div className="w-full md:w-48 flex-shrink-0 space-y-4">
                     <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider text-center">Your Design</h3>
                     <div className="space-y-2">
                        {finalImage && (
                            <div>
                                <p className="text-xs text-center text-gray-500 mb-1">Final Try-On</p>
                                <img src={finalImage} alt="Final tattoo try-on" className="w-full rounded-md aspect-square object-cover bg-black/20" />
                            </div>
                        )}
                        {generatedTattoo && (
                            <div>
                                <p className="text-xs text-center text-gray-500 mb-1">Original Concept</p>
                                <img src={generatedTattoo} alt="Original tattoo concept" className="w-full rounded-md aspect-square object-cover bg-black/20" />
                            </div>
                        )}
                     </div>
                </div>
            </div>

            {isCopied && (
                <div className="p-6 bg-gray-900/50 border-t border-gray-700/50 rounded-b-xl animate-fade-in">
                    <p className="text-md text-center text-gray-300 mb-3">
                        Step 2: Secure your booking with a deposit.
                    </p>
                    <p className="text-center text-gray-400 mb-4">
                        This artist's typical deposit is <span className="font-bold text-amber-400 text-lg">${artist.depositAmount || 'N/A'}</span>. Paying now shows you're serious and gets you on their calendar faster.
                    </p>
                    <button
                        onClick={onProceedToDeposit}
                        className="w-full max-w-md mx-auto bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-4 px-6 rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner text-lg"
                    >
                        Proceed to Secure Deposit
                    </button>
                </div>
            )}
        </div>
    </div>
  );
};

export default BookingInquiryModal;