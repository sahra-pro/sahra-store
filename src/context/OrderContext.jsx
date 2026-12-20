import { useEffect, useState } from "react";
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

import { db, auth } from "../firebase/config";
import { OrderContext } from "./order-context-instance";

// عدّاد الطلبات: مستند واحد يحفظ آخر رقم طلب صادر، ونزيده بشكل
// آمن (transaction) حتى لو صار طلبين بنفس اللحظة بالضبط.
const counterRef = doc(db, "meta", "orderCounter");

async function getNextOrderNumber() {
  const nextValue = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(counterRef);

    const current = snap.exists() ? Number(snap.data().value) || 1000 : 1000;

    const next = current + 1;

    transaction.set(counterRef, { value: next }, { merge: true });

    return next;
  });

  return `ORD-${nextValue}`;
}

// يطبّع رقم الطلب الذي يكتبه الزبون
function normalizeOrderNumber(input) {
  const trimmed = input.trim().toUpperCase();

  if (!trimmed) return "";

  return trimmed.startsWith("ORD-") ? trimmed : `ORD-${trimmed}`;
}

// تطبيع رقم الجوال
function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

// إنشاء معرف ثابت للعميل اعتماداً على مفتاح الاتصال ورقم الجوال
function getCustomerId(customer) {
  const countryCode = normalizePhone(customer.phoneCountryCode || "+966");

  const phone = normalizePhone(customer.phone);

  if (!phone) return "";

  return `${countryCode}_${phone}`;
}

// تجهيز بيانات العميل للحفظ
function prepareCustomerData(customer) {
  return {
    name: String(customer.name || "").trim(),
    phone: String(customer.phone || "").trim(),
    phoneCountryCode: customer.phoneCountryCode || "+966",
    country: customer.country || "المملكة العربية السعودية",
    countryCode: customer.countryCode || "SA",
    city: String(customer.city || "").trim(),
    neighborhood: String(customer.neighborhood || "").trim(),
    shortAddress: String(customer.shortAddress || "").trim(),
    deliveryNotes: String(customer.deliveryNotes || "").trim(),
    latitude: customer.latitude ?? "",
    longitude: customer.longitude ?? "",
  };
}

