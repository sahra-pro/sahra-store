import { useContext, useEffect, useState } from "react";
import { SettingsContext } from "../context/settings-context-instance";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowRight,
  FaTrash,
  FaUser,
  FaPhone,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaBox,
  FaMoneyBillWave,
  FaExclamationTriangle,
  FaShoppingBag,
  FaCheckCircle,
  FaClock,
  FaTruck,
  FaMapMarkedAlt,
  FaStickyNote,
  FaEdit,
  FaSave,
  FaTimes,
} from "react-icons/fa";

import AdminLayout from "../components/layout/AdminLayout";

import OrderInvoice from "../components/admin/OrderInvoice";
import WhatsAppButton from "../components/admin/WhatsAppButton";

import { useOrders } from "../hooks/useOrders";
import { ORDER_STATUSES } from "../context/order-statuses";
import { useStore } from "../hooks/useStore";

const DELIVERY_COUNTRIES = [
  { code: "SA", name: "السعودية" },
  { code: "YE", name: "اليمن" },
  { code: "AE", name: "الإمارات" },
  { code: "KW", name: "الكويت" },
  { code: "QA", name: "قطر" },
  { code: "BH", name: "البحرين" },
  { code: "OM", name: "عُمان" },
  { code: "EG", name: "مصر" },
  { code: "JO", name: "الأردن" },
  { code: "IQ", name: "العراق" },
  { code: "LB", name: "لبنان" },
  { code: "SY", name: "سوريا" },
  { code: "TR", name: "تركيا" },
  { code: "US", name: "الولايات المتحدة" },
  { code: "GB", name: "المملكة المتحدة" },
];

const STATUS_STYLES = {
  pending: {
    className: "border-amber-200 bg-amber-50 text-amber-700",
    icon: FaClock,
  },
  processing: {
    className: "border-sky-200 bg-sky-50 text-sky-700",
    icon: FaShoppingBag,
  },
  shipped: {
    className: "border-violet-200 bg-violet-50 text-violet-700",
    icon: FaTruck,
  },
  completed: {
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: FaCheckCircle,
  },
  cancelled: {
    className: "border-rose-200 bg-rose-50 text-rose-700",
    icon: FaTrash,
  },
};

const getStatusStyle = (status) =>
  STATUS_STYLES[status] || {
    className: "border-gray-200 bg-gray-50 text-gray-700",
    icon: FaShoppingBag,
  };

