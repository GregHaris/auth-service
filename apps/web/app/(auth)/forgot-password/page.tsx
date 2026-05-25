'use client';

import { ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { useForgotPasswordMutation } from '@/redux/services/authApi';
import InputField from '@/components/shared/authModal/input';

export default function ForgotPasswordPage() {
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');

  const handleSubmit = async (formData: FormData) => {
    const emailInput = formData.get('email') as string;
    setEmail(emailInput);

    try {
      await forgotPassword({ email: emailInput }).unwrap();
      setSent(true);
      toast.success('If an account exists, a reset link has been sent.');
    } catch {
      // Still show success to prevent user enumeration
      setSent(true);
    }
  };

  if (sent) {
    return (
      <div className="space-y-8 text-center">
        <div className="flex justify-center">
          <div className="bg-green-500/10 p-4 rounded-full">
            <CheckCircle className="h-12 w-12 text-green-400" />
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl md:text-4xl font-bold text-white">Check your email</h2>
          <p className="text-gray-200">
            If an account exists with <strong className="text-white">{email}</strong>, we&apos;ve
            sent a password reset link.
          </p>
          <p className="text-sm text-zinc-400">The link expires in 1 hour.</p>
        </div>
        <Link href="/login" className="text-zinc-200 hover:underline text-sm inline-block">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Link
          href="/login"
          className="text-gray-400 hover:text-white flex items-center gap-2 text-sm"
        >
          <ArrowLeft size={16} />
          Back to sign in
        </Link>
        <h2 className="text-2xl md:text-4xl font-bold text-white">Forgot password</h2>
        <p className="text-gray-200">Enter your email and we&apos;ll send you a reset link.</p>
      </div>

      <form action={handleSubmit} className="space-y-4">
        <InputField
          type="email"
          name="email"
          id="email"
          label="Email address"
          placeholder="jane@example.com"
        />
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full border-blue-500 text-white bg-blue-500 hover:bg-blue-600 cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Send Reset Link'}
        </Button>
      </form>
    </div>
  );
}
