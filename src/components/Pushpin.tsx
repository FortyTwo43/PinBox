interface PushpinProps {
  color: string
  highlight?: string
  size?: 'sm' | 'md'
  className?: string
}

export function Pushpin({ color, highlight = '#FFFFFF', size = 'md', className = '' }: PushpinProps) {
  const dimensions = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'

  return (
    <span
      aria-hidden="true"
      className={`pushpin-head inline-block shrink-0 ${dimensions} ${className}`}
      style={{
        background: `radial-gradient(circle at 32% 30%, ${highlight} 0%, ${color} 46%, #1C1917 135%)`,
      }}
    />
  )
}
