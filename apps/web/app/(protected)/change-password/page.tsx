'use client';

import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { logOut } from '@/redux/slices/authSlice';
import { useAppDispatch } from '@/redux/hooks';
import { useChangePasswordMutation } from '@/redux/services/authApi';
import InputField from '@/components/shared/authModal/input';

export default function ChangePasswordPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (formData: FormData) => {
    const currentPassword = formData.get('currentPassword') as string;
    const newPassword = formData.get('newPassword') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setError(null);

    try {
      await changePassword({ currentPassword, newPassword }).unwrap();
      dispatch(logOut());
      toast.success('Password changed! Please sign in with your new password.');
      router.push('/login');
    } catch (err: any) {
      const message =
        err?.data?.errors?.newPassword?.[0] || err?.data?.message || 'Failed to change password';
      setError(message);
      toast.error(message);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl md:text-4xl font-bold text-white">Security</h1>
        <p className="text-gray-400 mt-1">Change your password</p>
      </div>

      <Card className="bg-zinc-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-white">Change Password</CardTitle>
          <CardDescription className="text-gray-200">
            You&apos;ll be signed out of all devices after changing your password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleSubmit} className="space-y-4 max-w-md">
            <InputField
              type="password"
              name="currentPassword"
              id="currentPassword"
              label="Current Password"
              placeholder="Enter current password"
            />
            <InputField
              type="password"
              name="newPassword"
              id="newPassword"
              label="New Password"
              placeholder="Min. 8 characters"
            />
            <InputField
              type="password"
              name="confirmPassword"
              id="confirmPassword"
              label="Confirm New Password"
              placeholder="Re-enter new password"
            />

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="bg-primary text-white hover:bg-primary-600"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Change Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
