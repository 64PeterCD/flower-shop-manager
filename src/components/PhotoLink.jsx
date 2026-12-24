import { Link, useNavigate } from 'react-router'

// Chờ trang mới vẽ xong (react-router đổi trang trong một transition của React nên không xong ngay).
function waitFor(test, timeout = 600) {
  return new Promise((resolve) => {
    const start = performance.now()
    const tick = () => (test() || performance.now() - start > timeout ? resolve() : setTimeout(tick, 8))
    tick()
  })
}

// Link mở trang một mẫu hoa. Trình duyệt hỗ trợ View Transitions thì ảnh trên thẻ lớn dần thành ảnh của trang mẫu
// (trang đích đánh dấu data-view="<đường dẫn>" và đặt view-transition-name: mau-anh cho ảnh chính).
// Trình duyệt cũ, bấm giữa / Ctrl để mở tab mới, hoặc máy tắt hiệu ứng: chuyển trang như thường.
export default function PhotoLink({ to, children, ...rest }) {
  const navigate = useNavigate()

  function onClick(event) {
    const photo = event.currentTarget.querySelector('.photo')
    const plain = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    if (plain || !photo || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    event.preventDefault()
    photo.style.viewTransitionName = 'mau-anh'
    const transition = document.startViewTransition(() => {
      navigate(to)
      return waitFor(() => document.querySelector(`[data-view="${to}"]`))
    })
    transition.finished.finally(() => {
      photo.style.viewTransitionName = ''
    })
  }

  return (
    <Link to={to} {...rest} onClick={onClick}>
      {children}
    </Link>
  )
}
