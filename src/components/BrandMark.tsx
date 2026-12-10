import { Pin } from 'lucide-react'

interface BrandMarkProps {
  size?: 'sm' | 'md'
}

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  const boxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl'
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-4.5 w-4.5'
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${boxSize} inline-flex items-center justify-center bg-[#18181B] text-[#F7F7F5] shadow-xs`}
        aria-hidden="true"
      >
        <Pin className={`${iconSize} rotate-45`} strokeWidth={2.2} />
      </span>
      <span className={`font-display ${textSize} font-bold tracking-tight text-[#18181B]`}>
        PinBox
      </span>
    </span>
  )
}
