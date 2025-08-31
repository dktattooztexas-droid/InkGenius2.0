/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect } from 'react';
import { Artist } from '../services/geminiService';
import { XIcon, CreditCardIcon, LockClosedIcon, PayPalIcon, CashAppIcon, GooglePayIcon, ApplePayIcon } from './icons';
import Spinner from './Spinner';

type PaymentMethod = 'card' | 'paypal' | 'cashapp' | 'gpay' | 'apay';
type ModalStep = 'selection' | 'card_form' | 'external_payment' | 'processing' | 'success';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  artist: Artist | null;
}

const PaymentButton: React.FC<{
    Icon: React.FC<{className?: string}>;
    label: string;
    onClick: () => void;
}> = ({ Icon, label, onClick }) => (
    <button
        onClick={onClick}
        className="w-full flex items-center gap-4 bg-gray-800 hover:bg-gray-700/80 p-4 rounded-lg transition-colors text-left"
    >
        <Icon className="w-8 h-8 flex-shrink-0" />
        <span className="font-semibold text-gray-200 text-lg">{label}</span>
    </button>
);

const DepositModal: React.FC<DepositModalProps> = ({ isOpen, onClose, artist }) => {
  const [step, setStep] = useState<ModalStep>('selection');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);

  // Reset state when modal is closed or artist changes
  useEffect(() => {
    if (isOpen) {
      setStep('selection');
      setSelectedMethod(null);
    }
  }, [isOpen, artist]);
  
  if (!isOpen || !artist) return null;

  const handlePaymentSelect = (method: PaymentMethod) => {
    setSelectedMethod(method);
    if (method === 'card') {
      setStep('card_form');
    } else {
      setStep('external_payment');
    }
  };
  
  const handlePaymentSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setStep('processing');
    setTimeout(() => {
      setStep('success');
    }, 2500); // Simulate processing time
  };
  
  const renderContent = () => {
    switch (step) {
      case 'selection':
        return (
          <>
            <div className="px-6 py-2 space-y-3">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Select Payment Method</h3>
                <PaymentButton Icon={CreditCardIcon} label="Credit or Debit Card" onClick={() => handlePaymentSelect('card')} />
                <PaymentButton Icon={PayPalIcon} label="PayPal" onClick={() => handlePaymentSelect('paypal')} />
                <PaymentButton Icon={CashAppIcon} label="Cash App Pay" onClick={() => handlePaymentSelect('cashapp')} />
                <PaymentButton Icon={GooglePayIcon} label="Google Pay" onClick={() => handlePaymentSelect('gpay')} />
                <PaymentButton Icon={ApplePayIcon} label="Apple Pay" onClick={() => handlePaymentSelect('apay')} />
            </div>
            <div className="p-6 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
                <LockClosedIcon className="w-4 h-4"/>
                <span>Payments are secure and encrypted.</span>
            </div>
          </>
        );
      case 'card_form':
        return (
            <form onSubmit={handlePaymentSubmit} className="p-6 space-y-4">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Enter Card Details</h3>
                <div>
                    <label htmlFor="cardNumber" className="block text-sm font-medium text-gray-400">Card Number</label>
                    <input type="text" id="cardNumber" placeholder="•••• •••• •••• 1234" className="mt-1 w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition" />
                </div>
                 <div>
                    <label htmlFor="cardName" className="block text-sm font-medium text-gray-400">Name on Card</label>
                    <input type="text" id="cardName" placeholder="John Doe" className="mt-1 w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition" />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label htmlFor="expiryDate" className="block text-sm font-medium text-gray-400">Expiry</label>
                        <input type="text" id="expiryDate" placeholder="MM / YY" className="mt-1 w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition" />
                    </div>
                    <div className="flex-1">
                        <label htmlFor="cvc" className="block text-sm font-medium text-gray-400">CVC</label>
                        <input type="text" id="cvc" placeholder="•••" className="mt-1 w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition" />
                    </div>
                </div>
                <button
                    type="submit"
                    className="w-full mt-2 bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-4 px-6 rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner text-lg flex items-center justify-center gap-3"
                >
                    <LockClosedIcon className="w-5 h-5"/>
                    Pay ${artist.depositAmount || 'N/A'} Deposit
                </button>
            </form>
        );
      case 'external_payment':
        const methodName = selectedMethod ? { 'paypal': 'PayPal', 'cashapp': 'Cash App', 'gpay': 'Google Pay', 'apay': 'Apple Pay'}[selectedMethod] : '';
        useEffect(() => {
            const timer = setTimeout(() => handlePaymentSubmit(), 3000);
            return () => clearTimeout(timer);
        }, []);
        return (
             <div className="p-10 flex flex-col items-center justify-center text-center space-y-4 h-64">
                <Spinner />
                <p className="text-lg text-gray-300">Redirecting to {methodName}...</p>
                <p className="text-sm text-gray-500">Please complete the payment in the new window.</p>
            </div>
        );
      case 'processing':
         return (
             <div className="p-10 flex flex-col items-center justify-center text-center space-y-4 h-64">
                <Spinner />
                <p className="text-lg text-gray-300">Processing Secure Payment...</p>
                <p className="text-sm text-gray-500">This may take a few moments.</p>
            </div>
        );
      case 'success':
        return (
            <div className="p-10 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center">
                    <svg className="w-10 h-10 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </div>
                <h3 className="text-2xl font-bold text-green-400">Deposit Paid!</h3>
                <p className="text-gray-300 max-w-sm">Your booking inquiry is secured. The artist will be notified. Remember to send them your design via email!</p>
                <button onClick={onClose} className="w-full mt-4 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-5 rounded-lg transition-colors">
                    Done
                </button>
            </div>
        );
    }
  };

  return (
    <div 
        className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deposit-title"
    >
      <div 
        className="bg-gray-900 border border-amber-500/20 rounded-xl shadow-2xl w-full max-w-md flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700/50 flex justify-between items-start">
            <div>
                <h2 id="deposit-title" className="text-2xl font-bold text-amber-400">Secure Your Booking</h2>
                <p className="text-md text-gray-400">Deposit for {artist.artistName}: <span className="font-bold">${artist.depositAmount || 'N/A'}</span></p>
            </div>
            <button onClick={onClose} className="p-2 -m-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close modal">
                <XIcon className="w-6 h-6 text-gray-400" />
            </button>
        </div>
        {renderContent()}
      </div>
    </div>
  );
};

export default DepositModal;