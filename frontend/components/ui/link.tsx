import NextLink from 'next/link'
import { cn } from '@/lib/utils'

export function Link({
  href,
  className,
  ...props
}: React.ComponentProps<typeof NextLink>) {
  return (
    <NextLink
      href={href}
      className={cn('transition-colors hover:text-primary', className)}
      {...props}
    />
  )
}
