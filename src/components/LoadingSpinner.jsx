import { memo } from 'react'

const SIZES = {
  xs: { outer: 20, inner: 14, border: 2 },
  sm: { outer: 32, inner: 22, border: 3 },
  md: { outer: 48, inner: 34, border: 4 },
  lg: { outer: 72, inner: 52, border: 5 },
  xl: { outer: 100, inner: 72, border: 6 }
}

/**
 * LoadingSpinner
 * @param {string}  size      - 'xs' | 'sm' | 'md' | 'lg' | 'xl'
 * @param {string}  message   - optional text below the spinner
 * @param {boolean} fullPage  - center on full page
 * @param {boolean} overlay   - dark overlay behind spinner
 * @param {string}  color     - CSS color string for the arc
 */
function LoadingSpinner({
  size = 'md',
  message,
  fullPage = false,
  overlay = false,
  color = 'var(--accent)'
}) {
  const { outer, inner, border } = SIZES[size] || SIZES.md

  const spinner = (
    <div
      className="spinner"
      style={{
        width: outer,
        height: outer,
        '--spinner-color': color,
        '--spinner-border': `${border}px`
      }}
    >
      <div
        className="spinner__ring"
        style={{
          width: outer,
          height: outer,
          borderWidth: border,
          borderTopColor: color
        }}
      />
      <div
        className="spinner__inner"
        style={{
          width: inner,
          height: inner,
          borderWidth: border - 1,
          borderBottomColor: color
        }}
      />
    </div>
  )

  if (fullPage) {
    return (
      <div className={`spinner-page ${overlay ? 'spinner-page--overlay' : ''}`}>
        {spinner}
        {message && <p className="spinner-message">{message}</p>}
      </div>
    )
  }

  return (
    <div className="spinner-wrap">
      {spinner}
      {message && <p className="spinner-message spinner-message--inline">{message}</p>}
    </div>
  )
}

// ── Skeleton primitives ───────────────────────────────────────────────────────

export const SkeletonBox = memo(({ width, height, rounded = false, className = '' }) => (
  <div
    className={`skeleton-box ${rounded ? 'skeleton-box--rounded' : ''} ${className}`}
    style={{ width, height }}
  />
))

SkeletonBox.displayName = 'SkeletonBox'

export const SkeletonText = memo(({ lines = 1, widths }) => (
  <div className="skeleton-text">
    {Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        className="skeleton-line"
        style={{ width: widths?.[i] || (i === lines - 1 && lines > 1 ? '60%' : '100%') }}
      />
    ))}
  </div>
))

SkeletonText.displayName = 'SkeletonText'

// ── Detail page skeleton ──────────────────────────────────────────────────────

export const DetailSkeleton = memo(() => (
  <div className="detail-skeleton">
    <div className="detail-skeleton__hero">
      <SkeletonBox width={200} height={300} className="detail-skeleton__cover" />
      <div className="detail-skeleton__meta">
        <SkeletonText lines={1} widths={['70%']} />
        <SkeletonText lines={1} widths={['40%']} />
        <SkeletonText lines={3} />
        <div className="detail-skeleton__tags">
          {[80, 60, 70, 55, 65].map((w, i) => (
            <SkeletonBox key={i} width={w} height={24} rounded />
          ))}
        </div>
      </div>
    </div>
    <div className="detail-skeleton__chapters">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="detail-skeleton__chapter-row">
          <SkeletonBox width="30%" height={16} />
          <SkeletonBox width="20%" height={14} />
        </div>
      ))}
    </div>
  </div>
))

DetailSkeleton.displayName = 'DetailSkeleton'

// ── Page skeleton for reader ──────────────────────────────────────────────────

export const ReaderSkeleton = memo(() => (
  <div className="reader-skeleton">
    <div className="reader-skeleton__bar">
      <SkeletonBox width={120} height={32} rounded />
      <SkeletonBox width={200} height={32} rounded />
      <SkeletonBox width={80} height={32} rounded />
    </div>
    <div className="reader-skeleton__page">
      <SkeletonBox width="100%" height={600} />
    </div>
  </div>
))

ReaderSkeleton.displayName = 'ReaderSkeleton'

export default memo(LoadingSpinner)
