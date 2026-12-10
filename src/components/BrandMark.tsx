import { Pushpin } from './Pushpin'

interface BrandMarkProps {
  size?: 'sm' | 'md'
}

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  const boxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl'
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${boxSize} relative inline-flex items-center justify-center border border-[#D4C4A4] bg-[#FBF0C9] shadow-xs`}
        aria-hidden="true"
      >
        <Pushpin color="#D95D39" highlight="#FDE4D8" size="sm" className="-mt-1" />
      </span>
      <span className={`font-display ${textSize} font-bold tracking-tight text-[#1C1917]`}>
        PinBox
      </span>
    </span>
  )
}
