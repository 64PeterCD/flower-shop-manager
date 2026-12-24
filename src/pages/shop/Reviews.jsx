import Photo from '../../components/Photo.jsx'
import RatingBadge from './RatingBadge.jsx'

function Stars({ value }) {
  return (
    <span className="rating__stars" role="img" aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} viewBox="0 0 24 24" width="16" height="16" className={star <= value ? 'rating__on' : 'rating__off'} aria-hidden="true">
          <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" />
        </svg>
      ))}
    </span>
  )
}

// "Khách nói gì": lời khen thật chủ shop chép lại từ Google Maps, Zalo, Facebook, kèm điểm Google của shop.
// Chưa có lời nào thì chỉ hiện điểm Google kèm nút mở Google Maps; thiếu cả hai thì không hiện.
export default function Reviews({ shop, reviews }) {
  const onGoogle = Number(shop.googleRating) > 0 && Boolean(shop.mapUrl)
  if (reviews.length === 0 && !onGoogle) return null

  return (
    <section className="proof" aria-labelledby="proof-title">
      <div className="proof__inner">
        <div className="proof__head">
          <h2 id="proof-title" className="proof__title">
            Khách nói gì về shop
          </h2>
          <RatingBadge shop={shop} tone="dark" />
        </div>
        {reviews.length === 0 && (
          <div className="proof__more">
            <p>Khách đã mua chấm điểm và viết nhận xét về shop trên Google Maps. Bạn mở ra đọc trước khi đặt cho yên tâm.</p>
            <a href={shop.mapUrl} target="_blank" rel="noreferrer" className="btn btn--sm">
              Đọc đánh giá trên Google Maps
            </a>
          </div>
        )}
        {reviews.length > 0 && (
          <ul className="proof__row">
            {reviews.map((review) => (
              <li key={review.id} className="quote">
                {review.imageUrl && (
                  <span className="quote__photo">
                    <Photo src={review.imageUrl} maxWidth={640} sizes="280px" />
                  </span>
                )}
                <Stars value={review.stars} />
                <blockquote>{review.text}</blockquote>
                <p className="quote__by">
                  <strong>{review.name}</strong>
                  {review.source && <span>{review.source === 'Tại shop' ? 'Nói tại shop' : `Trên ${review.source}`}</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
