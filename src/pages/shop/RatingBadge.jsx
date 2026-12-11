// Điểm đánh giá trên Google Maps (chủ shop tự nhập ở Quản lý › Shop). Chưa nhập thì không hiện gì.
export default function RatingBadge({ shop, tone = 'light' }) {
  const rating = Number(shop?.googleRating)
  if (!rating) return null

  const score = rating.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const count = shop.googleReviewCount ? `${shop.googleReviewCount.toLocaleString('vi-VN')} đánh giá` : null
  const label = `${score} trên 5 sao trên Google${count ? `, ${count}` : ''}`
  const body = (
    <>
      <span className="rating__stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg key={star} viewBox="0 0 24 24" width="17" height="17" className={star <= Math.round(rating) ? 'rating__on' : 'rating__off'}>
            <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" />
          </svg>
        ))}
      </span>
      <strong>{score}</strong>
      <span>
        trên Google{count ? ` (${count})` : ''}
      </span>
    </>
  )

  return shop.mapUrl ? (
    <a href={shop.mapUrl} className={`rating rating--${tone}`} target="_blank" rel="noreferrer" aria-label={`${label}. Xem trên Google Maps`}>
      {body}
    </a>
  ) : (
    <p className={`rating rating--${tone}`} aria-label={label}>
      {body}
    </p>
  )
}
