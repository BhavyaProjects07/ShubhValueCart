'use client'

import {
  PlusIcon,
  SquarePenIcon,
  XIcon,
} from 'lucide-react'
import React, { useEffect, useState } from 'react'
import AddressModal from './AddressModal'
import { useSelector, useDispatch } from 'react-redux'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'
import { useAuth } from "@/contexts/AuthContext";import axios from 'axios'
import { fetchCart } from '@/lib/features/cart/cartSlice'


const OrderSummary = ({ totalPrice, items }) => {
  const { user } = useAuth();const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '₹'

  const router = useRouter()
  const dispatch = useDispatch()
  const addressList = useSelector(state => state.address.list)

  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [selectedAddress, setSelectedAddress] = useState(null)
  const [isChangingAddress, setIsChangingAddress] = useState(false)
  const [showAddressModal, setShowAddressModal] = useState(false)
  const [editingAddress, setEditingAddress] = useState(null)

  const [couponCodeInput, setCouponCodeInput] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponError, setCouponError] = useState('')

  useEffect(() => {
    if (!addressList || addressList.length === 0) return;

    if (selectedAddress) {
      const latest = addressList.find((a) => a.id === selectedAddress.id);
      if (latest && latest !== selectedAddress) {
        setSelectedAddress(latest);
      }
      return;
    }

    if (isChangingAddress) return;

    let savedId = null;
    try {
      const stored = localStorage.getItem("selectedAddress");
      if (stored) savedId = JSON.parse(stored)?.id || null;
    } catch {}

    const matched = savedId ? addressList.find((a) => a.id === savedId) : null;
    const defaultAddr = matched || addressList.find((a) => a.isDefault) || addressList[0];
    setSelectedAddress(defaultAddr);
  }, [addressList, selectedAddress, isChangingAddress]);

  const handleChooseAddress = (addr) => {
    setSelectedAddress(addr);
    setIsChangingAddress(false);
    try {
      localStorage.setItem("selectedAddress", JSON.stringify(addr));
    } catch {}
  };

  const handleOpenAddAddress = () => {
    setEditingAddress(null);
    setShowAddressModal(true);
  };

  const handleOpenEditAddress = (addr) => {
    setEditingAddress(addr);
    setShowAddressModal(true);
  };

  const handleCloseAddressModal = (open) => {
    setShowAddressModal(open);
    if (!open) setEditingAddress(null);
  };

  /* ================= APPLY COUPON ================= */
  /* ================= APPLY COUPON ================= */
const handleCouponCode = async (e) => {
  e.preventDefault()
  setCouponError('')

  try {
    if (!user) {
      toast.error('Please login to apply coupon')
      return
    }

    if (!couponCodeInput.trim()) {
      toast.error('Enter a coupon code')
      return
    }

    const { data } = await axios.post(
      '/api/coupons',
      { code: couponCodeInput.trim().toUpperCase() }
    )

    const couponData = data.coupon

    // 🔥 STRICT VALIDATION (core fix)
    const minOrderValue = Number(couponData?.minOrderValue ?? 0);

if (totalPrice < minOrderValue) {
  setCoupon(null);

  const msg = `Minimum order ${currency}${minOrderValue} required`;

  setCouponError(msg);
  toast.error(msg);

  return;
}

    // ✅ APPLY ONLY IF VALID
    setCoupon(couponData)
    setCouponError('')
    toast.success('Coupon applied successfully')

  } catch (error) {
    const msg =
      error.response?.data?.message ||
      error.response?.data?.error ||
      'Invalid or expired coupon'

    setCoupon(null)
    setCouponError(msg)
    toast.error(msg)
  }
}


