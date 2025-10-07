/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Search,
  CalendarDays,
  X,
  Info,
  Users,
  MapPin,
  Clock,
  User,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { ApiLogRegisterGuest } from "@/services/resident";
import { useNavigate } from "react-router";

const IMAGE_BASE = import.meta.env.VITE_API_BASE_IMAGE;

function SkeletonLine({ className = "" }) {
  return (
    <div className={`h-3 rounded bg-slate-200/70 animate-pulse ${className}`} />
  );
}

function VisitorCardSkeleton() {
  return (
    <Card className="relative rounded-3xl shadow-lg border-0 bg-white/90 backdrop-blur-sm overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-full bg-slate-200/70 animate-pulse ring-4 ring-white shadow-lg" />
          <div className="min-w-0 flex-1">
            <SkeletonLine className="h-4 w-2/3 mb-2" />
            <SkeletonLine className="h-3 w-1/2" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-6 w-20 rounded-full bg-slate-200/70 animate-pulse" />
          <div className="h-6 w-24 rounded-full bg-slate-200/70 animate-pulse" />
        </div>

        <div className="p-3 rounded-2xl bg-slate-50">
          <SkeletonLine className="h-3 w-24 mb-2" />
          <div className="flex gap-2">
            <div className="h-6 w-16 rounded-full bg-white border border-slate-200" />
            <div className="h-6 w-16 rounded-full bg-white border border-slate-200" />
            <div className="h-6 w-16 rounded-full bg-white border border-slate-200" />
          </div>
        </div>

        <SkeletonLine className="h-3 w-32 mt-2" />
      </CardContent>
    </Card>
  );
}

function resolveImageUrl(path: string | null | undefined) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const base = IMAGE_BASE || "";
  return `${base?.replace(/\/$/, "")}/${String(path).replace(/^\//, "")}`;
}
function getVisitorImage(v: any) {
  return resolveImageUrl(v?.image);
}

function formatDateTime(iso?: string) {
  if (!iso) return "-";
  try {
    const d = new Date(iso);
    return d.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso as string;
  }
}

function initials(name?: string) {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((s) => s[0]!)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function StatusBadge({ status }: { status?: string | null }) {
  const config: Record<
    string,
    { bg: string; text: string; border: string; icon: any }
  > = {
    granted: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-200",
      icon: CheckCircle2,
    },
    denied: {
      bg: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
      icon: XCircle,
    },
    pending: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      border: "border-amber-200",
      icon: AlertCircle,
    },
  };
  const statusLower = status?.toLowerCase?.() || "";
  const cfg = config[statusLower] || {
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-200",
    icon: AlertCircle,
  };
  const Icon = cfg.icon;
  return (
    <Badge
      className={`border ${cfg.bg} ${cfg.text} ${cfg.border} capitalize font-medium px-3 py-1 flex items-center gap-1.5`}
    >
      <Icon className="h-3.5 w-3.5" />
      {status || "-"}
    </Badge>
  );
}
function TypeBadge({ t }: { t?: string | null }) {
  const isEntry = t?.toLowerCase?.() === "entry";
  return (
    <Badge
      className={`border font-medium px-3 py-1 ${
        isEntry
          ? "bg-blue-50 text-blue-700 border-blue-200"
          : "bg-purple-50 text-purple-700 border-purple-200"
      } capitalize`}
    >
      {t || "-"}
    </Badge>
  );
}

