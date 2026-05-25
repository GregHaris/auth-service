'use client';

import { CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, Suspense } from 'react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { useResetPasswordMutation } from '@/redux/services/authApi';
import InputField from '@/components/shared/authModal/input';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!token) {
      setError('Invalid reset link. Please request a new one.');
      return;
    }

    setError(null);

    try {
      await resetPassword({ token, password }).unwrap();
      setSuccess(true);
      toast.success('Password has been reset!');
      setTimeout(() => router.push('/login'), 3000);
    } catch (err: any) {
      const message = err?.data?.message || 'Failed to reset password. The link may have expired.';
      setError(message);
      toast.error(message);
    }
  };

  if (success) {
    return (
      <div className="space-y-8 text-center">
        <div className="flex justify-center">
          <div className="bg-green-500/10 p-4 rounded-full">
            <CheckCircle className="h-12 w-12 text-green-400" />
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl md:text-4xl font-bold text-white">Password reset!</h2>
          <p className="text-gray-200">Your password has been changed. Redirecting to sign in...</p>
        </div>
        <Link href="/login" className="text-zinc-200 hover:underline text-sm">
          Go to sign in
        </Link>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="space-y-8 text-center">
        <div className="space-y-2">
          <h2 className="text-2xl md:text-4xl font-bold text-white">Invalid link</h2>
          <p className="text-gray-200">This reset link is invalid or missing a token.</p>
        </div>
        <Link href="/forgot-password" className="text-zinc-200 hover:underline text-sm">
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-2xl md:text-4xl font-bold text-white">Reset password</h2>
        <p className="text-gray-200">Enter your new password below.</p>
      </div>

      <form action={handleSubmit} className="space-y-4">
        <InputField
          type="password"
          name="password"
          id="password"
          label="New Password"
          placeholder="Min. 8 characters"
        />
        <InputField
          type="password"
          name="confirmPassword"
          id="confirmPassword"
          label="Confirm New Password"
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
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Reset Password'}
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Loader2 className="h-8 w-8 animate-spin mx-auto" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
