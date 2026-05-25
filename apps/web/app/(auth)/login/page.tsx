'use client';

import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

import { API_URL } from '@/constants';
import { Button } from '@/components/ui/button';
import { setCredentials } from '@/redux/slices/authSlice';
import { useAppDispatch } from '@/redux/hooks';
import { useLoginMutation } from '@/redux/services/authApi';
import InputField from '@/components/shared/authModal/input';

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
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

      toast.success('Welcome back!');
      router.push('/dashboard');
    } catch (err: any) {
      const message = err?.data?.message || 'Invalid email or password';
      setError(message);
      toast.error(message);
    }
  };

  const handleGoogleAuth = () => {
    setGoogleLoading(true);
    window.location.href = `${API_URL}/auth/google`;
  };

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-4xl font-bold text-white">Sign in</h2>
        <p className="text-gray-200">Welcome back! Please sign in to continue</p>
      </div>

      <form action={handleSubmit} className="space-y-4">
        <InputField
          type="email"
          name="email"
          id="email"
          label="Email"
          placeholder="jane@example.com"
        />
        <div className="space-y-1">
          <InputField
            type="password"
            name="password"
            id="password"
            label="Password"
            placeholder="Password"
          />
          <div className="text-right">
            <Link href="/forgot-password" className="text-xs text-zinc-300 hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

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
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Sign In'}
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
        Don&apos;t have an account?{' '}
        <Link href="/register" className="text-zinc-200 hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