export function OrderProvider({ children }) {
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  // بيانات العملاء
  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(false);

  const [myOrderNumbers, setMyOrderNumbers] = useState(() => {
    try {
      const saved = localStorage.getItem("sahra_my_order_numbers");

      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [myOrders, setMyOrders] = useState([]);
  const [myOrdersLoading, setMyOrdersLoading] = useState(false);

  // القائمة الكاملة للطلبات والعملاء: تفتح عند تسجيل دخول الأدمن فقط.
  useEffect(() => {
    let unsubscribeSnapshot = null;
    let unsubscribeCustomers = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }

      if (unsubscribeCustomers) {
        unsubscribeCustomers();
        unsubscribeCustomers = null;
      }

      if (!user) {
        setOrders([]);
        setOrdersLoading(false);
        setCustomers([]);
        setCustomersLoading(false);
        return;
      }

      setOrdersLoading(true);

      const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));

      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          const data = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));

          setOrders(data);
          setOrdersLoading(false);
        },
        (error) => {
          console.error("Orders Firebase Error:", error);

          setOrdersLoading(false);
        },
      );

      // مجموعة العملاء متاحة للمدير فقط
      if (user.email === "sahra0sales@gmail.com") {
        setCustomersLoading(true);

        const customersQuery = query(
          collection(db, "customers"),
          orderBy("updatedAt", "desc"),
        );

        unsubscribeCustomers = onSnapshot(
          customersQuery,
          (snapshot) => {
            const data = snapshot.docs.map((item) => ({
              id: item.id,
              ...item.data(),
            }));

            setCustomers(data);
            setCustomersLoading(false);
          },
          (error) => {
            console.error("Customers Firebase Error:", error);

            setCustomersLoading(false);
          },
        );
      } else {
        setCustomers([]);
        setCustomersLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();

      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
      }

      if (unsubscribeCustomers) {
        unsubscribeCustomers();
      }
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "sahra_my_order_numbers",
      JSON.stringify(myOrderNumbers),
    );
  }, [myOrderNumbers]);

  // جلب طلب واحد محدد بالرقم
  const fetchOrderByNumber = async (orderNumber) => {
    const normalized = normalizeOrderNumber(orderNumber);

    if (!normalized) return null;

    const snap = await getDoc(doc(db, "orders", normalized));

    if (!snap.exists()) return null;

    return {
      id: snap.id,
      ...snap.data(),
    };
  };

  // تحميل طلباتي من هذا الجهاز
  useEffect(() => {
    let cancelled = false;

    async function loadMyOrders() {
      if (myOrderNumbers.length === 0) {
        setMyOrders([]);
        return;
      }

      setMyOrdersLoading(true);

      const results = await Promise.all(
        myOrderNumbers.map((number) =>
          fetchOrderByNumber(number).catch(() => null),
        ),
      );

      if (!cancelled) {
        setMyOrders(results.filter(Boolean));
        setMyOrdersLoading(false);
      }
    }

    loadMyOrders();

    return () => {
      cancelled = true;
    };
  }, [myOrderNumbers]);

  // ==================================================
  // البحث عن العملاء
  // يشمل العملاء المحفوظين والطلبات القديمة
  // ==================================================

  const searchCustomers = (searchTerm) => {
    const term = String(searchTerm || "")
      .trim()
      .toLowerCase();
    const searchPhone = normalizePhone(term);

    if (!term) return [];

    const results = new Map();

    // العملاء المحفوظون في مجموعة customers
    customers.forEach((customer) => {
      const phone = normalizePhone(customer.phone);
      const name = String(customer.name || "").toLowerCase();

      const matches =
        name.includes(term) || (searchPhone && phone.includes(searchPhone));

      if (!matches) return;

      const key = getCustomerId(customer) || customer.id;

      if (key) {
        results.set(key, customer);
      }
    });

    // استخراج العملاء من الطلبات السابقة
    orders.forEach((order) => {
      const customer = order.customer;

      if (!customer) return;

      const phone = normalizePhone(customer.phone);
      const name = String(customer.name || "").toLowerCase();

      const matches =
        name.includes(term) || (searchPhone && phone.includes(searchPhone));

      if (!matches) return;

      const key = getCustomerId(customer);

      if (!key || results.has(key)) return;

      results.set(key, {
        ...customer,
        id: key,
        fromOldOrder: true,
      });
    });

    return Array.from(results.values());
  };

  // ==================================================
  // إضافة عميل جديد أو تحديث بيانات عميل موجود
  // ==================================================

  const saveCustomer = async (customer) => {
    const currentUser = auth.currentUser;

    if (!currentUser || currentUser.email !== "sahra0sales@gmail.com") {
      throw new Error("ليس لديك صلاحية حفظ بيانات العملاء.");
    }

    const customerData = prepareCustomerData(customer);
    const customerId = getCustomerId(customerData);

    if (!customerId) {
      throw new Error("يرجى إدخال رقم جوال صحيح للعميل.");
    }

    if (!customerData.name) {
      throw new Error("يرجى إدخال اسم العميل.");
    }

    const customerRef = doc(db, "customers", customerId);
    const existingCustomer = await getDoc(customerRef);

    const dataToSave = {
      ...customerData,

      updatedAt: serverTimestamp(),

      ...(existingCustomer.exists() ? {} : { createdAt: serverTimestamp() }),
    };

    await setDoc(customerRef, dataToSave, { merge: true });

    return {
      id: customerId,
      ...customerData,
    };
  };

  // ==================================================
  // إنشاء طلب العميل من المتجر
  // ==================================================

  const createOrder = async ({
    customer,
    items,
    subtotal,
    shipping,
    total,
    shippingCompany,
    hasFreeShippingProduct,
  }) => {
    const orderNumber = await getNextOrderNumber();
    const customerId = getCustomerId(customer);
    const newOrder = {
      orderNumber,
      customerId: customerId || null,

      date: new Date().toISOString(),

      status: "pending",

      history: [
        {
          status: "pending",
          date: new Date().toISOString(),
        },
      ],

      customer,
      items,

      subtotal,
      shipping,
      total,

      shippingCompany: shippingCompany || null,

      hasFreeShippingProduct: Boolean(hasFreeShippingProduct),

      paymentMethod: "cod",

      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, "orders", orderNumber), newOrder);

    const savedOrder = {
      id: orderNumber,
      ...newOrder,
    };

    setMyOrderNumbers((prev) => [orderNumber, ...prev]);

    return savedOrder;
  };

  // ==================================================
  // إنشاء طلب من لوحة التحكم
  // ==================================================
  // نفس بنية طلب المتجر، لكن لا نضيفه إلى "طلبات هذا الجهاز"
  // لأن الطلب تم إنشاؤه بواسطة الأدمن.

  const createAdminOrder = async ({
    customer,
    items,
    subtotal,
    shipping,
    total,
    shippingCompany,
    hasFreeShippingProduct,
    paymentMethod = "cod",
    notes = "",
  }) => {
    const customerId = getCustomerId(customer);
    const orderNumber = await getNextOrderNumber();

    const now = new Date().toISOString();

    const newOrder = {
      orderNumber,
      customerId: customerId || null,
      date: now,

      status: "pending",

      history: [
        {
          status: "pending",
          date: now,
        },
      ],

      customer,
      items,

      subtotal: Number(subtotal || 0),
      shipping: Number(shipping || 0),
      total: Number(total || 0),

      shippingCompany: shippingCompany || null,

      hasFreeShippingProduct: Boolean(hasFreeShippingProduct),

      paymentMethod,

      notes: notes?.trim() || "",

      source: "admin",

      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, "orders", orderNumber), newOrder);

    return {
      id: orderNumber,
      ...newOrder,
    };
  };

  // ==================================================
  // تحديث حالة الطلب
  // ==================================================

  const updateOrderStatus = async (id, status) => {
    const order = orders.find((o) => o.id === id);

    if (!order) return;

    // ==================================================
    // عند تحويل الطلب إلى "قيد التجهيز"
    // ننشئ الشحنة في Treek أولًا
    // ==================================================

    if (status === "processing" && order.status !== "processing") {
      try {
        // إذا كانت الشحنة موجودة مسبقًا في Treek
        // لا ننشئ شحنة جديدة
        if (!order.treek?.id && !order.treek?.orderNumber) {
          const response = await fetch(
            `/api/treek-create-order?orderId=${encodeURIComponent(id)}`,
            {
              method: "GET",
              headers: {
                Accept: "application/json",
              },
            },
          );

          const data = await response.json();

          if (!response.ok || !data.success) {
            console.error("Treek create order error:", data);

            throw new Error(data?.message || "فشل إنشاء الطلب في Treek");
          }
        }
      } catch (error) {
        console.error("Treek integration error:", error);

        throw new Error(
          error.message ||
            "تعذر إنشاء الشحنة في Treek، لذلك لم يتم تغيير حالة الطلب.",
          {
            cause: error,
          },
        );
      }
    }

    // ==================================================
    // خصم المخزون عند اكتمال الطلب
    // ==================================================

    if (status === "completed" && order.status !== "completed") {
      for (const item of order.items) {
        const productRef = doc(db, "products", item.id);

        const productSnap = await getDoc(productRef);

        if (productSnap.exists()) {
          const product = productSnap.data();

          const currentStock = Number(product.stock || 0);

          const newStock = Math.max(0, currentStock - Number(item.quantity));

          await updateDoc(productRef, {
            stock: newStock,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    // ==================================================
    // تحديث حالة الطلب والسجل
    // ==================================================

    const newHistory = [
      ...(order.history || []),
      {
        status,
        date: new Date().toISOString(),
      },
    ];

    await updateDoc(doc(db, "orders", id), {
      status,
      history: newHistory,
    });
  };

  // ==================================================
  // تحديث بيانات الطلب
  // ==================================================

  const updateOrder = async (id, updates) => {
    await updateDoc(doc(db, "orders", id), updates);

    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, ...updates } : order)),
    );
  };

  // ==================================================
  // حذف طلب
  // ==================================================

  const deleteOrder = async (id) => {
    await deleteDoc(doc(db, "orders", id));

    setOrders((prev) => prev.filter((order) => order.id !== id));

    setMyOrderNumbers((prev) =>
      prev.filter((number) => {
        const order = orders.find((o) => o.id === id);

        return number !== order?.orderNumber;
      }),
    );
  };

  // ==================================================
  // بحث الأدمن
  // ==================================================

  const getOrderByNumber = (orderNumber) =>
    orders.find((order) => order.orderNumber === orderNumber);

  const getOrderById = (id) => orders.find((order) => order.id === id);

  // ==================================================
  // بحث الزبون
  // ==================================================

  const findOrder = async (orderNumber, phone) => {
    const order = await fetchOrderByNumber(orderNumber);

    if (!order) return null;

    const cleanPhone = phone.trim().replace(/\s/g, "");

    const orderPhone = (order.customer?.phone || "").replace(/\s/g, "");

    if (orderPhone !== cleanPhone) {
      return null;
    }

    return order;
  };

  const totalRevenue = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  const value = {
    orders,
    ordersLoading,

    myOrders,
    myOrdersLoading,

    customers,
    customersLoading,

    searchCustomers,
    saveCustomer,

    createOrder,
    createAdminOrder,

    updateOrderStatus,
    updateOrder,

    deleteOrder,

    getOrderByNumber,
    getOrderById,

    findOrder,
    fetchOrderByNumber,

    totalRevenue,
  };

  return (
    <OrderContext.Provider value={value}>{children}</OrderContext.Provider>
  );
}
