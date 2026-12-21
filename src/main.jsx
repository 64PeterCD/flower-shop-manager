import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'
import AuthProvider from './context/AuthProvider.jsx'
import CartProvider from './context/CartProvider.jsx'
import { loadAuth } from './utils/authStorage.js'
import { installVietnameseValidation } from './utils/vietnameseValidation.js'

installVietnameseValidation()

// Mở từ biểu tượng ngoài màn hình chính (manifest: start_url "/?tu=app"): chủ shop vào thẳng trang đơn, khách vào bảng giá.
if (new URLSearchParams(window.location.search).get('tu') === 'app') {
  window.history.replaceState(null, '', loadAuth() ? '/quan-ly' : '/')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      {/* AuthProvider: phiên chủ shop (useAuth). CartProvider: giỏ hoa của khách (useCart), nhớ trên máy. */}
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
