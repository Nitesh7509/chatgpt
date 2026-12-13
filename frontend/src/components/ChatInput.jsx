import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Mic, MicOff, Square, Sparkles, X, AlertCircle } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const SPEECH_ERROR_MESSAGES = {
  'not-allowed': 'Microphone permission denied. Allow mic access in your browser settings.',
  'service-not-allowed': 'Speech recognition service is blocked by your browser.',
  'no-speech': 'No speech was detected. Please try speaking again.',
  'audio-capture': 'No microphone detected. Check your audio input device.',
  network: 'Speech recognition failed due to a network issue.',
};

export const ChatInput = ({ onSend, onStop, isGenerating, disabled }) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState(null);
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);
  const { showWarning } = useToast();

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(scrollHeight, 200)}px`;
    }
  }, [input]);

  // Speech to Text support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setSpeechError(null);
        setInput((prev) => (prev ? prev + ' ' + currentTranscript : currentTranscript));
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event?.error && event.error !== 'aborted') {
          const msg =
            SPEECH_ERROR_MESSAGES[event.error] || `Voice input error (${event.error}).`;
          setSpeechError(msg);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, []);

  const toggleSpeech = () => {
    setSpeechError(null);
    if (!recognitionRef.current) {
      const msg = 'Speech recognition is not supported in this browser.';
      setSpeechError(msg);
      showWarning(msg, { title: 'Voice Input Unavailable' });
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn('Speech start error:', err);
        setIsListening(false);
        setSpeechError('Could not start microphone dictation. Please try again.');
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();

    if (isGenerating) {
      if (onStop) onStop();
      return;
    }

    if (!input.trim() || disabled) return;

    setSpeechError(null);
    onSend(input);
    setInput('');
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setIsListening(false);
    }
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  return (
    <div className="chat-input-wrapper">
      {speechError && (
        <div className="input-error-pill" role="alert">
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{speechError}</span>
          </div>
          <button
            type="button"
            onClick={() => setSpeechError(null)}
            className="input-error-dismiss"
            aria-label="Dismiss voice input error"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="chat-input-container">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            disabled
              ? 'You are offline. Reconnect to send a message...'
              : 'Message Brain Bot... (Shift + Enter for new line)'
          }
          disabled={disabled}
          rows={1}
          className="chat-textarea"
        />

        <div className="chat-input-actions">
          {input.length > 0 && (
            <button
              type="button"
              onClick={() => setInput('')}
              className="input-tool-btn clear-text-btn"
              title="Clear text"
            >
              <X size={16} />
            </button>
          )}

          {/* Speech-to-text button */}
          <button
            type="button"
            onClick={toggleSpeech}
            disabled={disabled}
            className={`input-tool-btn mic-btn ${isListening ? 'mic-active' : ''}`}
            title={isListening ? 'Stop listening' : 'Dictate with microphone'}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          {/* Send / Stop Button */}
          <button
            type="submit"
            disabled={(!input.trim() && !isGenerating) || disabled}
            className={`send-button ${input.trim() && !isGenerating ? 'send-ready' : ''} ${
              isGenerating ? 'send-generating' : ''
            }`}
            title={isGenerating ? 'Stop generating' : 'Send message'}
          >
            {isGenerating ? (
              <span className="generating-pulse">
                <Square size={14} className="fill-current" />
              </span>
            ) : (
              <ArrowUp size={18} strokeWidth={2.5} />
            )}
          </button>
        </div>
      </form>

      <div className="input-footer-caption">
        <span className="caption-text">
          <Sparkles size={12} className="inline mr-1" />
          Brain Bot with BrainBot AI & Pinecone Vector Memory. Verify important information.
        </span>
      </div>
    </div>
  );
};
