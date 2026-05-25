'use client';

import { toast } from 'sonner';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { setCredentials } from '@/redux/slices/authSlice';
import { useAppDispatch } from '@/redux/hooks';
import { useLoginMutation } from '@/redux/services/authApi';
import { SignInFormProps } from '@/types/authModal.types';
import InputField from './input';

const SignInForm = ({ switchToSignUp, onClose, onSignInSuccess }: SignInFormProps) => {
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async (formData: FormData) => {
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    setError(null);

    try {
      const result = await login({ email, password }).unwrap();

      dispatch(
        setCredentials({
          user: result.data.user,
          accessToken: result.data.accessToken,
        }),
      );

      toast.success(`Welcome back!`);
      onSignInSuccess?.();
      onClose();
    } catch (err: any) {
      const message = err?.data?.message || 'Sign in failed';
      setError(message);
      toast.error(message);
    }
  };

  return (
    <>
      <div className="mb-8 text-center space-y-2">
        <h2 className="text-xl md:text-2xl text-gray-200 font-semibold">Sign in</h2>
        <p className="text-sm text-gray-400">Welcome back! Please sign in to continue</p>
      </div>

      <form action={handleSignIn} className="flex flex-col gap-4">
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
          placeholder="Password"
        />
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full cursor-pointer bg-primary text-white hover:bg-primary-700 disabled:opacity-60"
        >
          {isLoading ? 'Signing In...' : 'Sign In'}
        </Button>
      </form>

      <div className="text-zinc-400 text-xs mt-2">
        <span>Don&apos;t have an account?</span>{' '}
        <button onClick={switchToSignUp} className="text-zinc-200 hover:underline cursor-pointer">
          Sign up
        </button>
      </div>

      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
    </>
  );
};

export default SignInForm;
