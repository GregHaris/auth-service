'use client';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Image from 'next/image';

import { API_URL } from '@/constants';
import { Button } from '@/components/ui/button';
import { setCredentials } from '@/redux/slices/authSlice';
import { useAppDispatch } from '@/redux/hooks';
import {
  useRegisterMutation,
  useResendOtpMutation,
  useVerifyEmailMutation,
} from '@/redux/services/authApi';
import InputField from '@/components/shared/authModal/input';

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [register, { isLoading }] = useRegisterMutation();
  const [verifyEmail, { isLoading: isVerifying }] = useVerifyEmailMutation();
  const [resendOtp] = useResendOtpMutation();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'register' | 'verify'>('register');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleRegister = async (formData: FormData) => {
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (password !== confirmPassword) {
      setError('Passwords do not match');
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
      setStep('verify');
      toast.success('Account created! Check your email for the verification code.');
    } catch (err: any) {
      const message = err?.data?.message || 'Registration failed';
      setError(message);
      toast.error(message);
    }
  };

  const handleVerify = async (formData: FormData) => {
    const code = formData.get('code') as string;
    if (!code) return;

    try {
      await verifyEmail({ otp: code }).unwrap();
      toast.success('Email verified! Welcome aboard.');
      router.push('/dashboard');
    } catch (err: any) {
      const message = err?.data?.message || 'Invalid verification code';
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

  const handleGoogleAuth = () => {
    setGoogleLoading(true);
    window.location.href = `${API_URL}/auth/google`;
  };

  if (step === 'verify') {
    return (
      <div className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl md:text-4xl font-bold text-white">Verify your email</h2>
          <p className="text-gray-200">
            We&apos;ve sent a 6-digit code to{' '}
            <strong className="text-white">{registeredEmail}</strong>
          </p>
        </div>

        <form action={handleVerify} className="space-y-4">
          <InputField
            type="text"
            name="code"
            id="code"
            label="Verification Code"
            placeholder="Enter 6-digit code"
          />

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            disabled={isVerifying}
            className="w-full border-blue-500 text-white bg-blue-500 hover:bg-blue-600 cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isVerifying ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Verify Email'}
          </Button>

          <button
            type="button"
            onClick={handleResendCode}
            className="w-full text-sm text-zinc-200 hover:underline text-center"
          >
            Didn&apos;t receive the code? Resend
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-4xl font-bold text-white">Create your account</h2>
        <p className="text-gray-200">Fill in your details to get started</p>
      </div>

      <form action={handleRegister} className="space-y-4">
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
          placeholder="Min. 8 characters"
        />
        <InputField
          type="password"
          name="confirmPassword"
          id="confirmPassword"
          label="Confirm Password"
          placeholder="Re-enter password"
        />

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full border-blue-500 text-white bg-blue-500 hover:bg-blue-600 cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Create Account'}
        </Button>
      </form>

      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-zinc-700" />
        <span className="text-xs text-zinc-300">OR</span>
        <div className="flex-1 h-px bg-zinc-700" />
      </div>

      <Button
        variant="outline"
        onClick={handleGoogleAuth}
        disabled={googleLoading}
        className="google-button"
      >
        {googleLoading ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <Image
            src="/assets/icons/google.svg"
            alt="Google"
            width={20}
            height={20}
            className="mr-2"
          />
        )}
        Continue with Google
      </Button>

      <p className="text-center text-sm text-zinc-400">
        Already have an account?{' '}
        <Link href="/login" className="text-zinc-200 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
