import Image from 'next/image'
import Link from 'next/link'
import { TestModeBadge } from './TestModeBadge'

/**
 * Header brand block: the AnyTax logo (linking back to the landing page), the
 * fictional partner product name it is integrated into, and the test-mode
 * badge. Used by both demo portals.
 */
export function AppBrand({ app }: { app: 'FinanceApp' | 'PartnerPortal' }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Link href="/" className="shrink-0" aria-label="AnyTax integration examples home">
        <Image
          src="/anytax_logo_with_name_brand.png"
          alt="AnyTax"
          width={186}
          height={36}
          className="h-9 w-auto"
        />
      </Link>
      <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-gray-200 sm:block" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold leading-tight text-text-primary">{app}</p>
        <p className="truncate text-[10px] leading-tight text-text-tertiary">
          demo partner product
        </p>
      </div>
      <TestModeBadge />
    </div>
  )
}
