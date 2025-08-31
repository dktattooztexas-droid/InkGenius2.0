/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useRef, useEffect, MouseEvent } from 'react';
import { RotateIcon } from './icons';

type Transform = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
};

interface EditorProps {
  userImageSrc: string;
  tattooImageSrc: string;
  transform: Transform;
  setTransform: React.Dispatch<React.SetStateAction<Transform>>;
  imageDimensions: { width: number; height: number } | null;
}

const Editor: React.FC<EditorProps> = ({ userImageSrc, tattooImageSrc, transform, setTransform, imageDimensions }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [activeHandle, setActiveHandle] = useState<string | null>(null);
  const [tattooDimensions, setTattooDimensions] = useState({ width: 0, height: 0 });
  
  const dragStartPos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const tattooRef = useRef<HTMLDivElement>(null);

  const aspect = imageDimensions ? imageDimensions.width / imageDimensions.height : 1;

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.target === e.currentTarget) {
      setIsDragging(true);
      dragStartPos.current = {
        x: e.clientX - transform.x,
        y: e.clientY - transform.y,
      };
    }
  };

  const handleResizeHandleMouseDown = (handle: string) => (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setActiveHandle(handle);
  };

  const handleRotateHandleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsRotating(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: globalThis.MouseEvent) => {
      if (!containerRef.current || !tattooRef.current) return;

      if (isDragging) {
        setTransform(prev => ({
          ...prev,
          x: e.clientX - dragStartPos.current.x,
          y: e.clientY - dragStartPos.current.y,
        }));
      } else if (isResizing) {
        if (!activeHandle || tattooDimensions.width === 0) return;
        
        const tattooRect = tattooRef.current.getBoundingClientRect();
        const centerX = tattooRect.left + tattooRect.width / 2;
        const centerY = tattooRect.top + tattooRect.height / 2;
        
        const dx = e.clientX - centerX;
        const dy = e.clientY - centerY;

        const distance = Math.sqrt(dx * dx + dy * dy);

        const originalDiagonal = Math.sqrt(
          tattooDimensions.width * tattooDimensions.width + 
          tattooDimensions.height * tattooDimensions.height
        );
        if (originalDiagonal === 0) return;

        let newScale = (distance * 2) / originalDiagonal;
        newScale = Math.max(0.05, newScale);

        // Snap to nearest 0.25 if close
        const snapThreshold = 0.02;
        const nearestQuarter = Math.round(newScale * 4) / 4;
        if (Math.abs(newScale - nearestQuarter) < snapThreshold) {
            newScale = nearestQuarter;
        }

        setTransform(prev => ({ ...prev, scale: newScale }));

      } else if (isRotating) {
        const tattooRect = tattooRef.current.getBoundingClientRect();
        const centerX = tattooRect.left + tattooRect.width / 2;
        const centerY = tattooRect.top + tattooRect.height / 2;
        const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
        
        const rawRotation = angle + 90;
        // Snap to every 15 degrees
        const snapAngle = 15;
        const snappedRotation = Math.round(rawRotation / snapAngle) * snapAngle;

        setTransform(prev => ({ ...prev, rotation: snappedRotation }));
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setIsRotating(false);
      setActiveHandle(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, isRotating, setTransform, activeHandle, tattooDimensions]);

  return (
    <div ref={containerRef} className="relative w-full h-full select-none overflow-hidden" style={{ aspectRatio: `${aspect}`}}>
      <img src={userImageSrc} className="absolute inset-0 w-full h-full object-contain pointer-events-none" alt="User photo for try-on" />
      
      <div
        ref={tattooRef}
        className="absolute cursor-move border-2 border-dashed border-amber-500/50 hover:border-amber-500"
        style={{
          left: `${transform.x}px`,
          top: `${transform.y}px`,
          transform: `scale(${transform.scale}) rotate(${transform.rotation}deg)`,
          transformOrigin: 'center center',
          touchAction: 'none',
          opacity: transform.opacity,
        }}
        onMouseDown={handleMouseDown}
      >
        <img 
            src={tattooImageSrc} 
            className="w-auto h-auto pointer-events-none" 
            alt="Tattoo design" 
            style={{filter: 'contrast(1.2) brightness(0.9)'}}
            onLoad={(e) => {
                const img = e.target as HTMLImageElement;
                setTattooDimensions({ width: img.naturalWidth, height: img.naturalHeight });
            }}
        />
        
        {/* Resize Handles */}
        <div
          className="absolute -top-2 -left-2 w-5 h-5 bg-amber-500 rounded-full cursor-nwse-resize border-2 border-gray-900"
          onMouseDown={handleResizeHandleMouseDown('top-left')}
          aria-label="Resize tattoo"
          role="slider"
        />
        <div
          className="absolute -top-2 -right-2 w-5 h-5 bg-amber-500 rounded-full cursor-nesw-resize border-2 border-gray-900"
          onMouseDown={handleResizeHandleMouseDown('top-right')}
          aria-label="Resize tattoo"
          role="slider"
        />
        <div
          className="absolute -bottom-2 -left-2 w-5 h-5 bg-amber-500 rounded-full cursor-nesw-resize border-2 border-gray-900"
          onMouseDown={handleResizeHandleMouseDown('bottom-left')}
          aria-label="Resize tattoo"
          role="slider"
        />
        <div
          className="absolute -bottom-2 -right-2 w-5 h-5 bg-amber-500 rounded-full cursor-nwse-resize border-2 border-gray-900"
          onMouseDown={handleResizeHandleMouseDown('bottom-right')}
          aria-label="Resize tattoo"
          role="slider"
        />
        
        {/* Rotate Handle */}
        <div
          className="absolute -top-6 left-1/2 -translate-x-1/2 w-5 h-5 bg-amber-500 rounded-full cursor-alias border-2 border-gray-900 flex items-center justify-center"
          onMouseDown={handleRotateHandleMouseDown}
          aria-label="Rotate tattoo"
          role="slider"
        >
          <RotateIcon className="w-3 h-3 text-gray-900" />
        </div>
      </div>
    </div>
  );
};

export default Editor;
