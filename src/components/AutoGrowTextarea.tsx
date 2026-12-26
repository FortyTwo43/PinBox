import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type TextareaHTMLAttributes,
} from 'react'
import { computeAutoGrowHeight, DEFAULT_MAX_TEXTAREA_ROWS } from '../utils/textarea'

interface AutoGrowTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'rows'> {
  value: string
  maxRows?: number
  onSubmitRequest?: () => void
}

export const AutoGrowTextarea = forwardRef<HTMLTextAreaElement, AutoGrowTextareaProps>(
  function AutoGrowTextarea(
    {
      value,
      maxRows = DEFAULT_MAX_TEXTAREA_ROWS,
      onSubmitRequest,
      onKeyDown,
      className = '',
      ...rest
    },
    forwardedRef,
  ) {
    const innerRef = useRef<HTMLTextAreaElement>(null)

    useImperativeHandle(forwardedRef, () => innerRef.current as HTMLTextAreaElement, [])

    const adjustHeight = useCallback(() => {
      const el = innerRef.current
      if (!el) return

      el.style.height = 'auto'
      const computed = window.getComputedStyle(el)
      const parsedLineHeight = Number.parseFloat(computed.lineHeight)
      const parsedFontSize = Number.parseFloat(computed.fontSize) || 14
      const lineHeight = Number.isFinite(parsedLineHeight)
        ? parsedLineHeight
        : parsedFontSize * 1.43
      const paddingTop = Number.parseFloat(computed.paddingTop) || 0
      const paddingBottom = Number.parseFloat(computed.paddingBottom) || 0
      const borderTop = Number.parseFloat(computed.borderTopWidth) || 0
      const borderBottom = Number.parseFloat(computed.borderBottomWidth) || 0

      const { height, overflowY } = computeAutoGrowHeight({
        scrollHeight: el.scrollHeight,
        lineHeight,
        verticalPadding: paddingTop + paddingBottom,
        verticalBorder: borderTop + borderBottom,
        maxRows,
      })

      el.style.height = `${height}px`
      el.style.overflowY = overflowY
    }, [maxRows])

    useLayoutEffect(() => {
      adjustHeight()
    }, [value, adjustHeight])

    useEffect(() => {
      window.addEventListener('resize', adjustHeight)
      return () => window.removeEventListener('resize', adjustHeight)
    }, [adjustHeight])

    function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
      onKeyDown?.(e)
      if (e.defaultPrevented) return

      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault()
        onSubmitRequest?.()
      }
    }

    return (
      <textarea
        ref={innerRef}
        rows={1}
        value={value}
        onKeyDown={handleKeyDown}
        className={`resize-none leading-5 ${className}`}
        {...rest}
      />
    )
  },
)
