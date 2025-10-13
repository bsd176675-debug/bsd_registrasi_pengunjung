/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import socket from "@/socket/socket";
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
  Loader2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { ApiLogRegisterGuest } from "@/services/resident";
import { useNavigate } from "react-router";
import http from "@/lib/http";
import { v4 as uuidv4 } from "uuid";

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

// Helper function to check if expired_at has passed
function isExpired(expiredAt?: string | null): boolean {
  if (!expiredAt) return false;
  try {
    const expiredDate = new Date(expiredAt);
    const now = new Date();
    return expiredDate < now;
  } catch {
    return false;
  }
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

  // DETAIL (raw API + collapsed untuk UI)
  const [detailData, setDetailData] = useState<any[]>([]);
  const [detailDevices, setDetailDevices] = useState<any[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [totalRecords, setTotalRecords] = useState<number | null>(null);
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);

  // sync states
  const [isSyncAllLoading, setIsSyncAllLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());

  // job & alias tracking (ref supaya stabil)
  const activeJobIdsRef = useRef<Set<string>>(new Set());
  const jobTargetsRef = useRef<Record<string, Set<string>>>({});
  const aliasesRef = useRef<Record<string, Set<string>>>({});
  const detailDevicesRef = useRef<any[]>([]);
  useEffect(() => {
    detailDevicesRef.current = detailDevices;
  }, [detailDevices]);

  const navigate = useNavigate();

  // request version to ignore stale responses
  const reqIdRef = useRef(0);

  // Check if visitor is expired
  const isVisitorExpired = selected?.resident_houses?.[0]?.expired_at
    ? isExpired(selected.resident_houses[0].expired_at)
    : false;

  // ===== Helpers (di dalam komponen) =====
  const norm = (x: any) => (x == null ? "" : String(x).trim().toLowerCase());
  const parseDate = (v: any) => {
    if (!v) return null;
    const d = new Date(String(v).replace(" ", "T"));
    return isNaN(d.getTime()) ? null : d;
  };
  const bestTs = (r: any) =>
    parseDate(r?.synced_at) ||
    parseDate(r?.updated_at) ||
    parseDate(r?.created_at) ||
    new Date(0);

  const deviceKey = (dev: any, rec: any) =>
    String(
      dev?.device_id || dev?.device_num || dev?.serial_number || rec?.id || ""
    );

  const collapseLatest = (records: any[]) => {
    const latest: Record<string, any> = {};
    for (const rec of records) {
      const dev = rec?.device || {};
      const key = deviceKey(dev, rec);
      if (!key) continue;
      const ts = bestTs(rec);
      const prev = latest[key];
      if (!prev || ts > (prev._ts as Date)) latest[key] = { ...rec, _ts: ts };
    }
    return Object.entries(latest)
      .map(([key, rec]: any) => {
        const dev = rec.device || {};
        const raw = String(rec.sync_status || "").toLowerCase();
        const normalizedStatus = ["synced", "success", "ok", "done"].includes(
          raw
        )
          ? "synced"
          : ["failed", "error", "fail"].includes(raw)
          ? "failed"
          : "pending";
        return {
          ...rec,
          _key: key,
          normalizedStatus, // 'synced' | 'failed' | 'pending'
          _last: bestTs(rec), // Date
          _name:
            dev.device_name ||
            dev.device_id ||
            dev.serial_number ||
            dev.device_num ||
            "Perangkat",
          _ip: dev.ip_address || "-",
          _type: dev.device_type || "-",
        };
      })
      .sort((a: any, b: any) => {
        const rank = (s: string) =>
          s === "failed" ? 0 : s === "synced" ? 1 : 2;
        const r = rank(a.normalizedStatus) - rank(b.normalizedStatus);
        return r !== 0
          ? r
          : String(a._name).localeCompare(String(b._name), "id-ID", {
              sensitivity: "base",
            });
      });
  };

  const buildAliases = (items: any[]) => {
    const map: Record<string, Set<string>> = {};
    for (const it of items) {
      const dev = it?.device || {};
      const ip = norm(dev.ip_address);
      map[it._key] = new Set(
        [
          norm(it._key),
          norm(dev.device_id),
          norm(dev.device_num),
          norm(dev.serial_number),
          ip,
          ip ? `ip:${ip}` : "",
        ].filter(Boolean)
      );
    }
    aliasesRef.current = map;
  };

  const buildDevicePayload = (it: any) => {
    const dev = it?.device || {};
    const allowed = new Set([
      "id",
      "device_id",
      "device_name",
      "ip_address",
      "device_type",
      "device_num",
      "serial_number",
      "product_key",
      "device_secret",
      "mac",
      "channel_id",
      "channel_type",
      "event",
      "is_active",
      "is_gate",
      "username",
      "password",
      "request_id",
      "sign",
      "timestamp",
      "version",
    ]);
    const sanitized: any = {};
    Object.entries(dev).forEach(([k, v]) => {
      if (allowed.has(k)) sanitized[k] = v;
    });
    // remove sensitive
    delete sanitized.username;
    delete sanitized.password;
    delete sanitized.device_secret;

    sanitized.device_id = String(sanitized.device_id ?? it._key);
    return sanitized;
  };

  const findIndexByAlias = (
    deviceIdFromEvent?: string,
    targetIds?: Set<string> | null
  ) => {
    const key = norm(deviceIdFromEvent);
    if (!key) return -1;
    const list = detailDevicesRef.current;
    if (targetIds && targetIds.size) {
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        if (!targetIds.has(it._key)) continue;
        const aliases = aliasesRef.current[it._key] || new Set<string>();
        if (aliases.has(key)) return i;
      }
    }
    for (let i = 0; i < list.length; i++) {
      const aliases = aliasesRef.current[list[i]._key] || new Set<string>();
      if (aliases.has(key)) return i;
    }
    return -1;
  };

  const isSocketConnected = () => (socket as any)?.connected === true;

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

  // 3) Single source of truth for fetching LIST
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

  // 4) Fetch DETAIL saat dialog dibuka atau person_id berubah
  useEffect(() => {
    if (!selected?.person_id) {
      setDetailData([]);
      setDetailDevices([]);
      return;
    }

    async function fetchDetail() {
      setLoadingDetail(true);
      try {
        const res = await http.get("public/log/resident-device-status", {
          params: {
            personId: selected.person_id,
            isNotPaginate: true,
          },
        });
        const data = res?.data || {};
        const items = data?.records || data?.data || [];
        setDetailData(Array.isArray(items) ? items : []);

        const collapsed = collapseLatest(Array.isArray(items) ? items : []);
        setDetailDevices(collapsed);
        buildAliases(collapsed);
      } catch (e: any) {
        console.error("Failed to fetch detail:", e);
        setDetailData([]);
        setDetailDevices([]);
        buildAliases([]);
      } finally {
        setLoadingDetail(false);
      }
    }

    fetchDetail();
  }, [selected?.person_id]);

  // 5) Bind socket listeners selama dialog terbuka
  useEffect(() => {
    if (!selected?.person_id) return;

    const onProgress = (data: any) => {
      if (!data || typeof data !== "object") return;

      const personIdEvt = data?.personId?.toString?.();
      if (personIdEvt && personIdEvt !== String(selected.person_id)) return;

      const jobId = data?.jobId?.toString?.();
      if (
        activeJobIdsRef.current.size &&
        jobId &&
        !activeJobIdsRef.current.has(jobId)
      )
        return;

      const deviceIdFromEvent = data?.deviceId?.toString?.() || "";
      const status = (data?.status ?? "").toString().toLowerCase();
      const message = data?.message?.toString?.();
      const syncedAt = data?.syncedAt?.toString?.();

      const idx = findIndexByAlias(
        deviceIdFromEvent,
        jobId ? jobTargetsRef.current[jobId] : null
      );

      if (status === "queued" || status === "working") {
        if (idx !== -1) {
          setLoadingIds(
            (s) => new Set([...s, detailDevicesRef.current[idx]._key])
          );
        }
        return;
      }

      if (status === "success" || status === "failed") {
        if (idx !== -1) {
          setDetailDevices((prev) => {
            const copy = [...prev];
            const old = copy[idx];
            copy[idx] = {
              ...old,
              normalizedStatus: status === "success" ? "synced" : "failed",
              sync_status: status,
              _last: parseDate(syncedAt) || new Date(),
              sync_message:
                status === "failed"
                  ? message || "Gagal sinkron."
                  : old.sync_message,
            };
            return copy;
          });
          setLoadingIds((s) => {
            const next = new Set(s);
            next.delete(detailDevicesRef.current[idx]._key);
            return next;
          });
        }
      }
    };

    const onDone = (data: any) => {
      const personIdEvt = data?.personId?.toString?.();
      if (personIdEvt && personIdEvt !== String(selected.person_id)) return;

      setIsSyncAllLoading(false);

      const jobId = data?.jobId?.toString?.();
      if (jobId) {
        activeJobIdsRef.current.delete(jobId);
        const targets = jobTargetsRef.current[jobId];
        if (targets && targets.size) {
          setLoadingIds((s) => {
            const next = new Set(s);
            targets.forEach((t) => next.delete(t));
            return next;
          });
        }
        delete jobTargetsRef.current[jobId];
      }

      const summary = data?.summary || {};
      console.log(
        `Sync selesai • sukses: ${summary.success ?? 0}, gagal: ${
          summary.failed ?? 0
        }`
      );
    };

    const onError = (data: any) => {
      setIsSyncAllLoading(false);
      setLoadingIds(new Set());
      console.error(String(data ?? "Terjadi kesalahan sinkronisasi."));
    };

    socket.on("resident:sync:progress", onProgress);
    socket.on("resident:sync:done", onDone);
    socket.on("resident:sync:error", onError);

    return () => {
      socket.off("resident:sync:progress", onProgress);
      socket.off("resident:sync:done", onDone);
      socket.off("resident:sync:error", onError);
    };
  }, [selected?.person_id]);

  // 6) Actions
  const handleSyncOne = (dev: any) => {
    if (isVisitorExpired) {
      return alert("Tidak dapat melakukan sinkronisasi. Akses sudah expired.");
    }

    if (!isSocketConnected())
      return alert("Koneksi terputus. Silakan coba lagi.");

    const reqId = uuidv4();
    const residentPayload = { ...selected };

    const devicePayload = buildDevicePayload(dev);

    setLoadingIds((s) => new Set([...s, dev._key]));

    socket.emit(
      "resident:sync",
      { requestId: reqId, resident: residentPayload, device: devicePayload },
      (ack: any) => {
        const accepted =
          ack && typeof ack === "object" ? ack.accepted === true : false;
        if (accepted) {
          const jobId = ack?.jobId ? String(ack.jobId) : null;
          if (jobId) {
            activeJobIdsRef.current.add(jobId);
            jobTargetsRef.current[jobId] = new Set([dev._key]);
          }
        } else {
          setLoadingIds((s) => {
            const next = new Set(s);
            next.delete(dev._key);
            return next;
          });
          alert((ack && ack.error) || "Permintaan ditolak.");
        }
      }
    );
  };

  const handleSyncAll = () => {
    if (isVisitorExpired) {
      return alert("Tidak dapat melakukan sinkronisasi. Akses sudah expired.");
    }

    if (!isSocketConnected())
      return alert("Koneksi terputus. Silakan coba lagi.");

    const targets = detailDevicesRef.current.filter(
      (d) => d.normalizedStatus === "failed" && !loadingIds.has(d._key)
    );
    if (!targets.length) return alert("Semua perangkat sudah tersinkron.");

    const reqId = uuidv4();
    const residentPayload = { person_id: selected.person_id };
    const devicesPayload = targets.map((d) => buildDevicePayload(d));

    setIsSyncAllLoading(true);
    setLoadingIds((s) => new Set([...s, ...targets.map((t: any) => t._key)]));

    socket.emit(
      "resident:sync",
      { requestId: reqId, resident: residentPayload, devices: devicesPayload },
      (ack: any) => {
        const accepted =
          ack && typeof ack === "object" ? ack.accepted === true : false;
        if (accepted) {
          const jobId = ack?.jobId ? String(ack.jobId) : null;
          if (jobId) {
            activeJobIdsRef.current.add(jobId);
            jobTargetsRef.current[jobId] = new Set(
              targets.map((t: any) => t._key)
            );
          }
        } else {
          setIsSyncAllLoading(false);
          setLoadingIds((s) => {
            const next = new Set(s);
            targets.forEach((t: any) => next.delete(t._key));
            return next;
          });
          alert((ack && ack.error) || "Permintaan ditolak.");
        }
      }
    );
  };

  // ===== Derived pagination flags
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
                        {/* Badge Expired */}
                        {v?.resident_houses?.[0]?.expired_at &&
                          isExpired(v.resident_houses[0].expired_at) && (
                            <Badge className="bg-red-50 text-red-700 border border-red-200 rounded-full font-medium px-3 py-1 flex items-center gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              EXPIRED
                            </Badge>
                          )}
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

                      {/* Peringatan Expired (opsional, lebih detail) */}
                      {v?.resident_houses?.[0]?.expired_at &&
                        isExpired(v.resident_houses[0].expired_at) && (
                          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2">
                            <AlertTriangle className="h-3.5 w-3.5 text-red-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-red-700">
                                Akses expired pada{" "}
                                {formatDateTime(
                                  v.resident_houses[0].expired_at
                                )}
                              </p>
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
                  <>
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
                          ? formatDateTime(
                              selected.resident_houses[0].expired_at
                            )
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
                          {selected.resident_houses?.[0]?.residence_status ||
                            "-"}
                        </span>
                      </DetailItem>

                      <DetailItem
                        label="Approval Status"
                        icon={CheckCircle2}
                        iconColor="text-green-600"
                      >
                        <span className="capitalize">
                          {selected.resident_houses?.[0]?.approval_status ||
                            "-"}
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

                    <Separator className="my-6" />

                    {/* Status Sinkronisasi Perangkat */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                          <Info className="h-5 w-5 text-blue-600" />
                          Status Sinkronisasi Perangkat
                        </h4>
                        <Button
                          size="sm"
                          className="rounded-full"
                          onClick={handleSyncAll}
                          disabled={
                            isVisitorExpired ||
                            isSyncAllLoading ||
                            detailDevices.filter(
                              (d: any) =>
                                d.normalizedStatus === "failed" &&
                                !loadingIds.has(d._key)
                            ).length === 0
                          }
                        >
                          {isSyncAllLoading ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4 mr-2" />
                          )}
                          {isSyncAllLoading ? "Menyinkron..." : "Sync Semua"}
                        </Button>
                      </div>

                      {/* Warning Banner jika expired */}
                      {isVisitorExpired && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 rounded-2xl bg-red-50 border-2 border-red-200 flex items-start gap-3"
                        >
                          <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <h5 className="font-semibold text-red-800 mb-1">
                              Akses Telah Expired
                            </h5>
                            <p className="text-sm text-red-700">
                              Sinkronisasi tidak dapat dilakukan karena waktu
                              akses pengunjung telah berakhir pada{" "}
                              {formatDateTime(
                                selected.resident_houses?.[0]?.expired_at
                              )}
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {loadingDetail ? (
                        <div className="space-y-3">
                          {[1, 2, 3].map((i) => (
                            <Card
                              key={i}
                              className="rounded-2xl border-slate-200 bg-white"
                            >
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between gap-3 mb-3">
                                  <div className="flex-1 space-y-2">
                                    <SkeletonLine className="h-4 w-2/3" />
                                    <SkeletonLine className="h-3 w-1/2" />
                                    <SkeletonLine className="h-3 w-1/3" />
                                  </div>
                                  <div className="space-y-2">
                                    <div className="h-6 w-16 rounded-full bg-slate-200/70 animate-pulse" />
                                    <div className="h-6 w-12 rounded-full bg-slate-200/70 animate-pulse" />
                                  </div>
                                </div>
                                <SkeletonLine className="h-8 w-full mb-2" />
                                <SkeletonLine className="h-3 w-1/2" />
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : detailDevices.length > 0 ? (
                        <div className="space-y-3">
                          {detailDevices.map((device: any) => (
                            <Card
                              key={device._key}
                              className={`rounded-2xl border-slate-200 bg-white hover:shadow-md transition-shadow ${
                                isVisitorExpired ? "opacity-60" : ""
                              }`}
                            >
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between gap-3 mb-3">
                                  <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-slate-800 mb-1">
                                      {device._name || "-"}
                                    </div>
                                    <div className="text-xs text-slate-500 space-y-0.5">
                                      <div className="flex items-center gap-1.5">
                                        <MapPin className="h-3 w-3 shrink-0" />
                                        <span className="truncate">
                                          {device._ip || "-"}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <Info className="h-3 w-3 shrink-0" />
                                        <span className="truncate">
                                          ID:{" "}
                                          {device?.device?.device_id ||
                                            device._key ||
                                            "-"}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <Badge
                                      className={`text-xs ${
                                        device.normalizedStatus === "synced"
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                          : device.normalizedStatus ===
                                            "pending"
                                          ? "bg-amber-50 text-amber-700 border-amber-200"
                                          : "bg-rose-50 text-rose-700 border-rose-200"
                                      } border rounded-full`}
                                    >
                                      {device.sync_status || "-"}
                                    </Badge>

                                    <Button
                                      size="sm"
                                      className="rounded-full"
                                      onClick={() => handleSyncOne(device)}
                                      disabled={
                                        isVisitorExpired ||
                                        loadingIds.has(device._key)
                                      }
                                      title={
                                        isVisitorExpired
                                          ? "Akses telah expired"
                                          : ""
                                      }
                                    >
                                      {loadingIds.has(device._key) ? (
                                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                      ) : null}
                                      {loadingIds.has(device._key)
                                        ? "Menyinkron..."
                                        : "Sync"}
                                    </Button>
                                  </div>
                                </div>

                                <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 mb-2">
                                  {device.sync_message || "-"}
                                </div>

                                {device._last && (
                                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                    <Clock className="h-3 w-3 shrink-0" />
                                    <span>
                                      Synced:{" "}
                                      {formatDateTime(
                                        device._last.toISOString()
                                      )}
                                    </span>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                          <p className="text-sm text-slate-500">
                            Tidak ada data sinkronisasi perangkat
                          </p>
                        </div>
                      )}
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
                  </>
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
