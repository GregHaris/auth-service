'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import SignInForm from './SigninForm';
import SignUpForm from './SignupForm';
import { AuthModalProps } from '@/types/authModal.types';
import { API_URL } from '@/constants';

const AuthModal = ({ onClose, onSignInSuccess, defaultMode = 'signIn' }: AuthModalProps) => {
  const [isSignUp, setIsSignUp] = useState(defaultMode === 'signUp');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleAuth = () => {
    setGoogleLoading(true);
    // Redirect to our backend's Google OAuth endpoint
    window.location.href = `${API_URL}/auth/google`;
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="overlay"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          key="modal"
          initial={{ opacity: 0, y: -40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -40, scale: 0.95 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative bg-gray-950 rounded-2xl w-full md:w-112.5 max-h-[95vh]"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 rounded-full hover:bg-zinc-800 text-gray-400 transition-colors"
          >
            <X size={20} />
          </button>

          <div className="overflow-y-auto max-h-[95vh]">
            <div className="px-8 py-12">
              {isSignUp ? (
                <SignUpForm
                  switchToSignIn={() => setIsSignUp(false)}
                  onSignInSuccess={onSignInSuccess}
                  onClose={onClose}
                />
              ) : (
                <SignInForm
                  switchToSignUp={() => setIsSignUp(true)}
                  onSignInSuccess={onSignInSuccess}
                  onClose={onClose}
                />
              )}

              <div className="my-6 flex items-center gap-2">
                <div className="flex-1 h-px bg-gray-400" />
                <span className="text-xs text-gray-400 px-2">OR</span>
                <div className="flex-1 h-px bg-gray-400" />
              </div>

              <Button
                variant="outline"
                onClick={handleGoogleAuth}
                disabled={googleLoading}
                className="w-full hover:bg-gray-100 text-zinc-900 cursor-pointer transition-colors"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-gray-600 mr-2" />
                ) : (
                  <Image
                    src="/assets/icons/google.svg"
                    alt="Google"
                    width={20}
                    height={20}
                    className="mr-2"
                  />
                )}
                {googleLoading ? 'Redirecting...' : 'Continue with Google'}
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
};

export default AuthModal;
