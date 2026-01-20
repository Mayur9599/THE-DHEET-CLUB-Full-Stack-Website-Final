import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AnnouncementBar = ({ onHeightChange }) => {
  const [settings, setSettings] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const intervalRef = useRef(null);

  // Compute active messages first
  const activeMessages = useMemo(() => {
    return settings?.messages?.filter(m => m.is_active && m.text) || [];
  }, [settings]);

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    // Report height to parent for header positioning
    if (onHeightChange) {
      if (!settings?.enabled || dismissed || activeMessages.length === 0) {
        onHeightChange(0);
      } else {
        onHeightChange(settings.height || 40);
      }
    }
  }, [settings, dismissed, onHeightChange, activeMessages.length]);

  useEffect(() => {
    // Auto-scroll messages
    if (settings?.auto_scroll && activeMessages.length > 1 && !isHovered) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex(prev => (prev + 1) % activeMessages.length);
      }, (settings.scroll_speed || 5) * 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [settings, isHovered, activeMessages.length]);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/announcement`);
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch announcement settings:', error);
    }
  };

  const handlePrev = () => {
    setCurrentIndex(prev => (prev - 1 + activeMessages.length) % activeMessages.length);
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev + 1) % activeMessages.length);
  };

  const handleDismiss = () => {
    setDismissed(true);
    // Store dismissal in session storage
    sessionStorage.setItem('announcement_dismissed', 'true');
  };

  // Check if already dismissed this session
  useEffect(() => {
    const wasDismissed = sessionStorage.getItem('announcement_dismissed');
    if (wasDismissed) {
      setDismissed(true);
    }
  }, []);

  // Don't render if disabled, dismissed, or no messages
  if (!settings?.enabled || dismissed || activeMessages.length === 0) {
    return null;
  }

  const currentMessage = activeMessages[currentIndex];
  const barHeight = settings.height || 40;
  const fontSizeDesktop = settings.font_size_desktop || 14;
  const fontSizeMobile = settings.font_size_mobile || 12;

  const MessageContent = () => (
    <span className="text-center">
      {currentMessage.text}
      {currentMessage.link && (
        <Link 
          to={currentMessage.link} 
          className="ml-2 underline underline-offset-2 hover:no-underline font-medium"
        >
          Shop Now →
        </Link>
      )}
    </span>
  );

  return (
    <div 
      className="w-full z-[60] transition-all duration-300"
      style={{ 
        backgroundColor: settings.background_color || '#0E0E0E',
        color: settings.text_color || '#EDE9E2'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      data-testid="announcement-bar"
    >
      <style>{`
        @media (min-width: 768px) {
          [data-testid="announcement-bar-content"] {
            font-size: ${fontSizeDesktop}px !important;
          }
          [data-testid="announcement-bar-inner"] {
            min-height: ${barHeight}px !important;
          }
        }
      `}</style>
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 relative">
        <div 
          className="flex items-center justify-center py-2.5"
          style={{ minHeight: `${barHeight}px` }}
          data-testid="announcement-bar-inner"
        >
          {/* Previous Arrow - Only show if multiple messages */}
          {activeMessages.length > 1 && (
            <button 
              onClick={handlePrev}
              className="absolute left-4 p-1 opacity-60 hover:opacity-100 transition-opacity hidden md:block"
              aria-label="Previous message"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {/* Message with animation */}
          <div 
            className="tracking-wide uppercase overflow-hidden"
            style={{ fontSize: `${fontSizeMobile}px` }}
            data-testid="announcement-bar-content"
          >
            <div 
              className="transition-opacity duration-300"
              key={currentIndex}
            >
              <MessageContent />
            </div>
          </div>

          {/* Next Arrow - Only show if multiple messages */}
          {activeMessages.length > 1 && (
            <button 
              onClick={handleNext}
              className="absolute right-12 md:right-10 p-1 opacity-60 hover:opacity-100 transition-opacity hidden md:block"
              aria-label="Next message"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {/* Dismiss Button */}
          <button 
            onClick={handleDismiss}
            className="absolute right-4 p-1 opacity-60 hover:opacity-100 transition-opacity"
            aria-label="Dismiss announcement"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dots indicator for multiple messages on mobile */}
        {activeMessages.length > 1 && (
          <div className="flex justify-center gap-1.5 pb-2 md:hidden">
            {activeMessages.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  idx === currentIndex ? 'bg-current opacity-100' : 'bg-current opacity-30'
                }`}
                aria-label={`Go to message ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AnnouncementBar;
