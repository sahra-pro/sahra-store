import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaUsers,
  FaSearch,
  FaShoppingBag,
  FaMoneyBillWave,
  FaPhone,
  FaMapMarkerAlt,
  FaEye,
  FaUserPlus,
  FaSyncAlt,
  FaSortAmountDown,
} from "react-icons/fa";

import AdminLayout from "../components/layout/AdminLayout";
import { useOrders } from "../hooks/useOrders";

// تطبيع رقم الجوال
function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

// إنشاء معرف العميل بنفس طريقة OrderContext
function getCustomerKey(customer) {
  const countryCode = normalizePhone(customer?.phoneCountryCode || "+966");

  const phone = normalizePhone(customer?.phone);

  if (!phone) return "";

  return `${countryCode}_${phone}`;
}

// تحويل التاريخ إلى قيمة قابلة للترتيب
function getDateValue(value) {
  if (!value) return 0;

  if (typeof value?.toDate === "function") {
    return value.toDate().getTime();
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  const date = new Date(value).getTime();

  return Number.isNaN(date) ? 0 : date;
}

// تنسيق التاريخ
function formatDate(value) {
  const timestamp = getDateValue(value);

  if (!timestamp) return "غير متوفر";

  return new Intl.DateTimeFormat("ar-SA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(timestamp));
}

// تنسيق المبلغ
function formatPrice(value) {
  return `${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ر.س`;
}

function Customers() {
  const navigate = useNavigate();

  const {
    customers = [],
    customersLoading = false,
    orders = [],
    ordersLoading = false,
  } = useOrders();

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  // ==================================================
  // دمج العملاء المحفوظين مع العملاء المستخرجين من الطلبات
  // ==================================================

  const customersList = useMemo(() => {
    const customersMap = new Map();

    // العملاء المحفوظون في مجموعة customers
    customers.forEach((customer) => {
      const key = customer.id || getCustomerKey(customer);

      if (!key) return;

      customersMap.set(key, {
        ...customer,
        id: key,
        orders: [],
        totalOrders: 0,
        totalSpent: 0,
        lastOrderDate: null,
        firstOrderDate: null,
      });
    });

    // إضافة بيانات الطلبات وربطها بالعملاء
    orders.forEach((order) => {
      const orderCustomer = order.customer || {};

      const key = order.customerId || getCustomerKey(orderCustomer);

      if (!key) return;

      let customer = customersMap.get(key);

      if (!customer) {
        customer = {
          ...orderCustomer,
          id: key,
          fromOldOrder: true,
          orders: [],
          totalOrders: 0,
          totalSpent: 0,
          lastOrderDate: null,
          firstOrderDate: null,
        };

        customersMap.set(key, customer);
      }

      const orderDate = getDateValue(order.createdAt || order.date);

      const currentLastDate = getDateValue(customer.lastOrderDate);

      const currentFirstDate = getDateValue(customer.firstOrderDate);

      // تحديث بيانات العميل المستخرج من الطلبات بأحدث بياناته
      if (customer.fromOldOrder && orderDate >= currentLastDate) {
        Object.assign(customer, orderCustomer);
        customer.id = key;
        customer.fromOldOrder = true;
      }

      customer.orders.push(order);
      customer.totalOrders += 1;

      // إجمالي قيمة الطلبات باستثناء الطلبات الملغاة
      if (order.status !== "cancelled") {
        customer.totalSpent += Number(order.total || 0);
      }

      // أحدث طلب
      if (orderDate > currentLastDate) {
        customer.lastOrderDate = order.createdAt || order.date;
      }

      // أقدم طلب
      if (
        orderDate > 0 &&
        (!currentFirstDate || orderDate < currentFirstDate)
      ) {
        customer.firstOrderDate = order.createdAt || order.date;
      }
    });

    return Array.from(customersMap.values());
  }, [customers, orders]);

  // ==================================================
  // البحث
  // ==================================================

  const filteredCustomers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return customersList;

    const phoneTerm = normalizePhone(term);

    return customersList.filter((customer) => {
      const name = String(customer.name || "").toLowerCase();
      const phone = normalizePhone(customer.phone);
      const city = String(customer.city || "").toLowerCase();

      return (
        name.includes(term) ||
        city.includes(term) ||
        (phoneTerm && phone.includes(phoneTerm))
      );
    });
  }, [customersList, searchTerm]);

  // ==================================================
  // فرز العملاء
  // ==================================================

  const sortedCustomers = useMemo(() => {
    const result = [...filteredCustomers];

    switch (sortBy) {
      case "newest":
        return result.sort(
          (a, b) =>
            getDateValue(b.lastOrderDate) - getDateValue(a.lastOrderDate),
        );

      case "oldest":
        return result.sort((a, b) => {
          const dateA = getDateValue(a.firstOrderDate);
          const dateB = getDateValue(b.firstOrderDate);

          if (!dateA && !dateB) return 0;
          if (!dateA) return 1;
          if (!dateB) return -1;

          return dateA - dateB;
        });

      case "mostOrders":
        return result.sort((a, b) => b.totalOrders - a.totalOrders);

      case "leastOrders":
        return result.sort((a, b) => a.totalOrders - b.totalOrders);

      case "highestSpent":
        return result.sort((a, b) => b.totalSpent - a.totalSpent);

      case "lowestSpent":
        return result.sort((a, b) => a.totalSpent - b.totalSpent);

      case "alphabetical":
        return result.sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""), "ar"),
        );

      default:
        return result;
    }
  }, [filteredCustomers, sortBy]);

  // ==================================================
  // الإحصائيات
  // ==================================================

  const statistics = useMemo(() => {
    const totalCustomers = customersList.length;

    const repeatCustomers = customersList.filter(
      (customer) => customer.totalOrders > 1,
    ).length;

    const totalOrders = orders.length;

    const totalRevenue = orders
      .filter((order) => order.status !== "cancelled")
      .reduce((sum, order) => sum + Number(order.total || 0), 0);

    return {
      totalCustomers,
      repeatCustomers,
      totalOrders,
      totalRevenue,
    };
  }, [customersList, orders]);

  const loading = customersLoading || ordersLoading;

  return (
    <AdminLayout>
      <div dir="rtl" className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
              <span>لوحة التحكم</span>
              <span>/</span>
              <span className="font-semibold text-[#641F2B]">العملاء</span>
            </div>

            <h1 className="text-2xl font-black text-slate-800">العملاء</h1>

            <p className="mt-1 text-sm text-slate-500">
              إدارة بيانات العملاء ومتابعة سجل مشترياتهم.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSortBy("newest");
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            <FaSyncAlt />
            إعادة ضبط العرض
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  إجمالي العملاء
                </p>

                <p className="mt-2 text-2xl font-black text-slate-800">
                  {statistics.totalCustomers.toLocaleString("en-US")}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f2e4e1] text-xl text-[#641F2B]">
                <FaUsers />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  العملاء المتكررون
                </p>

                <p className="mt-2 text-2xl font-black text-slate-800">
                  {statistics.repeatCustomers.toLocaleString("en-US")}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-600">
                <FaUserPlus />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  إجمالي الطلبات
                </p>

                <p className="mt-2 text-2xl font-black text-slate-800">
                  {statistics.totalOrders.toLocaleString("en-US")}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-xl text-amber-600">
                <FaShoppingBag />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  قيمة الطلبات
                </p>

                <p className="mt-2 text-xl font-black text-slate-800">
                  {formatPrice(statistics.totalRevenue)}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-600">
                <FaMoneyBillWave />
              </div>
            </div>
          </div>
        </div>

        {/* Customers Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          {/* Table Header */}
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-black text-slate-800">
                  قائمة العملاء
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  {sortedCustomers.length.toLocaleString("en-US")} عميل
                </p>
              </div>
            </div>

            {/* Search and Sorting */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {/* Search */}
              <div className="relative">
                <FaSearch className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="ابحث بالاسم أو رقم الجوال أو المدينة..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-11 pl-4 text-sm outline-none transition focus:border-[#A83F55] focus:bg-white focus:ring-4 focus:ring-[#641F2B]/5"
                />
              </div>

              {/* Sorting */}
              <div className="relative">
                <FaSortAmountDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#641F2B]" />

                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pr-11 pl-10 text-sm font-bold text-slate-700 outline-none transition focus:border-[#A83F55] focus:bg-white focus:ring-4 focus:ring-[#641F2B]/5"
                >
                  <option value="newest">الأحدث طلباً</option>

                  <option value="oldest">الأقدم طلباً</option>

                  <option value="mostOrders">الأكثر طلبات</option>

                  <option value="leastOrders">الأقل طلبات</option>

                  <option value="highestSpent">الأعلى مشتريات</option>

                  <option value="lowestSpent">الأقل مشتريات</option>

                  <option value="alphabetical">الاسم أبجدياً</option>
                </select>
              </div>
            </div>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-[#641F2B]" />

              <p className="text-sm font-medium text-slate-400">
                جارٍ تحميل بيانات العملاء...
              </p>
            </div>
          ) : sortedCustomers.length === 0 ? (
            /* Empty State */
            <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f2e4e1] text-2xl text-[#641F2B]">
                <FaUsers />
              </div>

              <h3 className="mt-4 text-base font-black text-slate-700">
                {searchTerm
                  ? "لم يتم العثور على عملاء"
                  : "لا يوجد عملاء حتى الآن"}
              </h3>

              <p className="mt-2 max-w-sm text-sm text-slate-400">
                {searchTerm
                  ? "جرّب البحث باستخدام اسم أو رقم جوال مختلف."
                  : "سيظهر العملاء هنا تلقائياً عند توفر طلباتهم أو حفظ بياناتهم."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-slate-100 lg:hidden">
                {sortedCustomers.map((customer) => (
                  <div key={customer.id} className="space-y-4 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f2e4e1] text-lg font-black text-[#641F2B]">
                          {String(customer.name || "ع")
                            .trim()
                            .charAt(0)}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-800">
                            {customer.name || "بدون اسم"}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {customer.id}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/admin/customers/${encodeURIComponent(customer.id)}`,
                          )
                        }
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f2e4e1] text-[#641F2B] transition hover:bg-[#641F2B] hover:text-white"
                        aria-label="عرض تفاصيل العميل"
                      >
                        <FaEye />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <FaPhone className="shrink-0 text-slate-400" />

                        <span dir="ltr">{customer.phone || "غير متوفر"}</span>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <FaMapMarkerAlt className="shrink-0 text-slate-400" />

                        <span className="truncate">
                          {customer.city || "غير محدد"}
                        </span>
                      </div>

                      <div className="text-sm text-slate-500">
                        <span className="font-bold text-slate-700">
                          {customer.totalOrders}
                        </span>{" "}
                        طلب
                      </div>

                      <div className="text-sm font-bold text-[#641F2B]">
                        {formatPrice(customer.totalSpent)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
                      <span>آخر طلب</span>

                      <span className="font-semibold text-slate-600">
                        {formatDate(customer.lastOrderDate)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-right">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-500">
                      <th className="px-5 py-4">العميل</th>
                      <th className="px-5 py-4">رقم الجوال</th>
                      <th className="px-5 py-4">المدينة</th>
                      <th className="px-5 py-4">عدد الطلبات</th>
                      <th className="px-5 py-4">قيمة الطلبات</th>
                      <th className="px-5 py-4">آخر طلب</th>
                      <th className="px-5 py-4 text-center">التفاصيل</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {sortedCustomers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2e4e1] font-black text-[#641F2B]">
                              {String(customer.name || "ع")
                                .trim()
                                .charAt(0)}
                            </div>

                            <div>
                              <p className="font-bold text-slate-800">
                                {customer.name || "بدون اسم"}
                              </p>

                              <p className="mt-1 text-[11px] text-slate-400">
                                {customer.fromOldOrder
                                  ? "مستخرج من الطلبات"
                                  : "عميل محفوظ"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          <span dir="ltr">{customer.phone || "غير متوفر"}</span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {customer.city || "غير محدد"}
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex min-w-9 items-center justify-center rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700">
                            {customer.totalOrders}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm font-bold text-[#641F2B]">
                          {formatPrice(customer.totalSpent)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(customer.lastOrderDate)}
                        </td>

                        <td className="px-5 py-4 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/admin/customers/${encodeURIComponent(customer.id)}`,
                              )
                            }
                            className="inline-flex items-center gap-2 rounded-lg bg-[#f2e4e1] px-3 py-2 text-xs font-bold text-[#641F2B] transition hover:bg-[#641F2B] hover:text-white"
                          >
                            <FaEye />
                            عرض التفاصيل
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Footer */}
          {!loading && sortedCustomers.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 text-xs text-slate-400">
              عرض {sortedCustomers.length.toLocaleString("en-US")} من أصل{" "}
              {customersList.length.toLocaleString("en-US")} عميل
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

export default Customers;