/* ===== AUTO REMOVE COUPON IF CART VALUE DROPS ===== */
useEffect(() => {
  if (!coupon) return;

  const minOrderValue = Number(coupon?.minOrderValue ?? 0);

  // Remove coupon only if cart value drops below minimum
  if (totalPrice < minOrderValue) {
    const msg = `Coupon removed — minimum ${currency}${minOrderValue} required`;

    setCoupon(null);
    setCouponError(msg);

    toast.error(msg);
  }
}, [totalPrice, coupon, currency]);
  useEffect(() => {
  const script = document.createElement("script");
  script.src = "https://checkout.razorpay.com/v1/checkout.js";
  script.async = true;
  document.body.appendChild(script);
}, []);

  /* ================= PLACE ORDER ================= */
  const handlePlaceOrder = async (e) => {
  e.preventDefault();

  try {
    if (!user) {
      toast.error('Please login to place order');
      return;
    }

    if (!selectedAddress) {
      toast.error('Please select an address');
      return;
    }

    

    const orderData = {
      addressId: selectedAddress.id,
      paymentMethod,
      items: items.map(item => ({
        id: item.id,
        quantity: item.quantity,
        hasSize: item.hasSize || false,
        size: item.size || null,
      })),
    };

    if (coupon) {
      orderData.couponCode = coupon.code;
    }

    // 🔥 Call backend
    const { data } = await axios.post('/api/orders', orderData);

    // =============================
    // 💰 RAZORPAY FLOW
    // =============================
    if (paymentMethod === "RAZORPAY") {

      if (!window.Razorpay) {
        toast.error("Payment system not loaded. Please refresh.");
        return;
      }

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: data.amount * 100, // ✅ already in paise from backend
        currency: "INR",
        order_id: data.razorpayOrderId,

        name: "Shubh Value Cart",
        description: "Order Payment",

        handler: async function (response) {
  try {
    

    // 🔥 VERIFY PAYMENT + CREATE ORDER
    
await axios.post(
  "/api/payment/verify",
  {
    ...response,
    orderData: {
      addressId: selectedAddress.id,
      paymentMethod: "RAZORPAY",
      items: items.map(item => ({
        id: item.id,
        quantity: item.quantity,
        hasSize: item.hasSize || false,
        size: item.size || null,
      })),
      couponCode: coupon?.code || null,
    },
  }
);

    

    router.push("/order-success");

    dispatch(fetchCart());

  } catch (error) {
    console.error("VERIFY ERROR:", error);
    toast.error("Payment verified but order failed!");
  }
},

        modal: {
          ondismiss: function () {
            toast.error("Payment cancelled");
          },
        },

        theme: {
          color: "#3399cc",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

      return; // 🔥 STOP HERE
    }

    // =============================
    // 📦 COD FLOW
    // =============================
   
    router.push("/order-success");
    dispatch(fetchCart());

  } catch (error) {
    console.error("ORDER ERROR:", error);
    toast.error(error.response?.data?.error || error.message);
  }
};

  
  const shippingFee =
  totalPrice >= 399
    ? 0
    
    : 50;

const discount = coupon
  ? (coupon.discount / 100) * totalPrice
  : 0;

const finalTotal = totalPrice - discount + shippingFee;
  /* ================= UI ================= */
  return (
    <div className="w-full max-w-lg lg:max-w-[340px] bg-slate-50/30 border border-slate-200 text-slate-500 text-sm rounded-xl p-7">
      <h2 className="text-xl font-medium text-slate-600">Payment Summary</h2>

      <div className="mt-3 mb-2 bg-green-50 border border-green-200 rounded-lg p-3">
        <p className="text-green-700 text-sm font-medium">
          🚚 Get FREE Delivery on orders above ₹399
        </p>
        <p className="text-red-700 text-sm font-medium">
          🚚 ₹50 delivery charge below ₹399 subtotal
        </p>
      </div>
      {/* PAYMENT METHOD */}
      <p className="text-slate-400 text-xs my-4">Payment Method</p>
      <div className="flex gap-2 items-center">
        <input
          type="radio"
          checked={paymentMethod === 'COD'}
          onChange={() => setPaymentMethod('COD')}
        />
        <label>COD</label>
      </div>
      <div className="flex gap-2 items-center mt-1">
  <input
    type="radio"
    checked={paymentMethod === 'RAZORPAY'}
    onChange={() => setPaymentMethod('RAZORPAY')}
  />
  <label>Razorpay</label>
</div>

      {/* ADDRESS */}
      <div className="my-4 py-4 border-y border-slate-200 text-slate-500">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="font-medium text-slate-700">Delivery Address</p>
          {selectedAddress && !isChangingAddress && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenEditAddress(selectedAddress)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 active:scale-95"
              >
                <SquarePenIcon size={13} />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setIsChangingAddress(true)}
                className="rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 hover:bg-green-100 active:scale-95"
              >
                Change
              </button>
            </div>
          )}
        </div>

        {selectedAddress && !isChangingAddress ? (
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-slate-700 space-y-0.5">
            <p className="font-semibold text-sm">{selectedAddress.name}</p>
            {selectedAddress.street && (
              <p className="text-xs text-slate-600">{selectedAddress.street}</p>
            )}
            <p className="text-xs text-slate-600">
              {selectedAddress.city}, {selectedAddress.state} - {selectedAddress.zip}
            </p>
            {selectedAddress.phone && (
              <p className="text-xs text-slate-500">{selectedAddress.phone}</p>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {addressList.length > 0 && (
              <div className="space-y-2">
                {addressList.map((addr) => {
                  const isActive = selectedAddress?.id === addr.id;
                  return (
                    <div
                      key={addr.id}
                      className={`rounded-xl border p-3 transition ${
                        isActive
                          ? "border-green-500 bg-green-50/60"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleChooseAddress(addr)}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-slate-800">
                            {addr.name}
                          </span>
                          {isActive && (
                            <span className="text-[11px] font-semibold text-green-700">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {addr.street ? `${addr.street}, ` : ""}
                          {addr.city}, {addr.state} - {addr.zip}
                        </p>
                      </button>
                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleChooseAddress(addr)}
                          className="text-xs font-semibold text-green-700 hover:underline"
                        >
                          Deliver Here
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditAddress(addr)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:underline"
                        >
                          <SquarePenIcon size={12} />
                          Edit
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                className="flex items-center gap-1 rounded-lg border border-dashed border-green-500 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
                onClick={handleOpenAddAddress}
              >
                <PlusIcon size={15} />
                Add New Address
              </button>

              {selectedAddress && isChangingAddress && (
                <button
                  type="button"
                  onClick={() => setIsChangingAddress(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* PRICE + COUPON */}
      <div className="pb-4 border-b border-slate-200">
        <div className="flex justify-between">
          <div>
            <p>Subtotal</p>
            <p>Shipping</p>
            {coupon && <p>Coupon</p>}
          </div>
          <div className="text-right font-medium">
            <p>{currency}{totalPrice.toLocaleString()}</p>
            <p>
  {shippingFee === 0 ? (
    <span className="text-green-600 font-semibold">
      FREE
    </span>
  ) : (
    `${currency}${shippingFee}`
  )}
            </p>
            {coupon && (
              <p>
                -{currency}
                {(coupon.discount / 100 * totalPrice).toFixed(2)}
              </p>
            )}
          </div>
        </div>

        {!coupon ? (
          <>
            <form
              onSubmit={(e) =>
                toast.promise(handleCouponCode(e), {
                  loading: 'Checking coupon...',
                })
              }
              className="flex gap-3 mt-3"
            >
              <input
                value={couponCodeInput}
                onChange={(e) =>
                  setCouponCodeInput(e.target.value.toUpperCase())
                }
                placeholder="Coupon Code"
                className="border p-1.5 rounded w-full"
              />
              <button className="bg-slate-600 text-white px-3 rounded">
                Apply
              </button>
            </form>

            {couponError && (
              <p className="text-xs text-red-500 mt-2 text-center">
                {couponError}
              </p>
            )}
          </>
        ) : (
          <div className="flex justify-center gap-2 text-xs mt-2">
            <p className="font-semibold">{coupon.code}</p>
            <p>{coupon.description}</p>
            <XIcon
              size={18}
              className="cursor-pointer hover:text-red-600"
              onClick={() => setCoupon(null)}
            />
          </div>
        )}
      </div>

      {/* TOTAL */}
      <div className="flex justify-between py-4">
        <p>Total</p>
        <p className="font-medium">
  {currency}{finalTotal.toFixed(2)}
</p>
      </div>

      <button
        onClick={(e) => 
          toast.promise(handlePlaceOrder(e), {
            loading: 'Placing order...',
          })
        }
        className="w-full bg-slate-700 text-white py-2.5 rounded"
      >
        Place Order
      </button>

      <p className="text-slate-400 text-xs my-4">By tapping on Place Order you accept our Privacy Policy</p>



      {showAddressModal && (
        <AddressModal
          setShowAddressModal={handleCloseAddressModal}
          editingAddress={editingAddress}
          onSaved={handleChooseAddress}
        />
      )}
    </div>
  )
}

export default OrderSummary
