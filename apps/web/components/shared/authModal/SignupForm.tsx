'use client';

import { toast } from 'sonner';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { setCredentials } from '@/redux/slices/authSlice';
import { SignUpFormProps } from '@/types/authModal.types';
import { useAppDispatch } from '@/redux/hooks';
import {
  useRegisterMutation,
  useResendOtpMutation,
  useVerifyEmailMutation,
} from '@/redux/services/authApi';
import InputField from './input';

const SignUpForm = ({ switchToSignIn, onClose, onSignInSuccess }: SignUpFormProps) => {
  const dispatch = useAppDispatch();
  const [register, { isLoading }] = useRegisterMutation();
  const [verifyEmail, { isLoading: isVerifying }] = useVerifyEmailMutation();
  const [resendOtp] = useResendOtpMutation();
  const [error, setError] = useState<string | null>(null);
  const [pendingVerification, setPendingVerification] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  const handleSignUp = async (formData: FormData) => {
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setError(null);

    try {
      const result = await register({ firstName, lastName, email, password }).unwrap();

      dispatch(
        setCredentials({
          user: result.data.user,
          accessToken: result.data.accessToken,
        }),
      );

      setRegisteredEmail(email);
      setPendingVerification(true);
      toast.success('Account created! Please verify your email.');
    } catch (err: any) {
      const message = err?.data?.message || 'Registration failed';
      setError(message);
      toast.error(message);
    }
  };

  const handleVerify = async (formData: FormData) => {
    const code = formData.get('code') as string;
    if (!code) {
      toast.error('Please enter the verification code.');
      return;
    }

    try {
      await verifyEmail({ otp: code }).unwrap();
      toast.success('Email verified!');
      onSignInSuccess?.();
      onClose();
    } catch (err: any) {
      const message = err?.data?.message || 'Verification failed';
      setError(message);
      toast.error(message);
    }
  };

  const handleResendCode = async () => {
    try {
      await resendOtp({ email: registeredEmail }).unwrap();
      toast.success('Verification code resent!');
    } catch {
      toast.error('Failed to resend code.');
    }
  };

  return (
    <>
      {!pendingVerification ? (
        <>
          <div className="mb-8 text-center space-y-2">
            <h2 className="text-xl md:text-2xl text-gray-200 font-semibold">Create your account</h2>
            <p className="text-sm text-gray-400">Fill in your details to get started</p>
          </div>

          <form action={handleSignUp} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <InputField
                type="text"
                name="firstName"
                id="firstName"
                label="First Name"
                placeholder="Jane"
              />
              <InputField
                type="text"
                name="lastName"
                id="lastName"
                label="Last Name"
                placeholder="Doe"
              />
            </div>
            <InputField
              type="email"
              name="email"
              id="email"
              label="Email"
              placeholder="jane@example.com"
            />
            <InputField
              type="password"
              name="password"
              id="password"
              label="Password"
              placeholder="********"
            />
            <InputField
              type="password"
              name="confirmPassword"
              id="confirmPassword"
              label="Confirm Password"
              placeholder="********"
            />

            {error && <p className="text-sm text-red-500 mt-2">{error}</p>}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full cursor-pointer bg-primary text-white hover:bg-primary disabled:opacity-60"
            >
              {isLoading ? 'Creating Account...' : 'Sign Up'}
            </Button>
          </form>

          <div className="text-zinc-400 text-xs mt-2">
            <span>Already have an account?</span>{' '}
            <button
              onClick={switchToSignIn}
              className="text-zinc-200 hover:underline cursor-pointer py-4"
            >
              Sign in
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mb-8 text-center space-y-2">
            <h2 className="font-semibold text-xl md:text-2xl text-gray-200">Verify your email</h2>
            <p className="text-sm text-zinc-400">
              We've sent a 6-digit code to <strong>{registeredEmail}</strong>.
            </p>
          </div>

          <form action={handleVerify} className="flex flex-col gap-6">
            <InputField
              type="text"
              name="code"
              id="code"
              label="Verification Code"
              placeholder="Enter 6-digit code"
            />
            <Button
              type="submit"
              disabled={isVerifying}
              className="w-full cursor-pointer bg-primary text-white hover:bg-primary disabled:opacity-60 py-4"
            >
              {isVerifying ? 'Verifying...' : 'Verify Email'}
            </Button>
            <button
              type="button"
              onClick={handleResendCode}
              className="text-sm text-zinc-200 hover:underline cursor-pointer"
            >
              Didn't receive the code? Resend
            </button>
          </form>
          {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
        </>
      )}
    </>
  );
};

export default SignUpForm;