export default function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { getOrderById, updateOrderStatus, updateOrder, deleteOrder } =
    useOrders();
  const { products = [] } = useStore();
  const settingsContext = useContext(SettingsContext);
  const settings = settingsContext?.settings || {};

  const shippingMethods = Array.isArray(settings.shipping?.methods)
    ? settings.shipping.methods.filter(
        (method) => method && method.active !== false,
      )
    : [];

  const [editingShippingCompany, setEditingShippingCompany] = useState(false);
  const [shippingCompanySaving, setShippingCompanySaving] = useState(false);
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState("");

  const [selectedProductId, setSelectedProductId] = useState("");
  const [newProductQuantity, setNewProductQuantity] = useState(1);
  const [addingProduct, setAddingProduct] = useState(false);

  const [removingProductIndex, setRemovingProductIndex] = useState(null);
  // البحث وعرض المنتجات
  const [productSearch, setProductSearch] = useState("");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusNotification, setStatusNotification] = useState(null);

  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customerSaving, setCustomerSaving] = useState(false);
  const [customerForm, setCustomerForm] = useState({
    name: "",
    phoneCountryCode: "+966",
    phone: "",
    country: "السعودية",
    countryCode: "SA",
    city: "",
    neighborhood: "",
    shortAddress: "",
    deliveryNotes: "",
    latitude: "",
    longitude: "",
  });
  const [editingOrderValues, setEditingOrderValues] = useState(false);
  const [orderValuesSaving, setOrderValuesSaving] = useState(false);

  const [orderValuesForm, setOrderValuesForm] = useState({
    items: [],
    shipping: "",
    total: "",
    paymentMethod: "cod",
  });
  const order = getOrderById(id);

  const handleStatusChange = async (newStatus) => {
    if (newStatus === order.status || statusUpdating) return;

    setStatusUpdating(true);
    setStatusNotification(null);

    try {
      await updateOrderStatus(order.id, newStatus);

      setStatusNotification({
        type: "success",
        message:
          newStatus === "processing"
            ? "تم تجهيز الطلب وإنشاء أو تأكيد الشحنة في Treek بنجاح."
            : `تم تغيير حالة الطلب إلى ${
                ORDER_STATUSES[newStatus] || newStatus
              } بنجاح.`,
      });
    } catch (error) {
      console.error("Status update error:", error);

      setStatusNotification({
        type: "error",
        message:
          error?.message || "تعذر تحديث حالة الطلب. يرجى المحاولة مرة أخرى.",
      });
    } finally {
      setStatusUpdating(false);
    }
  };

  useEffect(() => {
    if (!statusNotification) return;

    const timer = setTimeout(() => {
      setStatusNotification(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [statusNotification]);

  if (!order) {
    return (
      <AdminLayout>
        <div className="mx-auto mt-10 max-w-3xl rounded-[32px] border border-[#E8D9D6] bg-white p-10 text-center shadow-[0_15px_45px_rgba(74,24,33,0.07)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F2E4E1] text-2xl text-[#641F2B]">
            <FaBox />
          </div>

          <h2 className="mt-5 text-2xl font-black text-[#4A1821]">
            الطلب غير موجود
          </h2>

          <p className="mt-2 text-sm text-[#806D70]">
            ربما تم حذف الطلب أو أن الرابط غير صحيح.
          </p>

          <button
            type="button"
            onClick={() => navigate("/admin/orders")}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#641F2B] px-6 py-3 font-bold text-white shadow-lg shadow-[#641F2B]/15 transition hover:-translate-y-0.5 hover:bg-[#4A1821]"
          >
            <FaArrowRight />
            العودة للطلبات
          </button>
        </div>
      </AdminLayout>
    );
  }
  // تصفية المنتجات حسب البحث
  const filteredProducts = (products || []).filter((product) => {
    const productName = product.name || product.title || "";

    return productName
      .toLowerCase()
      .includes(productSearch.trim().toLowerCase());
  });

  // عرض 8 منتجات فقط افتراضياً
  const displayedProducts = showAllProducts
    ? filteredProducts
    : filteredProducts.slice(0, 8);
  const totalItems =
    order.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) ||
    0;

  const statusStyle = getStatusStyle(order.status);
  const StatusIcon = statusStyle.icon;

  /*
   * بيانات التوصيل الجديدة
   * نستخدم أكثر من fallback حتى لا تتأثر الطلبات القديمة.
   */
  const customer = order.customer || {};

  const city = customer.city || order.city || "";
  const country = customer.country || order.country || "السعودية";
  const countryCode = customer.countryCode || order.countryCode || "SA";
  const phoneCountryCode = customer.phoneCountryCode || "+966";
  const neighborhood = customer.neighborhood || order.neighborhood || "";

  const shortAddress =
    customer.address ||
    customer.shortAddress ||
    order.address ||
    order.shortAddress ||
    "";

  const deliveryNotes =
    customer.notes ||
    customer.deliveryNotes ||
    order.notes ||
    order.deliveryNotes ||
    "";

  const latitude =
    customer.latitude ?? order.latitude ?? order.location?.latitude ?? null;

  const longitude =
    customer.longitude ?? order.longitude ?? order.location?.longitude ?? null;

  const hasCoordinates =
    Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));

  const shippingMethod =
    order.shippingMethod ||
    order.shippingCompany ||
    order.shipping?.method ||
    order.shipping?.company ||
    null;

  const shippingMethodName =
    typeof shippingMethod === "string"
      ? shippingMethod
      : shippingMethod?.name ||
        shippingMethod?.title ||
        order.shippingMethodName ||
        order.shippingCompanyName ||
        "";

  const shippingAmount = Number(
    order.shippingCost ?? order.shippingFee ?? order.shipping ?? 0,
  );

  const mapUrl = hasCoordinates
    ? `https://www.google.com/maps?q=${encodeURIComponent(
        `${Number(latitude)},${Number(longitude)}`,
      )}`
    : "";

  const startCustomerEditing = () => {
    setCustomerForm({
      name: customer.name || "",
      phoneCountryCode,
      phone: customer.phone || "",
      country,
      countryCode,
      city,
      neighborhood,
      shortAddress,
      deliveryNotes,
      latitude:
        latitude !== null && latitude !== undefined ? String(latitude) : "",
      longitude:
        longitude !== null && longitude !== undefined ? String(longitude) : "",
    });

    setEditingCustomer(true);
    setStatusNotification(null);
  };

  const cancelCustomerEditing = () => {
    setEditingCustomer(false);
    setCustomerForm({
      name: "",
      phoneCountryCode: "+966",
      phone: "",
      country: "السعودية",
      countryCode: "SA",
      city: "",
      neighborhood: "",
      shortAddress: "",
      deliveryNotes: "",
      latitude: "",
      longitude: "",
    });
  };

  const handleCustomerFieldChange = (field, value) => {
    setCustomerForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleCustomerSave = async () => {
    if (customerSaving) return;

    setCustomerSaving(true);
    setStatusNotification(null);

    try {
      const updatedCustomer = {
        ...customer,
        name: customerForm.name.trim(),
        phoneCountryCode: customerForm.phoneCountryCode.trim() || "+966",
        phone: customerForm.phone.trim(),
        country: customerForm.country.trim(),
        countryCode: customerForm.countryCode,
        city: customerForm.city.trim(),
        neighborhood: customerForm.neighborhood.trim(),
        shortAddress: customerForm.shortAddress.trim(),
        address: customerForm.shortAddress.trim(),
        deliveryNotes: customerForm.deliveryNotes.trim(),
        notes: customerForm.deliveryNotes.trim(),
      };

      if (customerForm.latitude.trim() !== "") {
        updatedCustomer.latitude = Number(customerForm.latitude);
      } else {
        updatedCustomer.latitude = null;
      }

      if (customerForm.longitude.trim() !== "") {
        updatedCustomer.longitude = Number(customerForm.longitude);
      } else {
        updatedCustomer.longitude = null;
      }

      await updateOrder(order.id, {
        customer: updatedCustomer,
      });

      setEditingCustomer(false);

      setStatusNotification({
        type: "success",
        message: "تم حفظ بيانات العميل والتوصيل بنجاح.",
      });
    } catch (error) {
      console.error("Customer update error:", error);
      setStatusNotification({
        type: "error",
        message:
          error?.message || "تعذر حفظ بيانات العميل. يرجى المحاولة مرة أخرى.",
      });
    } finally {
      setCustomerSaving(false);
    }
  };
  const startShippingCompanyEditing = () => {
    const currentMethod =
      order.shippingMethod ||
      order.shippingCompany ||
      order.shipping?.method ||
      order.shipping?.company ||
      null;

    const currentId =
      typeof currentMethod === "object"
        ? currentMethod?.id
        : shippingMethods.find(
            (method) =>
              method.name === currentMethod ||
              method.name === shippingMethodName,
          )?.id;

    setSelectedShippingMethodId(
      currentId !== undefined && currentId !== null ? String(currentId) : "",
    );

    setEditingShippingCompany(true);
    setStatusNotification(null);
  };

  const cancelShippingCompanyEditing = () => {
    setEditingShippingCompany(false);
    setSelectedShippingMethodId("");
  };

  const handleShippingCompanySave = async () => {
    if (shippingCompanySaving) return;

    const selectedMethod = shippingMethods.find(
      (method) => String(method.id) === selectedShippingMethodId,
    );

    if (!selectedMethod) {
      setStatusNotification({
        type: "error",
        message: "يرجى اختيار شركة شحن صحيحة من الشركات المسجلة.",
      });
      return;
    }

    setShippingCompanySaving(true);
    setStatusNotification(null);

    try {
      await updateOrder(order.id, {
        shippingMethod: {
          id: selectedMethod.id,
          name: selectedMethod.name,
        },
        shippingMethodName: selectedMethod.name,
        shippingCompanyName: selectedMethod.name,
      });

      setEditingShippingCompany(false);
      setStatusNotification({
        type: "success",
        message: "تم تحديث شركة الشحن بنجاح دون تغيير رسوم الشحن.",
      });
    } catch (error) {
      console.error("Shipping company update error:", error);

      setStatusNotification({
        type: "error",
        message:
          error?.message || "تعذر تحديث شركة الشحن. يرجى المحاولة مرة أخرى.",
      });
    } finally {
      setShippingCompanySaving(false);
    }
  };
  const startOrderValuesEditing = () => {
    setOrderValuesForm({
      items: (order.items || []).map((item) => ({
        ...item,
        price: Number(item.price || 0),
      })),
      shipping: Number(
        order.shippingCost ?? order.shippingFee ?? order.shipping ?? 0,
      ),
      total: Number(order.total || 0),
      paymentMethod: order.paymentMethod === "paid" ? "paid" : "cod",
    });

    setEditingOrderValues(true);
    setStatusNotification(null);
  };

  const cancelOrderValuesEditing = () => {
    setEditingOrderValues(false);

    setOrderValuesForm({
      items: [],
      shipping: "",
      total: "",
    });
  };

  const handleOrderItemPriceChange = (index, value) => {
    setOrderValuesForm((prev) => {
      const updatedItems = prev.items.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              price: value,
            }
          : item,
      );

      const updatedSubtotal = updatedItems.reduce(
        (sum, item) =>
          sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      );

      const shipping = Math.max(0, Number(prev.shipping) || 0);

      return {
        ...prev,
        items: updatedItems,
        total: (updatedSubtotal + shipping).toFixed(2),
      };
    });
  };

  const handleOrderValuesSave = async () => {
    if (orderValuesSaving) return;

    setOrderValuesSaving(true);
    setStatusNotification(null);

    try {
      const updatedItems = orderValuesForm.items.map((item) => ({
        ...item,
        price: Math.max(0, Number(item.price) || 0),
      }));

      const updatedSubtotal = updatedItems.reduce(
        (sum, item) =>
          sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      );

      const updatedShipping = Math.max(
        0,
        Number(orderValuesForm.shipping) || 0,
      );

      const updatedTotal = updatedSubtotal + updatedShipping;

      await updateOrder(order.id, {
        items: updatedItems,
        subtotal: updatedSubtotal,
        shipping: updatedShipping,
        total: updatedTotal,
        paymentMethod: orderValuesForm.paymentMethod,
      });

      setEditingOrderValues(false);

      setStatusNotification({
        type: "success",
        message: "تم حفظ أسعار المنتجات والشحن والإجمالي بنجاح.",
      });
    } catch (error) {
      console.error("Order values update error:", error);

      setStatusNotification({
        type: "error",
        message:
          error?.message || "تعذر حفظ تعديلات الطلب. يرجى المحاولة مرة أخرى.",
      });
    } finally {
      setOrderValuesSaving(false);
    }
  };
  const handleAddProduct = async () => {
    if (order.status === "completed" || addingProduct) return;

    const product = products.find(
      (item) => String(item.id) === String(selectedProductId),
    );
    const quantity = Math.max(1, Number(newProductQuantity) || 1);

    if (!product) {
      setStatusNotification({
        type: "error",
        message: "يرجى اختيار منتج صالح من منتجات المتجر.",
      });
      return;
    }

    setAddingProduct(true);
    setStatusNotification(null);

    try {
      const currentItems = Array.isArray(order.items) ? order.items : [];
      const existingItemIndex = currentItems.findIndex(
        (item) => String(item.id) === String(product.id),
      );
      const updatedItems = [...currentItems];

      if (existingItemIndex >= 0) {
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity:
            Number(updatedItems[existingItemIndex].quantity || 0) + quantity,
        };
      } else {
        updatedItems.push({
          id: product.id,
          name: product.name || product.title || "منتج",
          image:
            product.image || product.mainImage || product.images?.[0] || "",
          price: Number(product.price || 0),
          quantity,
        });
      }

      const updatedSubtotal = updatedItems.reduce(
        (sum, item) =>
          sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      );
      const preservedShipping = Number(
        order.shippingCost ?? order.shippingFee ?? order.shipping ?? 0,
      );

      await updateOrder(order.id, {
        items: updatedItems,
        subtotal: updatedSubtotal,
        shipping: preservedShipping,
        total: updatedSubtotal + preservedShipping,
      });

      setSelectedProductId("");
      setNewProductQuantity(1);
      setStatusNotification({
        type: "success",
        message:
          "تمت إضافة المنتج إلى الطلب دون خصم المخزون، مع الحفاظ على رسوم الشحن.",
      });
    } catch (error) {
      console.error("Add product to order error:", error);
      setStatusNotification({
        type: "error",
        message: error?.message || "تعذرت إضافة المنتج إلى الطلب.",
      });
    } finally {
      setAddingProduct(false);
    }
  };

  const handleRemoveProduct = async (itemIndex) => {
    if (order.status === "completed") {
      setStatusNotification({
        type: "error",
        message: "لا يمكن حذف المنتجات من طلب مكتمل حتى لا يتأثر المخزون.",
      });
      return;
    }

    if (removingProductIndex !== null || editingOrderValues) return;

    const currentItems = Array.isArray(order.items) ? order.items : [];

    if (!currentItems[itemIndex]) return;

    setRemovingProductIndex(itemIndex);
    setStatusNotification(null);

    try {
      const updatedItems = currentItems.filter(
        (_, index) => index !== itemIndex,
      );

      const updatedSubtotal = updatedItems.reduce(
        (sum, item) =>
          sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      );

      const preservedShipping = Number(
        order.shippingCost ?? order.shippingFee ?? order.shipping ?? 0,
      );

      await updateOrder(order.id, {
        items: updatedItems,
        subtotal: updatedSubtotal,
        shipping: preservedShipping,
        total: updatedSubtotal + preservedShipping,
      });

      setStatusNotification({
        type: "success",
        message: "تم حذف المنتج من الطلب وتحديث الإجمالي بنجاح.",
      });
    } catch (error) {
      console.error("Remove product from order error:", error);

      setStatusNotification({
        type: "error",
        message: error?.message || "تعذر حذف المنتج من الطلب.",
      });
    } finally {
      setRemovingProductIndex(null);
    }
  };
  const handleDelete = async () => {
    await deleteOrder(order.id);
    navigate("/admin/orders");
  };

  return (
    <AdminLayout>
      <div className="mx-auto max-w-[1600px] pb-10">
        {statusNotification && (
          <div
            className={`mb-5 flex items-start gap-4 rounded-2xl border p-4 shadow-lg ${
              statusNotification.type === "success"
                ? "border-emerald-200 bg-emerald-50"
                : "border-rose-200 bg-rose-50"
            }`}
          >
            <div
              className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
                statusNotification.type === "success"
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-rose-100 text-rose-600"
              }`}
            >
              {statusNotification.type === "success" ? (
                <FaCheckCircle />
              ) : (
                <FaExclamationTriangle />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className={`font-black ${
                  statusNotification.type === "success"
                    ? "text-emerald-800"
                    : "text-rose-800"
                }`}
              >
                {statusNotification.type === "success" ? "تم بنجاح" : "حدث خطأ"}
              </h3>

              <p className="mt-1 text-sm leading-6 text-[#806D70]">
                {statusNotification.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStatusNotification(null)}
              className="text-xl font-bold text-[#806D70] hover:text-[#4A1821]"
            >
              ×
            </button>
          </div>
        )}

        {/* Back */}
        <button
          type="button"
          onClick={() => navigate("/admin/orders")}
          className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#806D70] transition hover:text-[#641F2B]"
        >
          <FaArrowRight />
          العودة إلى الطلبات
        </button>

        {/* Main Header */}
        <div className="mt-5 overflow-hidden rounded-[32px] border border-[#E8D9D6] bg-white shadow-[0_18px_50px_rgba(74,24,33,0.07)]">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#641F2B] via-[#711F31] to-[#4A1821] px-5 py-7 text-white md:px-8 md:py-9">
            <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-28 right-10 h-64 w-64 rounded-full bg-white/5" />

            <div className="relative flex flex-col gap-7 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-bold text-white/65">
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
                    SAHRA ADMIN
                  </span>

                  <span>تفاصيل الطلب</span>
                </div>

                <h1 className="text-2xl font-black md:text-4xl">
                  طلب #{order.orderNumber}
                </h1>

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/70">
                  <span className="flex items-center gap-2">
                    <FaCalendarAlt />

                    {order.createdAt?.toDate
                      ? order.createdAt.toDate().toLocaleString("ar-SA")
                      : "-"}
                  </span>

                  <span className="flex items-center gap-2">
                    <FaBox />
                    {totalItems} منتجات
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-black ${statusStyle.className}`}
                >
                  <StatusIcon />

                  <select
                    value={order.status}
                    disabled={statusUpdating}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className={`bg-transparent font-black outline-none ${
                      statusUpdating
                        ? "cursor-wait opacity-60"
                        : "cursor-pointer"
                    }`}
                  >
                    {Object.entries(ORDER_STATUSES).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>

                  {statusUpdating && (
                    <span className="mr-1 text-xs font-bold">
                      جاري التحديث...
                    </span>
                  )}
                </div>

                <OrderInvoice order={order} />

                <WhatsAppButton phone={order.customer?.phone} order={order} />

                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-2.5 font-bold text-white transition hover:bg-rose-500"
                >
                  <FaTrash />
                  حذف الطلب
                </button>
              </div>
            </div>
          </div>

          {/* Order Stats */}
          <div className="grid gap-px border-t border-[#E8D9D6] bg-[#E8D9D6] sm:grid-cols-2 lg:grid-cols-5">
            <div className="bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F2E4E1] text-[#641F2B]">
                  <FaBox />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#806D70]">
                    عدد المنتجات
                  </p>

                  <p className="mt-1 text-2xl font-black text-[#4A1821]">
                    {totalItems}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-5">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${statusStyle.className}`}
                >
                  <StatusIcon />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#806D70]">
                    حالة الطلب
                  </p>

                  <p className="mt-1 font-black text-[#4A1821]">
                    {ORDER_STATUSES[order.status] || order.status}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold text-[#806D70]">
                إجمالي المنتجات
              </p>

              <p className="mt-2 text-2xl font-black text-[#4A1821]">
                {Number(order.subtotal ?? order.total ?? 0).toFixed(2)}
                <span className="mr-1 text-sm font-bold text-[#806D70]">
                  ر.س
                </span>
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold text-[#806D70]">الشحن</p>

              <p
                className={`mt-2 text-2xl font-black ${
                  shippingAmount === 0 ? "text-emerald-600" : "text-[#4A1821]"
                }`}
              >
                {shippingAmount > 0 ? shippingAmount.toFixed(2) : "مجاني"}

                {shippingAmount > 0 && (
                  <span className="mr-1 text-sm font-bold text-[#806D70]">
                    ر.س
                  </span>
                )}
              </p>
            </div>

            <div className="bg-[#FBF6F1] p-5">
              <p className="text-xs font-semibold text-[#806D70]">
                الإجمالي النهائي
              </p>

              <p className="mt-2 text-2xl font-black text-[#641F2B]">
                {Number(order.total || 0).toFixed(2)}
                <span className="mr-1 text-sm font-bold text-[#806D70]">
                  ر.س
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Customer + Products */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Customer */}
          <div className="rounded-[30px] border border-[#E8D9D6] bg-white p-5 shadow-[0_15px_45px_rgba(74,24,33,0.05)] md:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F2E4E1] text-[#641F2B]">
                  <FaUser />
                </div>

                <div>
                  <h2 className="font-black text-[#4A1821]">بيانات العميل</h2>

                  <p className="mt-0.5 text-xs text-[#806D70]">
                    معلومات التواصل والتوصيل
                  </p>
                </div>
              </div>

              {!editingCustomer ? (
                <button
                  type="button"
                  onClick={startCustomerEditing}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F2E4E1] px-3.5 py-2 text-xs font-black text-[#641F2B] transition hover:bg-[#E8D9D6]"
                >
                  <FaEdit />
                  تعديل البيانات
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cancelCustomerEditing}
                    disabled={customerSaving}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#E8D9D6] bg-white px-3.5 py-2 text-xs font-bold text-[#806D70] transition hover:bg-[#FBF6F1]"
                  >
                    <FaTimes />
                    إلغاء
                  </button>

                  <button
                    type="button"
                    onClick={handleCustomerSave}
                    disabled={customerSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#641F2B] px-3.5 py-2 text-xs font-black text-white transition hover:bg-[#4A1821] disabled:cursor-wait disabled:opacity-60"
                  >
                    <FaSave />
                    {customerSaving ? "جاري الحفظ..." : "حفظ التعديلات"}
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {/* Name */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaUser className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      اسم العميل
                    </p>

                    {editingCustomer ? (
                      <input
                        type="text"
                        value={customerForm.name}
                        onChange={(e) =>
                          handleCustomerFieldChange("name", e.target.value)
                        }
                        className="mt-2 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                        placeholder="اسم العميل"
                      />
                    ) : (
                      <p className="mt-1 break-words font-bold text-[#4A1821]">
                        {customer.name || "-"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Phone */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaPhone className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      رقم الهاتف
                    </p>

                    {editingCustomer ? (
                      <input
                        type="tel"
                        value={customerForm.phone}
                        onChange={(e) =>
                          handleCustomerFieldChange("phone", e.target.value)
                        }
                        className="mt-2 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                        placeholder="رقم الهاتف"
                      />
                    ) : (
                      <p className="mt-1 break-words font-bold text-[#4A1821]">
                        {customer.phone || "-"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Phone Country Code */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <p className="text-xs font-semibold text-[#806D70]">
                  مفتاح الدولة للاتصال
                </p>
                {editingCustomer ? (
                  <input
                    type="text"
                    dir="ltr"
                    value={customerForm.phoneCountryCode}
                    onChange={(e) =>
                      handleCustomerFieldChange(
                        "phoneCountryCode",
                        e.target.value,
                      )
                    }
                    className="mt-2 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-left text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                    placeholder="+966"
                  />
                ) : (
                  <p
                    dir="ltr"
                    className="mt-1 text-left font-bold text-[#4A1821]"
                  >
                    {phoneCountryCode}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-[#806D70]">
                  مفتاح الاتصال مستقل عن دولة التوصيل.
                </p>
              </div>

              {/* Delivery Country */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <p className="text-xs font-semibold text-[#806D70]">
                  دولة التوصيل
                </p>
                {editingCustomer ? (
                  <select
                    value={customerForm.countryCode}
                    onChange={(e) => {
                      const selectedCountry = DELIVERY_COUNTRIES.find(
                        (item) => item.code === e.target.value,
                      );
                      setCustomerForm((prev) => ({
                        ...prev,
                        countryCode: e.target.value,
                        country: selectedCountry?.name || "",
                      }));
                    }}
                    className="mt-2 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                  >
                    {DELIVERY_COUNTRIES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="mt-1 font-bold text-[#4A1821]">
                    {country || "-"}
                  </p>
                )}
              </div>

              {/* City */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      المدينة
                    </p>

                    {editingCustomer ? (
                      <input
                        type="text"
                        value={customerForm.city}
                        onChange={(e) =>
                          handleCustomerFieldChange("city", e.target.value)
                        }
                        className="mt-2 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                        placeholder="المدينة"
                      />
                    ) : (
                      <p className="mt-1 break-words font-bold text-[#4A1821]">
                        {city || "-"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Neighborhood */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">الحي</p>

                    {editingCustomer ? (
                      <input
                        type="text"
                        value={customerForm.neighborhood}
                        onChange={(e) =>
                          handleCustomerFieldChange(
                            "neighborhood",
                            e.target.value,
                          )
                        }
                        className="mt-2 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                        placeholder="الحي"
                      />
                    ) : (
                      <p className="mt-1 break-words font-bold text-[#4A1821]">
                        {neighborhood || "-"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Short Address */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      العنوان المختصر
                    </p>

                    {editingCustomer ? (
                      <input
                        type="text"
                        value={customerForm.shortAddress}
                        onChange={(e) =>
                          handleCustomerFieldChange(
                            "shortAddress",
                            e.target.value,
                          )
                        }
                        className="mt-2 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                        placeholder="العنوان المختصر"
                      />
                    ) : (
                      <p className="mt-1 break-words leading-7 text-[#4A1821]">
                        {shortAddress || "-"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Delivery Notes */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaStickyNote className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      ملاحظات التوصيل
                    </p>
                    {editingCustomer ? (
                      <textarea
                        value={customerForm.deliveryNotes}
                        onChange={(e) =>
                          handleCustomerFieldChange(
                            "deliveryNotes",
                            e.target.value,
                          )
                        }
                        rows={3}
                        className="mt-2 w-full resize-y rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-sm font-bold leading-6 text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                        placeholder="ملاحظات التوصيل"
                      />
                    ) : (
                      <p className="mt-1 break-words leading-7 text-[#4A1821]">
                        {deliveryNotes || "-"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Map Location */}
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkedAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      موقع العميل على الخريطة
                    </p>

                    {editingCustomer ? (
                      <div className="mt-3 space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-[11px] font-semibold text-[#806D70]">
                              خط العرض
                            </label>

                            <input
                              type="number"
                              step="any"
                              value={customerForm.latitude}
                              onChange={(e) =>
                                handleCustomerFieldChange(
                                  "latitude",
                                  e.target.value,
                                )
                              }
                              className="w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-xs font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                              placeholder="مثال: 24.7136"
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-[11px] font-semibold text-[#806D70]">
                              خط الطول
                            </label>

                            <input
                              type="number"
                              step="any"
                              value={customerForm.longitude}
                              onChange={(e) =>
                                handleCustomerFieldChange(
                                  "longitude",
                                  e.target.value,
                                )
                              }
                              className="w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-2.5 text-xs font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                              placeholder="مثال: 46.6753"
                            />
                          </div>
                        </div>

                        <p className="text-[11px] leading-5 text-[#806D70]">
                          يمكنك ترك الإحداثيات فارغة إذا لم يكن هناك موقع محفوظ
                          للعميل.
                        </p>
                      </div>
                    ) : hasCoordinates ? (
                      <>
                        <div className="mt-2 rounded-xl border border-[#E8D9D6] bg-white p-3">
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="block text-[#806D70]">
                                خط العرض
                              </span>

                              <strong className="mt-1 block break-all text-[#4A1821]">
                                {Number(latitude).toFixed(6)}
                              </strong>
                            </div>

                            <div>
                              <span className="block text-[#806D70]">
                                خط الطول
                              </span>

                              <strong className="mt-1 block break-all text-[#4A1821]">
                                {Number(longitude).toFixed(6)}
                              </strong>
                            </div>
                          </div>
                        </div>

                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#641F2B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#4A1821]"
                        >
                          <FaMapMarkedAlt />
                          فتح الموقع على الخريطة
                        </a>
                      </>
                    ) : (
                      <p className="mt-1 text-sm font-semibold text-[#806D70]">
                        لم يتم حفظ موقع على الخريطة لهذا الطلب.
                      </p>
                    )}
                  </div>
                </div>
              </div>

             {/* Shipping Company */}
<div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
  <div className="flex items-start gap-3">
    <FaTruck className="mt-1 text-[#A83F55]" />

    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#806D70]">
          شركة الشحن
        </p>

        {!editingShippingCompany ? (
          <button
            type="button"
            onClick={startShippingCompanyEditing}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F2E4E1] px-3 py-1.5 text-xs font-black text-[#641F2B] transition hover:bg-[#E8D9D6]"
          >
            <FaEdit />
            تعديل الشركة
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancelShippingCompanyEditing}
              disabled={shippingCompanySaving}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E8D9D6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#806D70] disabled:opacity-50"
            >
              <FaTimes />
              إلغاء
            </button>

            <button
              type="button"
              onClick={handleShippingCompanySave}
              disabled={shippingCompanySaving || !selectedShippingMethodId}
              className="inline-flex items-center gap-1 rounded-lg bg-[#641F2B] px-2.5 py-1.5 text-xs font-black text-white transition hover:bg-[#4A1821] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FaSave />
              {shippingCompanySaving ? "جاري الحفظ..." : "حفظ"}
            </button>
          </div>
        )}
      </div>

      {editingShippingCompany ? (
        <select
          value={selectedShippingMethodId}
          onChange={(e) => setSelectedShippingMethodId(e.target.value)}
          disabled={shippingCompanySaving}
          className="mt-3 w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-3 text-sm font-bold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
        >
          <option value="">اختر شركة الشحن</option>

          {shippingMethods.map((method) => (
            <option key={method.id} value={String(method.id)}>
              {method.name}
            </option>
          ))}
        </select>
      ) : (
        <p className="mt-1 break-words font-bold text-[#4A1821]">
          {shippingMethodName || "لم يتم تحديد شركة شحن"}
        </p>
      )}

      <p className="mt-2 text-xs text-[#806D70]">
        رسوم الشحن:{" "}
        <span className="font-bold text-[#4A1821]">
          {shippingAmount > 0
            ? `${shippingAmount.toFixed(2)} ر.س`
            : "مجاني"}
        </span>
      </p>

      {editingShippingCompany && (
        <p className="mt-2 text-[11px] leading-5 text-[#806D70]">
          تغيير الشركة لن يؤثر على رسوم الشحن أو إجمالي الطلب.
        </p>
      )}
    </div>
  </div>
</div>
            </div>
          </div>

          {/* Products */}
          <div className="rounded-[30px] border border-[#E8D9D6] bg-white p-5 shadow-[0_15px_45px_rgba(74,24,33,0.05)] md:p-6 lg:col-span-2">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F2E4E1] text-[#641F2B]">
                  <FaShoppingBag />
                </div>

                <div>
                  <h2 className="font-black text-[#4A1821]">منتجات الطلب</h2>

                  <p className="mt-0.5 text-xs text-[#806D70]">
                    {totalItems} قطعة ضمن هذا الطلب
                  </p>
                </div>
              </div>

              <span className="hidden rounded-full bg-[#FBF6F1] px-4 py-2 text-xs font-bold text-[#641F2B] sm:block">
                {order.items?.length || 0} منتجات
              </span>
            </div>

            {order.status !== "completed" && (
              <div className="mb-5 overflow-hidden rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4 sm:p-5">
                {/* زر فتح نافذة إضافة منتج */}
                <div className="mb-5">
                  <button
                    type="button"
                    onClick={() => setShowProductModal(true)}
                    disabled={addingProduct || order.status === "completed"}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#C9A6AA] bg-[#FBF6F1] px-4 py-4 text-sm font-black text-[#641F2B] transition hover:border-[#641F2B] hover:bg-[#F2E4E1] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FaShoppingBag />
                    إضافة منتج إلى الطلب
                    <span className="mr-auto text-xs font-semibold text-[#806D70]">
                      اضغط لاختيار منتج
                    </span>
                  </button>
                </div>

                {/* نافذة اختيار المنتج */}
                {showProductModal && (
                  <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5"
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        setShowProductModal(false);
                      }
                    }}
                  >
                    <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
                      {/* رأس النافذة */}
                      <div className="flex items-center justify-between border-b border-[#E8D9D6] bg-[#FBF6F1] px-5 py-4">
                        <div>
                          <h3 className="font-black text-[#4A1821]">
                            إضافة منتج إلى الطلب
                          </h3>
                          <p className="mt-1 text-xs text-[#806D70]">
                            اختر المنتج وحدد الكمية المطلوبة
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowProductModal(false)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#641F2B] transition hover:bg-[#F2E4E1]"
                          aria-label="إغلاق"
                        >
                          <FaTimes />
                        </button>
                      </div>

                      {/* محتوى النافذة */}
                      <div className="overflow-y-auto p-4 sm:p-5">
                        {/* البحث */}
                        <div className="relative mb-4">
                          <input
                            type="text"
                            value={productSearch}
                            onChange={(e) => {
                              setProductSearch(e.target.value);
                              setShowAllProducts(false);
                            }}
                            placeholder="ابحث عن اسم المنتج..."
                            disabled={addingProduct}
                            className="w-full rounded-xl border border-[#DCC9C5] bg-[#FBF6F1] py-3 pr-11 pl-4 text-sm font-semibold text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                          />

                          <FaShoppingBag className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A83F55]" />

                          {productSearch && (
                            <button
                              type="button"
                              onClick={() => {
                                setProductSearch("");
                                setShowAllProducts(false);
                              }}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#A83F55]"
                            >
                              مسح
                            </button>
                          )}
                        </div>

                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-xs font-bold text-[#806D70]">
                            المنتجات المتاحة
                          </span>
                          <span className="rounded-full bg-[#F2E4E1] px-3 py-1 text-xs font-bold text-[#641F2B]">
                            {filteredProducts.length} منتج
                          </span>
                        </div>

                        {/* بطاقات المنتجات */}
                        {displayedProducts.length > 0 ? (
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {displayedProducts.map((product) => {
                              const isSelected =
                                String(selectedProductId) ===
                                String(product.id);

                              const productImage =
                                product.image ||
                                product.mainImage ||
                                product.images?.[0] ||
                                "";

                              return (
                                <button
                                  key={product.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedProductId(String(product.id))
                                  }
                                  disabled={addingProduct}
                                  className={`group relative overflow-hidden rounded-2xl border-2 bg-white text-right transition hover:shadow-md disabled:opacity-60 ${
                                    isSelected
                                      ? "border-[#641F2B] shadow-md ring-2 ring-[#641F2B]/10"
                                      : "border-[#E8D9D6] hover:border-[#A83F55]"
                                  }`}
                                >
                                  <div className="relative aspect-square overflow-hidden bg-[#F2E4E1]">
                                    {productImage ? (
                                      <img
                                        src={productImage}
                                        alt={
                                          product.name ||
                                          product.title ||
                                          "منتج"
                                        }
                                        loading="lazy"
                                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                      />
                                    ) : (
                                      <div className="flex h-full items-center justify-center text-3xl text-[#A83F55]">
                                        <FaShoppingBag />
                                      </div>
                                    )}

                                    {isSelected && (
                                      <div className="absolute inset-0 flex items-center justify-center bg-[#641F2B]/25">
                                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#641F2B] text-white shadow-lg">
                                          <FaCheckCircle />
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  <div className="p-3">
                                    <p className="line-clamp-2 min-h-10 text-xs font-black leading-5 text-[#4A1821]">
                                      {product.name || product.title || "منتج"}
                                    </p>
                                    <p className="mt-2 text-sm font-black text-[#641F2B]">
                                      {Number(product.price || 0).toFixed(2)}{" "}
                                      ر.س
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-dashed border-[#DCC9C5] bg-[#FBF6F1] p-8 text-center">
                            <FaShoppingBag className="mx-auto text-3xl text-[#C6AEB0]" />
                            <p className="mt-3 text-sm font-bold text-[#806D70]">
                              لا توجد منتجات مطابقة للبحث
                            </p>
                          </div>
                        )}

                        {/* عرض المزيد */}
                        {filteredProducts.length > 8 && (
                          <button
                            type="button"
                            onClick={() => setShowAllProducts((prev) => !prev)}
                            className="mt-4 w-full rounded-xl border border-[#DCC9C5] bg-[#FBF6F1] py-3 text-xs font-black text-[#641F2B] transition hover:bg-[#F2E4E1]"
                          >
                            {showAllProducts
                              ? "عرض 8 منتجات فقط"
                              : `عرض جميع المنتجات (${filteredProducts.length})`}
                          </button>
                        )}
                      </div>

                      {/* أسفل النافذة */}
                      <div className="border-t border-[#E8D9D6] bg-[#FBF6F1] p-4 sm:p-5">
                        <div className="flex flex-wrap items-end gap-3">
                          <div className="min-w-0 flex-1">
                            <label className="mb-2 block text-xs font-black text-[#4A1821]">
                              الكمية
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={newProductQuantity}
                              onChange={(e) =>
                                setNewProductQuantity(
                                  Math.max(1, Number(e.target.value) || 1),
                                )
                              }
                              disabled={addingProduct}
                              className="w-full rounded-xl border border-[#DCC9C5] bg-white px-3 py-3 text-sm font-black text-[#4A1821] outline-none focus:border-[#A83F55]"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              await handleAddProduct();
                              setShowProductModal(false);
                              setProductSearch("");
                              setShowAllProducts(false);
                            }}
                            disabled={!selectedProductId || addingProduct}
                            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#641F2B] px-4 py-3 text-xs font-black text-white transition hover:bg-[#4A1821] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
                          >
                            <FaShoppingBag />
                            {addingProduct
                              ? "جاري الإضافة..."
                              : "إضافة إلى الطلب"}
                          </button>
                        </div>

                        <p className="mt-3 text-[11px] leading-5 text-[#806D70]">
                          لا يُخصم المخزون عند إضافة المنتج، وتبقى رسوم الشحن
                          كما هي.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              {order.items?.map((item, index) => (
                <div
                  key={item.id || `${item.name}-${index}`}
                  className="group rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4 transition hover:border-[#A83F55]/40 hover:shadow-md"
                >
                  <div className="flex gap-4">
                    <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-[#E8D9D6]">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 font-black text-[#4A1821]">
                        {item.name}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#806D70]">
                        <span className="flex items-center gap-2">
                          السعر:
                          {editingOrderValues ? (
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={orderValuesForm.items[index]?.price ?? ""}
                              onChange={(e) =>
                                handleOrderItemPriceChange(
                                  index,
                                  e.target.value,
                                )
                              }
                              className="w-28 rounded-lg border border-[#DCC9C5] bg-white px-2.5 py-1.5 text-sm font-black text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                            />
                          ) : (
                            <strong className="text-[#4A1821]">
                              {Number(item.price || 0).toFixed(2)} ر.س
                            </strong>
                          )}
                        </span>

                        <span>
                          الكمية:{" "}
                          <strong className="text-[#4A1821]">
                            {item.quantity}
                          </strong>
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-[#806D70]">
                          إجمالي المنتج
                        </span>

                        <div className="flex items-center gap-3">
                          <span className="font-black text-[#641F2B]">
                            {(
                              Number(
                                editingOrderValues
                                  ? orderValuesForm.items[index]?.price || 0
                                  : item.price || 0,
                              ) * Number(item.quantity || 0)
                            ).toFixed(2)}{" "}
                            ر.س
                          </span>

                          {order.status !== "completed" && (
                            <button
                              type="button"
                              onClick={() => handleRemoveProduct(index)}
                              disabled={
                                removingProductIndex !== null ||
                                editingOrderValues
                              }
                              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <FaTrash />

                              {removingProductIndex === index
                                ? "جاري الحذف..."
                                : "حذف المنتج"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {!editingOrderValues ? (
              <button
                type="button"
                onClick={startOrderValuesEditing}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F2E4E1] px-3.5 py-2 text-xs font-black text-[#641F2B] transition hover:bg-[#E8D9D6]"
              >
                <FaEdit />
                تعديل المبلغ
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelOrderValuesEditing}
                  disabled={orderValuesSaving}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E8D9D6] bg-white px-3.5 py-2 text-xs font-bold text-[#806D70] transition hover:bg-[#FBF6F1]"
                >
                  <FaTimes />
                  إلغاء
                </button>

                <button
                  type="button"
                  onClick={handleOrderValuesSave}
                  disabled={orderValuesSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#641F2B] px-3.5 py-2 text-xs font-black text-white transition hover:bg-[#4A1821] disabled:cursor-wait disabled:opacity-60"
                >
                  <FaSave />
                  {orderValuesSaving ? "جاري الحفظ..." : "حفظ المبلغ"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Total Summary */}
        <div className="mt-6 overflow-hidden rounded-[30px] border border-[#E8D9D6] bg-white shadow-[0_15px_45px_rgba(74,24,33,0.05)]">
          <div className="border-b border-[#E8D9D6] bg-[#FBF6F1] px-5 py-5 md:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#641F2B] text-white">
                <FaMoneyBillWave />
              </div>

              <div>
                <h2 className="font-black text-[#4A1821]">ملخص المبلغ</h2>
                <p className="mt-0.5 text-xs text-[#806D70]">
                  تفاصيل القيمة النهائية للطلب
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 py-6 md:px-7">
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[#806D70]">إجمالي المنتجات</span>

                <span className="font-bold text-[#4A1821]">
                  {(editingOrderValues
                    ? orderValuesForm.items.reduce(
                        (sum, item) =>
                          sum +
                          Number(item.price || 0) * Number(item.quantity || 0),
                        0,
                      )
                    : Number(order.subtotal ?? order.total ?? 0)
                  ).toFixed(2)}{" "}
                  ر.س
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[#806D70]">شركة الشحن</span>

                <span className="font-bold text-[#4A1821]">
                  {shippingMethodName || "-"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[#806D70]">الشحن</span>

                {editingOrderValues ? (
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={orderValuesForm.shipping}
                    onChange={(e) =>
                      setOrderValuesForm((prev) => {
                        const shipping = Math.max(
                          0,
                          Number(e.target.value) || 0,
                        );
                        const subtotal = prev.items.reduce(
                          (sum, item) =>
                            sum +
                            Number(item.price || 0) *
                              Number(item.quantity || 0),
                          0,
                        );

                        return {
                          ...prev,
                          shipping: e.target.value,
                          total: (subtotal + shipping).toFixed(2),
                        };
                      })
                    }
                    className="w-32 rounded-xl border border-[#DCC9C5] bg-white px-3 py-2 text-left text-sm font-black text-[#4A1821] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10"
                  />
                ) : (
                  <span
                    className={
                      shippingAmount === 0
                        ? "font-bold text-emerald-600"
                        : "font-bold text-[#4A1821]"
                    }
                  >
                    {shippingAmount > 0
                      ? `${shippingAmount.toFixed(2)} ر.س`
                      : "مجاني 🎉"}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[#806D70]">طريقة الدفع</span>

                {editingOrderValues ? (
                  <select
                    value={orderValuesForm.paymentMethod}
                    onChange={(e) =>
                      setOrderValuesForm((prev) => ({
                        ...prev,
                        paymentMethod: e.target.value,
                      }))
                    }
                    className="rounded-xl border border-[#DCC9C5] bg-white px-3 py-2 text-sm font-bold text-[#4A1821] outline-none focus:border-[#A83F55]"
                  >
                    <option value="paid">مدفوع</option>
                    <option value="cod">الدفع عند الاستلام</option>
                  </select>
                ) : (
                  <span className="font-bold text-[#4A1821]">
                    {order.paymentMethod === "paid"
                      ? "مدفوع"
                      : "الدفع عند الاستلام"}
                  </span>
                )}
              </div>

              <div className="border-t border-[#E8D9D6] pt-5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-lg font-black text-[#4A1821]">
                    الإجمالي النهائي
                  </span>

                  {editingOrderValues ? (
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={(
                        orderValuesForm.items.reduce(
                          (sum, item) =>
                            sum +
                            Number(item.price || 0) *
                              Number(item.quantity || 0),
                          0,
                        ) + Number(orderValuesForm.shipping || 0)
                      ).toFixed(2)}
                      readOnly
                      aria-label="الإجمالي المحسوب تلقائياً"
                      className="w-40 rounded-xl border border-[#DCC9C5] bg-white px-3 py-2 text-left text-xl font-black text-[#641F2B] outline-none transition focus:border-[#A83F55] focus:ring-2 focus:ring-[#A83F55]/10 md:text-2xl"
                    />
                  ) : (
                    <span className="text-2xl font-black text-[#641F2B] md:text-3xl">
                      {Number(order.total || 0).toFixed(2)} ر.س
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* History */}
        <div className="mt-6 rounded-[30px] border border-[#E8D9D6] bg-white p-5 shadow-[0_15px_45px_rgba(74,24,33,0.05)] md:p-7">
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F2E4E1] text-[#641F2B]">
              <FaClock />
            </div>

            <div>
              <h2 className="font-black text-[#4A1821]">سجل الطلب</h2>

              <p className="mt-0.5 text-xs text-[#806D70]">
                التسلسل الزمني لتحديثات حالة الطلب
              </p>
            </div>
          </div>

          {order.history?.length > 0 ? (
            <div className="relative mr-2 space-y-6 border-r-2 border-[#E8D9D6] pr-7">
              {[...order.history].reverse().map((item, index) => {
                const historyStyle = getStatusStyle(item.status);
                const HistoryIcon = historyStyle.icon;

                return (
                  <div key={index} className="relative">
                    <div
                      className={`absolute -right-[41px] top-0 flex h-7 w-7 items-center justify-center rounded-full border-4 border-white text-[10px] ${historyStyle.className}`}
                    >
                      <HistoryIcon />
                    </div>

                    <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-black text-[#4A1821]">
                          {ORDER_STATUSES[item.status] || item.status}
                        </p>

                        <p className="text-xs font-semibold text-[#806D70]">
                          {item.date
                            ? new Date(item.date).toLocaleString("ar-SA")
                            : "-"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#E8D9D6] bg-[#FBF6F1] p-8 text-center">
              <FaClock className="mx-auto text-2xl text-[#A83F55]" />

              <p className="mt-3 text-sm font-semibold text-[#806D70]">
                لا يوجد سجل لهذا الطلب حتى الآن
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#241015]/70 p-5 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-[32px] border border-[#E8D9D6] bg-white shadow-2xl">
            <div className="bg-gradient-to-br from-[#641F2B] to-[#4A1821] px-6 py-7 text-center text-white">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-3xl">
                <FaExclamationTriangle />
              </div>

              <h2 className="mt-4 text-2xl font-black">حذف الطلب؟</h2>

              <p className="mt-2 text-sm text-white/70">
                هذا الإجراء سيحذف الطلب من لوحة التحكم.
              </p>
            </div>

            <div className="p-6 text-center">
              <p className="text-sm leading-7 text-[#806D70]">
                هل أنت متأكد من حذف الطلب{" "}
                <strong className="text-[#4A1821]">#{order.orderNumber}</strong>
                ؟
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] py-3 font-bold text-[#4A1821] transition hover:bg-[#F2E4E1]"
                >
                  إلغاء
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 font-bold text-white transition hover:bg-rose-700"
                >
                  <FaTrash />
                  حذف الطلب
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
