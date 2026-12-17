import { Route, Routes } from 'react-router-dom'
import Layout from './Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductPage from './pages/Product'
import CartPage from './pages/Cart'
import { CheckoutPage, PaymentPage } from './pages/Checkout'
import OrderPage from './pages/Order'
import { Forgot, SignIn, SignUp } from './pages/Auth'
import WishlistPage from './pages/Wishlist'
import ComparePage from './pages/Compare'
import Account from './pages/Account'
import Admin from './pages/Admin'
import AdminOrders from './pages/AdminOrders'
import Track from './pages/Track'
import { About, Contact, Faq, NotFound, Shipping } from './pages/Static'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<ProductPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="payment" element={<PaymentPage />} />
        <Route path="order/:id" element={<OrderPage />} />
        <Route path="wishlist" element={<WishlistPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="account" element={<Account />} />
        <Route path="admin" element={<Admin />} />
        <Route path="admin/orders" element={<AdminOrders />} />
        <Route path="track" element={<Track />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="faq" element={<Faq />} />
        <Route path="shipping-returns" element={<Shipping />} />
        <Route path="signin" element={<SignIn />} />
        <Route path="signup" element={<SignUp />} />
        <Route path="forgot-password" element={<Forgot />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
