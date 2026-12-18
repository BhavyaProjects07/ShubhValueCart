'use client'
import PageTitle from "@/components/PageTitle"
import { useEffect, useState } from "react";
import OrderItem from "@/components/OrderItem";
import { useAuth } from "@/contexts/AuthContext";
import axios from "axios";
import { useRouter } from "next/navigation";
import Loading from "@/components/Loading";
import toast from "react-hot-toast";

export default function Orders() {

    const router = useRouter()

    const { user, loading: authLoading } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (authLoading) return;

        if (!user) {
            toast.error("Please login to view your orders", { id: "orders-auth" });
            setLoading(false);
            router.replace('/');
            return;
        }

        let cancelled = false;
        const fetchOrders = async () => {
            try {
                const { data } = await axios.get('/api/orders');
                if (!cancelled) {
                    setOrders(data.orders || []);
                }
            } catch (error) {
                if (!cancelled) {
                    toast.error(error?.response?.data?.message || error?.response?.data?.error || error.message);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchOrders();

        return () => {
            cancelled = true;
        };
    }, [authLoading, user, router]);
    
    if (authLoading || loading) {
        return <Loading />;
    }

    return (
        <div className="min-h-[70vh] mx-4 sm:mx-6 pb-24 md:pb-10">
            {orders.length > 0 ? (
                (
                    <div className="my-8 md:my-20 max-w-7xl mx-auto">
                        <PageTitle heading="My Orders" text={`Showing total ${orders.length} orders`} linkText={'Go to home'} />

                        <table className="w-full max-w-5xl text-slate-500 table-auto border-separate border-spacing-y-6 md:border-spacing-y-12 md:border-spacing-x-4">
                            <thead>
                                <tr className="max-sm:text-sm text-slate-600 max-md:hidden">
                                    <th className="text-left">Product</th>
                                    <th className="text-center">Total Price</th>
                                    <th className="text-left">Address</th>
                                    <th className="text-left">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <OrderItem order={order} key={order.id} />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            ) : (
                <div className="min-h-[80vh] mx-6 flex items-center justify-center text-slate-400">
                    <h1 className="text-2xl sm:text-4xl font-semibold">You have no orders</h1>
                </div>
            )}
        </div>
    )
}