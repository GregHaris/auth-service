'use client';

import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { logOut } from '@/redux/slices/authSlice';
import { setCredentials } from '@/redux/slices/authSlice';
import { useAppDispatch } from '@/redux/hooks';
import { useAppSelector } from '@/redux/hooks';
import { useUpdateMeMutation, useDeleteAccountMutation } from '@/redux/services/authApi';
import InputField from '@/components/shared/authModal/input';

export default function ProfilePage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const [updateMe, { isLoading: isUpdating }] = useUpdateMeMutation();
  const [deleteAccount, { isLoading: isDeleting }] = useDeleteAccountMutation();
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!user) return null;

  const handleUpdateProfile = async (formData: FormData) => {
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;

    setError(null);

    try {
      const result = await updateMe({
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        email: email !== user.email ? email : undefined,
      }).unwrap();

      dispatch(
        setCredentials({
          user: result.data.user,
          accessToken: useAppSelector((state) => state.auth).accessToken!,
        }),
      );

      toast.success('Profile updated!');
    } catch (err: any) {
      const message = err?.data?.message || 'Failed to update profile';
      setError(message);
      toast.error(message);
    }
  };

  const handleDeleteAccount = async (formData: FormData) => {
    const password = formData.get('password') as string;
    if (!password) return;

    try {
      await deleteAccount({ password }).unwrap();
      dispatch(logOut());
      toast.success('Account deleted.');
      router.push('/login');
    } catch (err: any) {
      const message = err?.data?.message || 'Failed to delete account';
      setError(message);
      toast.error(message);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl md:text-4xl font-bold text-white">Profile</h1>
        <p className="text-gray-400 mt-1">Manage your account information</p>
      </div>

      {/* Update Profile */}
      <Card className="bg-zinc-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-white">Personal Information</CardTitle>
          <CardDescription className="text-gray-200">
            Update your name and email address
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleUpdateProfile} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <InputField
                type="text"
                name="firstName"
                id="firstName"
                label="First Name"
                placeholder="Jane"
                defaultValue={user.firstName || ''}
              />
              <InputField
                type="text"
                name="lastName"
                id="lastName"
                label="Last Name"
                placeholder="Doe"
                defaultValue={user.lastName || ''}
              />
            </div>
            <InputField
              type="email"
              name="email"
              id="email"
              label="Email"
              placeholder="jane@example.com"
              defaultValue={user.email}
            />
            <Button
              type="submit"
              disabled={isUpdating}
              className="bg-primary text-white hover:bg-primary-600"
            >
              {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="bg-zinc-900 border-red-900/50">
        <CardHeader>
          <CardTitle className="text-red-400">Danger Zone</CardTitle>
          <CardDescription className="text-gray-200">
            Permanently delete your account and all associated data. This action cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!showDeleteConfirm ? (
            <Button
              onClick={() => setShowDeleteConfirm(true)}
              variant="outline"
              className="border-red-800 text-red-400 hover:bg-red-950"
            >
              Delete Account
            </Button>
          ) : (
            <form action={handleDeleteAccount} className="space-y-4">
              <InputField
                type="password"
                name="password"
                id="password"
                label="Enter your password to confirm"
                placeholder="Current password"
              />
              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={isDeleting}
                  className="bg-red-600 text-white hover:bg-red-700"
                >
                  {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Confirm Delete
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="border-gray-700 text-gray-300"
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
