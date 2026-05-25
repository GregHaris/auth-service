export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Left side - Branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 bg-linear-to-br from-zinc-900 to-zinc-950 items-center justify-center p-12">
        <div className="max-w-md text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4">AuthService</h1>
          <p className="text-zinc-200 text-base md:text-lg">
            Secure authentication for your applications. Sign in with email or Google.
          </p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
