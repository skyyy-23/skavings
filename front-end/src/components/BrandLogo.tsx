import { cn } from 'cn'

type BrandLogoProps = {
  variant?: 'mark' | 'full'
  className?: string
}

export function BrandLogo({ variant = 'mark', className }: BrandLogoProps) {
  if (variant === 'full') {
    return (
      <img
        src="/logo.png"
        alt="Skavings"
        className={cn('h-auto w-44', className)}
      />
    )
  }

  return (
    <img
      src="/logo-mark.png"
      alt=""
      className={cn('size-9 rounded-lg object-contain', className)}
    />
  )
}
