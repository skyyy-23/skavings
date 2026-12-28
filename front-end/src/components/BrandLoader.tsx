import { cn } from 'cn'
import { BrandLogo } from '@/components/BrandLogo'

type BrandLoaderProps = {
  label?: string
  size?: 'sm' | 'md' | 'lg'
  fullScreen?: boolean
  className?: string
}

const sizeClassName = {
  sm: 'size-8',
  md: 'size-12',
  lg: 'size-16',
} as const

export function BrandLoader({
  label = 'Loading',
  size = 'md',
  fullScreen = false,
  className,
}: BrandLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        'flex items-center justify-center',
        fullScreen ? 'min-h-svh bg-background' : 'w-full py-10',
        className,
      )}
    >
      <BrandLogo
        className={cn(
          sizeClassName[size],
          'animate-pulse motion-reduce:animate-none',
        )}
      />
      <span className="sr-only">{label}</span>
    </div>
  )
}
