import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowRight,
  FaUser,
  FaPhone,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaShoppingBag,
  FaMoneyBillWave,
  FaBox,
  FaEye,
  FaTruck,
  FaMapMarkedAlt,
  FaStickyNote,
  FaCheckCircle,
} from "react-icons/fa";

import AdminLayout from "../components/layout/AdminLayout";
import { useOrders } from "../hooks/useOrders";
import { ORDER_STATUSES } from "../context/order-statuses";

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function getCustomerKey(customer = {}) {
  const countryCode = normalizePhone(customer.phoneCountryCode || "+966");
  const phone = normalizePhone(customer.phone);

  if (!phone) return "";

  return `${countryCode}_${phone}`;
}

function getDateValue(date) {
  if (!date) return 0;

  if (typeof date?.toDate === "function") {
    return date.toDate().getTime();
  }

  if (date instanceof Date) {
    return date.getTime();
  }

  const parsed = new Date(date).getTime();

  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDate(date) {
  const timestamp = getDateValue(date);

  if (!timestamp) return "-";

  return new Date(timestamp).toLocaleString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPrice(value) {
  return `${Number(value || 0).toFixed(2)} ر.س`;
}
function getShippingName(order) {
  const shipping =
    order.shippingMethod || order.shippingCompany || order.shippingMethodName;

  if (!shipping) return "-";

  if (typeof shipping === "string") {
    return shipping;
  }

  if (typeof shipping === "object") {
    return shipping.name || shipping.companyName || shipping.title || "-";
  }

  return "-";
}
function getStatusStyle(status) {
  const styles = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    processing: "border-sky-200 bg-sky-50 text-sky-700",
    shipped: "border-violet-200 bg-violet-50 text-violet-700",
    completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
    cancelled: "border-rose-200 bg-rose-50 text-rose-700",
  };

  return styles[status] || "border-gray-200 bg-gray-50 text-gray-700";
}

export default function CustomerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    customers = [],
    customersLoading = false,
    orders = [],
    ordersLoading = false,
  } = useOrders();

  const customerData = useMemo(() => {
    const savedCustomer = customers.find(
      (item) => String(item.id) === String(id),
    );

    const customerOrders = orders.filter((order) => {
      if (order.customerId && String(order.customerId) === String(id)) {
        return true;
      }

      const orderCustomer = order.customer || {};

      return getCustomerKey(orderCustomer) === String(id);
    });

    const sortedOrders = [...customerOrders].sort(
      (a, b) => getDateValue(b.createdAt) - getDateValue(a.createdAt),
    );

    const latestOrderCustomer = sortedOrders[0]?.customer || {};

    const customer = savedCustomer || latestOrderCustomer;

    if (!savedCustomer && !sortedOrders.length) {
      return null;
    }

    const totalOrders = sortedOrders.length;

    const totalSpent = sortedOrders.reduce((sum, order) => {
      if (order.status === "cancelled") return sum;

      return sum + Number(order.total || 0);
    }, 0);

    const completedOrders = sortedOrders.filter(
      (order) => order.status === "completed",
    ).length;

    return {
      customer,
      orders: sortedOrders,
      totalOrders,
      totalSpent,
      completedOrders,
      lastOrder: sortedOrders[0] || null,
    };
  }, [customers, orders, id]);

  const loading = customersLoading || ordersLoading;

  if (loading && !customerData) {
    return (
      <AdminLayout>
        <div className="flex min-h-[400px] flex-col items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#E8D9D6] border-t-[#641F2B]" />

          <p className="mt-4 text-sm font-bold text-[#806D70]">
            جاري تحميل بيانات العميل...
          </p>
        </div>
      </AdminLayout>
    );
  }

  if (!customerData) {
    return (
      <AdminLayout>
        <div className="mx-auto mt-10 max-w-3xl rounded-[32px] border border-[#E8D9D6] bg-white p-10 text-center shadow-[0_15px_45px_rgba(74,24,33,0.07)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F2E4E1] text-2xl text-[#641F2B]">
            <FaUser />
          </div>

          <h2 className="mt-5 text-2xl font-black text-[#4A1821]">
            العميل غير موجود
          </h2>

          <p className="mt-2 text-sm text-[#806D70]">
            ربما تم حذف بيانات العميل أو أن الرابط غير صحيح.
          </p>

          <button
            type="button"
            onClick={() => navigate("/admin/customers")}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#641F2B] px-6 py-3 font-bold text-white shadow-lg shadow-[#641F2B]/15 transition hover:-translate-y-0.5 hover:bg-[#4A1821]"
          >
            <FaArrowRight />
            العودة إلى العملاء
          </button>
        </div>
      </AdminLayout>
    );
  }

  const {
    customer,
    orders: customerOrders,
    totalOrders,
    totalSpent,
    completedOrders,
    lastOrder,
  } = customerData;

  const phoneCountryCode = customer.phoneCountryCode || "+966";
  const phone = customer.phone || "";
  const fullPhone = `${phoneCountryCode} ${phone}`.trim();

  const country = customer.country || "السعودية";
  const city = customer.city || "";
  const neighborhood = customer.neighborhood || "";

  const address = customer.shortAddress || customer.address || "";

  const deliveryNotes = customer.deliveryNotes || customer.notes || "";

  const latitude = customer.latitude;
  const longitude = customer.longitude;

  const hasCoordinates =
    latitude !== "" &&
    latitude !== null &&
    latitude !== undefined &&
    longitude !== "" &&
    longitude !== null &&
    longitude !== undefined &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  const mapUrl = hasCoordinates
    ? `https://www.google.com/maps?q=${encodeURIComponent(
        `${Number(latitude)},${Number(longitude)}`,
      )}`
    : "";

  return (
    <AdminLayout>
      <div className="mx-auto max-w-[1600px] pb-10">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate("/admin/customers")}
          className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#806D70] transition hover:text-[#641F2B]"
        >
          <FaArrowRight />
          العودة إلى العملاء
        </button>

        {/* Header */}
        <div className="mt-5 overflow-hidden rounded-[32px] border border-[#E8D9D6] bg-white shadow-[0_18px_50px_rgba(74,24,33,0.07)]">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#641F2B] via-[#711F31] to-[#4A1821] px-5 py-8 text-white md:px-8 md:py-10">
            <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-28 right-10 h-64 w-64 rounded-full bg-white/5" />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-4xl">
                <FaUser />
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold text-white/65">
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
                    SAHRA ADMIN
                  </span>

                  <span>تفاصيل العميل</span>
                </div>

                <h1 className="break-words text-2xl font-black md:text-4xl">
                  {customer.name || "عميل سهرة"}
                </h1>

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm text-white/75">
                  <span className="flex items-center gap-2">
                    <FaPhone />
                    <span dir="ltr">{fullPhone || "-"}</span>
                  </span>

                  <span className="flex items-center gap-2">
                    <FaShoppingBag />
                    {totalOrders} طلب
                  </span>

                  {lastOrder && (
                    <span className="flex items-center gap-2">
                      <FaCalendarAlt />
                      آخر طلب: {formatDate(lastOrder.createdAt)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid gap-px border-t border-[#E8D9D6] bg-[#E8D9D6] sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F2E4E1] text-[#641F2B]">
                  <FaShoppingBag />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#806D70]">
                    إجمالي الطلبات
                  </p>

                  <p className="mt-1 text-2xl font-black text-[#4A1821]">
                    {totalOrders}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <FaCheckCircle />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#806D70]">
                    الطلبات المكتملة
                  </p>

                  <p className="mt-1 text-2xl font-black text-[#4A1821]">
                    {completedOrders}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <FaMoneyBillWave />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#806D70]">
                    إجمالي المشتريات
                  </p>

                  <p className="mt-1 text-xl font-black text-[#4A1821]">
                    {formatPrice(totalSpent)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#FBF6F1] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#641F2B]">
                  <FaCalendarAlt />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#806D70]">
                    تاريخ آخر طلب
                  </p>

                  <p className="mt-1 truncate text-sm font-black text-[#4A1821]">
                    {lastOrder ? formatDate(lastOrder.createdAt) : "لا يوجد"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Information */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="rounded-[30px] border border-[#E8D9D6] bg-white p-5 shadow-[0_15px_45px_rgba(74,24,33,0.05)] md:p-6">
            <div className="mb-6 flex items-center gap-3">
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

            <div className="space-y-3">
              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaUser className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      اسم العميل
                    </p>

                    <p className="mt-1 break-words font-bold text-[#4A1821]">
                      {customer.name || "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaPhone className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      رقم الهاتف
                    </p>

                    <p
                      dir="ltr"
                      className="mt-1 text-left font-bold text-[#4A1821]"
                    >
                      {fullPhone || "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <p className="text-xs font-semibold text-[#806D70]">
                  مفتاح الدولة
                </p>

                <p
                  dir="ltr"
                  className="mt-1 text-left font-bold text-[#4A1821]"
                >
                  {phoneCountryCode}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <p className="text-xs font-semibold text-[#806D70]">
                  دولة التوصيل
                </p>

                <p className="mt-1 font-bold text-[#4A1821]">{country}</p>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      المدينة
                    </p>

                    <p className="mt-1 break-words font-bold text-[#4A1821]">
                      {city || "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">الحي</p>

                    <p className="mt-1 break-words font-bold text-[#4A1821]">
                      {neighborhood || "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      العنوان المختصر
                    </p>

                    <p className="mt-1 break-words leading-7 text-[#4A1821]">
                      {address || "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaStickyNote className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      ملاحظات التوصيل
                    </p>

                    <p className="mt-1 break-words leading-7 text-[#4A1821]">
                      {deliveryNotes || "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4">
                <div className="flex items-start gap-3">
                  <FaMapMarkedAlt className="mt-1 text-[#A83F55]" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#806D70]">
                      موقع العميل على الخريطة
                    </p>

                    {hasCoordinates ? (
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
                        لم يتم حفظ موقع للعميل.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Orders */}
          <div className="rounded-[30px] border border-[#E8D9D6] bg-white p-5 shadow-[0_15px_45px_rgba(74,24,33,0.05)] md:p-6 lg:col-span-2">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F2E4E1] text-[#641F2B]">
                  <FaShoppingBag />
                </div>

                <div>
                  <h2 className="font-black text-[#4A1821]">
                    سجل طلبات العميل
                  </h2>

                  <p className="mt-0.5 text-xs text-[#806D70]">
                    جميع الطلبات السابقة لهذا العميل
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#FBF6F1] px-4 py-2 text-xs font-bold text-[#641F2B]">
                {totalOrders} طلب
              </span>
            </div>

            {customerOrders.length > 0 ? (
              <div className="space-y-4">
                {customerOrders.map((order) => {
                  const itemCount = (order.items || []).reduce(
                    (sum, item) => sum + Number(item.quantity || 0),
                    0,
                  );

                  const statusLabel =
                    ORDER_STATUSES[order.status] || order.status || "غير محدد";

                  const statusStyle = getStatusStyle(order.status);

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-[#E8D9D6] bg-[#FBF6F1] p-4 transition hover:border-[#A83F55]/40 hover:shadow-md sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-black text-[#4A1821]">
                              طلب #{order.orderNumber || order.id}
                            </h3>

                            <span
                              className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-black ${statusStyle}`}
                            >
                              {statusLabel}
                            </span>
                          </div>

                          <p className="mt-2 flex items-center gap-2 text-xs text-[#806D70]">
                            <FaCalendarAlt />
                            {formatDate(order.createdAt)}
                          </p>
                        </div>

                        <div className="text-left">
                          <p className="text-xs text-[#806D70]">إجمالي الطلب</p>

                          <p className="mt-1 text-lg font-black text-[#641F2B]">
                            {formatPrice(order.total)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E8D9D6] pt-4 sm:grid-cols-3">
                        <div>
                          <p className="text-[11px] text-[#806D70]">المنتجات</p>

                          <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[#4A1821]">
                            <FaBox className="text-[#A83F55]" />
                            {itemCount} قطعة
                          </p>
                        </div>

                        <div>
                          <p className="text-[11px] text-[#806D70]">
                            طريقة الدفع
                          </p>

                          <p className="mt-1 text-sm font-bold text-[#4A1821]">
                            {order.paymentMethod === "paid"
                              ? "مدفوع"
                              : "الدفع عند الاستلام"}
                          </p>
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-[11px] text-[#806D70]">
                            شركة الشحن
                          </p>

                          <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[#4A1821]">
                            <FaTruck className="text-[#A83F55]" />

                            {getShippingName(order)}
                          </p>
                        </div>
                      </div>

                      {order.items?.length > 0 && (
                        <div className="mt-4 border-t border-[#E8D9D6] pt-4">
                          <p className="mb-2 text-xs font-bold text-[#806D70]">
                            منتجات الطلب
                          </p>

                          <div className="flex flex-wrap gap-2">
                            {order.items.slice(0, 4).map((item, index) => (
                              <span
                                key={item.id || index}
                                className="rounded-lg border border-[#E8D9D6] bg-white px-3 py-2 text-xs font-semibold text-[#4A1821]"
                              >
                                {item.name || "منتج"} × {item.quantity || 1}
                              </span>
                            ))}

                            {order.items.length > 4 && (
                              <span className="rounded-lg bg-[#F2E4E1] px-3 py-2 text-xs font-bold text-[#641F2B]">
                                +{order.items.length - 4} منتجات أخرى
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="mt-4 flex justify-end border-t border-[#E8D9D6] pt-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/orders/${order.id}`)}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#641F2B] px-4 py-2.5 text-xs font-black text-white transition hover:bg-[#4A1821]"
                        >
                          <FaEye />
                          عرض تفاصيل الطلب
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#E8D9D6] bg-[#FBF6F1] p-10 text-center">
                <FaShoppingBag className="mx-auto text-3xl text-[#A83F55]" />

                <h3 className="mt-4 font-black text-[#4A1821]">
                  لا توجد طلبات لهذا العميل
                </h3>

                <p className="mt-2 text-sm text-[#806D70]">
                  ستظهر طلبات العميل هنا عند تسجيل طلبات جديدة.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