function isValidDateStr(s?: string) {
  if (!s) return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

const VisitorsList = () => {
  // filters (raw)
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  // debounced filters (stabilized)
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [debouncedDate, setDebouncedDate] = useState("");
  // pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  // data state
  const [rows, setRows] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [totalRecords, setTotalRecords] = useState<number | null>(null);
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const navigate = useNavigate();

  // request version to ignore stale responses
  const reqIdRef = useRef(0);

  // 1) Debounce query & date only once
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setDebouncedDate(dateFilter.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [query, dateFilter]);

  // 2) Reset page when filters actually change (after debounce)
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, debouncedDate]);

  // 3) Single source of truth for fetching
  useEffect(() => {
    const myId = ++reqIdRef.current;

    async function load() {
      setLoading(true);
      setErrMsg("");
      try {
        const params: any = {
          page,
          recordsPerPage: perPage,
          residenceType: "guest",
          "include[]": "image_base64",
        };
        if (debouncedQuery) params.search = debouncedQuery;
        if (debouncedDate && isValidDateStr(debouncedDate))
          params.date = debouncedDate; // YYYY-MM-DD

        const res = await ApiLogRegisterGuest(params);
        const data = res?.data || {};
        const items = data?.records || data?.data || [];

        // If this response is stale (filters/page already changed), ignore
        if (myId !== reqIdRef.current) return;

        const total =
          data?.pagination?.total ??
          data?.pagination?.totalRecords ??
          data?.total ??
          data?.totalRecords ??
          (Array.isArray(items) ? items.length : 0);

        // server-driven total pages if any
        const serverTotalPages =
          data?.pagination?.totalPages ??
          (typeof total === "number" && total > 0
            ? Math.max(1, Math.ceil(total / perPage))
            : null);

        const computedHasMore =
          serverTotalPages != null
            ? page < serverTotalPages
            : Array.isArray(items) && items.length === perPage;

        setRows(Array.isArray(items) ? items : []);
        setTotalRecords(typeof total === "number" ? total : null);
        setTotalPages(
          serverTotalPages != null
            ? serverTotalPages
            : // if server doesn't tell us, assume there's one more page only when we got a full page of items
              page + (Array.isArray(items) && items.length === perPage ? 1 : 0)
        );
        setHasMore(computedHasMore);
      } catch (e: any) {
        if (myId !== reqIdRef.current) return; // ignore stale error
        setErrMsg(
          e?.response?.data?.message || e?.message || "Gagal memuat data"
        );
        setRows([]);
        setTotalRecords(0);
        setTotalPages(1);
        setHasMore(false);
      } finally {
        if (myId === reqIdRef.current) setLoading(false);
      }
    }

    load();
  }, [page, perPage, debouncedQuery, debouncedDate]);

  const total = totalRecords ?? rows.length;
  const canPrev = page > 1 && !loading;
  const canNext = hasMore && !loading;

  return (
    <div className="min-h-svh bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <div className="mb-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="group inline-flex items-center gap-3 px-4 py-3 bg-white/90 backdrop-blur-sm rounded-xl border border-gray-200 hover:border-blue-300 shadow-sm hover:shadow-lg transition-all duration-300 ease-out hover:-translate-y-0.5"
          >
            <div className="relative w-10 h-10 flex items-center justify-center rounded-lg bg-gradient-to-br from-gray-100 to-gray-50 group-hover:from-blue-500 group-hover:to-purple-600 transition-all duration-300">
              <ArrowLeft className="w-5 h-5 text-gray-600 group-hover:text-white transition-all duration-300 group-hover:scale-110" />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-xs text-gray-500 group-hover:text-gray-600 font-medium transition-colors duration-200">
                Kembali ke{" "}
              </span>
              <span className="text-sm font-semibold text-gray-800 group-hover:text-blue-600 transition-colors duration-200">
                Halaman Sebelumnya
              </span>
            </div>
          </button>
        </div>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 sm:mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg">
              <Users className="h-6 w-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">
                Daftar Pengunjung
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Kelola dan pantau aktivitas pengunjung
              </p>
            </div>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="mb-6 rounded-3xl shadow-xl border-0 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-6 pb-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="flex-1 min-w-0">
                  <Label
                    htmlFor="q"
                    className="text-sm font-semibold text-slate-700 mb-2 block"
                  >
                    Pencarian
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <Input
                      id="q"
                      placeholder="Cari nama atau Person ID..."
                      className="pl-12 h-12 rounded-2xl border-slate-200 focus:border-blue-400 focus:ring-blue-400 bg-white shadow-sm"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div className="w-full sm:w-64">
                  <Label
                    htmlFor="date"
                    className="text-sm font-semibold text-slate-700 mb-2 block"
                  >
                    Tanggal
                  </Label>
                  <div className="relative">
                    <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <Input
                      id="date"
                      type="date"
                      className="pl-12 h-12 rounded-2xl border-slate-200 focus:border-blue-400 focus:ring-blue-400 bg-white shadow-sm"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                  <select
                    className="h-12 rounded-2xl border border-slate-200 bg-white px-3 text-sm shadow-sm w-full sm:w-36"
                    value={perPage}
                    onChange={(e) => {
                      setPage(1);
                      setPerPage(Number(e.target.value));
                    }}
                  >
                    {[10, 20, 30, 50].map((n) => (
                      <option key={n} value={n}>
                        {n} / halaman
                      </option>
                    ))}
                  </select>

                  <Button
                    variant="outline"
                    className="h-12 rounded-2xl border-slate-200 hover:bg-slate-50 px-6 shadow-sm w-full sm:w-auto"
                    onClick={() => {
                      setQuery("");
                      setDateFilter("");
                      setPage(1);
                    }}
                  >
                    <X className="mr-2 h-4 w-4" /> Reset
                  </Button>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 px-1">
                <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-sm font-medium text-slate-600">
                  {loading ? "Memuat..." : `${total ?? 0} pengunjung ditemukan`}
                </span>
                {errMsg ? (
                  <span className="text-sm text-rose-600">— {errMsg}</span>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Grid */}
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: Math.min(perPage, 12) }).map((_, i) => (
                <motion.div
                  key={`sk-${i}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.03 }}
                >
                  <VisitorCardSkeleton />
                </motion.div>
              ))}
            </motion.div>
          ) : rows.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <EmptyState />
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {rows.map((v: any, idx: number) => (
                <motion.div
                  key={v.id || `${v.person_id}-${idx}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  whileHover={{ y: -4 }}
                >
                  <Card
                    role={v?.__skeleton ? undefined : "button"}
                    onClick={() => {
                      if (!v?.__skeleton) setSelected(v);
                    }}
                    className="relative rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer border-0 bg-white/90 backdrop-blur-sm overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <CardHeader className="pb-3 relative">
                      <div className="flex items-start gap-4">
                        <div className="relative shrink-0">
                          <Avatar className="h-14 w-14 ring-4 ring-white shadow-lg">
                            {v?.__skeleton ? null : getVisitorImage(v) ? (
                              <AvatarImage
                                src={IMAGE_BASE + v?.image}
                                alt={v?.full_name}
                              />
                            ) : null}
                            <AvatarFallback className="font-semibold text-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
                              {v?.__skeleton ? "…" : initials(v?.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          {!v?.__skeleton && (
                            <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-emerald-500 rounded-full border-2 border-white" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <CardTitle className="truncate text-lg font-bold text-slate-800 mb-1">
                            {v?.__skeleton ? "Loading…" : v?.full_name}
                          </CardTitle>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <User className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {v?.__skeleton ? "…" : v?.person_id}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-0 space-y-3 relative">
                      <div className="flex flex-wrap items-center gap-2">
                        <TypeBadge t={v?.access_type} />
                        <StatusBadge status={v?.access_status} />
                      </div>

                      {v?.resident_houses?.length > 0 && (
                        <div className="flex items-start gap-2 p-3 rounded-2xl bg-slate-50">
                          <MapPin className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-slate-600 mb-1">
                              Lokasi
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {v.resident_houses.map((rh: any) => (
                                <Badge
                                  key={rh.id}
                                  variant="secondary"
                                  className="rounded-full text-xs font-medium bg-white border border-slate-200"
                                >
                                  {rh?.house?.house_code || "-"}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {v?.__skeleton ? "…" : formatDateTime(v?.created_at)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination bar */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-sm text-slate-600">
            Halaman <span className="font-semibold">{page}</span>
            {totalPages ? (
              <>
                {" "}
                dari <span className="font-semibold">{totalPages}</span>
              </>
            ) : null}
            {typeof total === "number" ? (
              <>
                {" "}
                • Total <span className="font-semibold">{total}</span> data
              </>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-xl"
              disabled={!canPrev}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Prev
            </Button>
            <Button
              variant="default"
              className="rounded-xl"
              disabled={!canNext}
              onClick={() => setPage((p) => p + 1)}
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>

        {/* Detail dialog */}
        <Dialog
          open={!!selected}
          onOpenChange={(open) => !open && setSelected(null)}
        >
          <DialogContent
            className="
              w-[95vw] sm:max-w-2xl rounded-3xl p-0 overflow-hidden border-0 shadow-2xl
              [&>button]:z-50
              [&>button>svg]:text-white
              [&>button]:hover:opacity-100
              [&>button]:inline-flex [&>button]:items-center [&>button]:justify-center
              [&>button]:p-0 [&>button]:leading-none
              [&>button>svg]:pointer-events-none [&>button>svg]:shrink-0
              [&>button]:h-11 [&>button]:w-11 sm:[&>button]:h-12 sm:[&>button]:w-12
              [&>button>svg]:h-6 [&>button>svg]:w-6
              [&>button]:right-3 [&>button]:top-3 sm:[&>button]:right-4 sm:[&>button]:top-4
            "
          >
            {selected && (
              <div className="bg-gradient-to-br from-white to-slate-50 max-h-[80vh] overflow-y-auto">
                <DialogHeader className="sticky top-0 z-10 px-6 sm:px-8 pt-6 pb-4 bg-gradient-to-r from-blue-500 to-indigo-600">
                  <DialogTitle className="flex items-center gap-3 text-lg sm:text-xl text-white">
                    <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                      <Info className="h-5 w-5" />
                    </div>
                    Detail Pengunjung
                  </DialogTitle>
                </DialogHeader>

                <div className="px-6 sm:px-8 pb-8">
                  <div className="flex items-start gap-4 sm:gap-5 -mt-8 mb-6 pt-10">
                    <Avatar className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 ring-4 ring-white shadow-xl">
                      {getVisitorImage(selected) ? (
                        <AvatarImage
                          src={getVisitorImage(selected)}
                          alt={selected.full_name}
                        />
                      ) : null}
                      <AvatarFallback className="text-lg sm:text-xl font-bold bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
                        {initials(selected.full_name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 flex-1 pt-2">
                      <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mb-2 truncate">
                        {selected.full_name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <TypeBadge t={selected.access_type} />
                        <StatusBadge status={selected.access_status} />
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <User className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          Person ID: {selected.person_id}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Separator className="my-6" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <DetailItem
                      label="Alamat/Hunian"
                      icon={MapPin}
                      iconColor="text-blue-600"
                    >
                      {selected.resident_houses?.length ? (
                        <div className="flex flex-wrap gap-2">
                          {selected.resident_houses.map((rh: any) => (
                            <Badge
                              key={rh.id}
                              className="bg-blue-50 text-blue-700 border border-blue-200 rounded-full font-medium"
                            >
                              {rh?.house?.house_code || "-"}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </DetailItem>

                    <DetailItem
                      label="Expired At"
                      icon={Clock}
                      iconColor="text-amber-600"
                    >
                      {selected.resident_houses?.[0]?.expired_at
                        ? formatDateTime(selected.resident_houses[0].expired_at)
                        : "-"}
                    </DetailItem>

                    <DetailItem
                      label="Residence Type"
                      icon={Info}
                      iconColor="text-purple-600"
                    >
                      <span className="capitalize">
                        {selected.resident_houses?.[0]?.residence_type || "-"}
                      </span>
                    </DetailItem>

                    <DetailItem
                      label="Residence Status"
                      icon={CheckCircle2}
                      iconColor="text-emerald-600"
                    >
                      <span className="capitalize">
                        {selected.resident_houses?.[0]?.residence_status || "-"}
                      </span>
                    </DetailItem>

                    <DetailItem
                      label="Approval Status"
                      icon={CheckCircle2}
                      iconColor="text-green-600"
                    >
                      <span className="capitalize">
                        {selected.resident_houses?.[0]?.approval_status || "-"}
                      </span>
                    </DetailItem>

                    <DetailItem
                      label="Dibuat oleh"
                      icon={User}
                      iconColor="text-indigo-600"
                    >
                      {selected.resident_houses?.[0]?.created_by?.full_name ||
                        "-"}
                    </DetailItem>
                  </div>

                  <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span className="font-medium">Dibuat:</span>
                      <span className="truncate">
                        {formatDateTime(selected.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="rounded-3xl shadow-xl border-0 bg-white/80 backdrop-blur-sm">
        <CardContent className="py-14 sm:py-16 text-center px-6">
          <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-6">
            <Search className="h-8 w-8 sm:h-10 sm:w-10 text-slate-400" />
          </div>
          <CardTitle className="text-base sm:text-xl font-bold text-slate-800 mb-2">
            Tidak ada data ditemukan
          </CardTitle>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Coba ubah kata kunci pencarian atau filter tanggal untuk melihat
            hasil yang berbeda.
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function DetailItem({
  label,
  children,
  icon: Icon,
  iconColor,
}: {
  label: string;
  children: any;
  icon?: any;
  iconColor?: string;
}) {
  return (
    <div className="p-4 rounded-2xl bg-white border border-slate-100 hover:border-slate-200 transition-colors">
      <div className="flex items-center gap-2 mb-2">
        {Icon && <Icon className={`h-4 w-4 ${iconColor}`} />}
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          {label}
        </div>
      </div>
      <div className="text-sm font-medium text-slate-800">{children}</div>
    </div>
  );
}

export default VisitorsList;
