import Image from 'next/image'
import Link from 'next/link'
import { TestModeBadge } from '@/app/components/TestModeBadge'
import { LoginForm } from './LoginForm'

/**
 * The single sign-in for both demo portals. Already-signed-in visitors never
 * reach this page — the middleware forwards them to `next` (or the dashboard).
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link href="/" aria-label="AnyTax integration examples home">
        <Image
          src="/anytax_logo_with_name_brand.png"
          alt="AnyTax"
          width={186}
          height={36}
          priority
          className="mb-6 h-9 w-auto"
        />
      </Link>
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold text-text-primary">Sign in</h1>
            <TestModeBadge />
          </div>
          <p className="mt-3 text-sm text-text-secondary">
            One demo account for both portals — FinanceApp and PartnerPortal.
          </p>
        </div>
        <LoginForm next={next} />
        <p className="mt-6 rounded-lg border border-gray-100 bg-surface-tertiary px-3 py-2 text-xs text-text-secondary">
          Demo credentials come from <code className="font-medium">.env</code> — defaults{' '}
          <code className="font-medium">demo.user@example.com</code> /{' '}
          <code className="font-medium">password123</code>
        </p>
      </div>
      <Link
        href="/"
        className="mt-6 text-sm text-text-secondary transition-colors hover:text-text-primary"
      >
        ← All integration examples
      </Link>
    </div>
  )
}
