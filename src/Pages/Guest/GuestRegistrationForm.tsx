/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

import {
  Upload,
  User,
  Camera,
  X,
  Check,
  RefreshCcw,
  ChevronsUpDown,
  Home,
  ArrowLeft,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { apiGetHouseCode } from "@/services/house";

import { useInfiniteQuery } from "@tanstack/react-query";
import { ApiGuestRegister } from "@/services/visitor";
import socket from "@/socket/socket";

interface FormData {
  full_name: string;
  house_id: string;
  image: string;
}
interface FormErrors {
  [key: string]: string;
}

type HouseRecord = {
  id: string;
  house_code: string;
  detail_address?: string | null;
  house_number?: string | null;
};

type ApiPageMeta = {
  current_page: number;
  last_page: number;
};

type ApiResponse = {
  status: number;
  message: string;
  records: HouseRecord[];
  pages: {
    links: {
      first: string | null;
      last: string | null;
      prev: string | null;
      next: string | null;
    };
    meta: ApiPageMeta;
  };
};

function useDebounce<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

/** ===== Util konversi gambar ===== */
function fileToJpegBase64(
  file: File,
  maxSide = 1280,
  quality = 0.85
): Promise<{ dataUrl: string; cleanBase64: string; approxBytes: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let { width, height } = img;
      const scale = Math.min(1, maxSide / Math.max(width, height));
      width = Math.round(width * scale);
      height = Math.round(height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject(new Error("Canvas context not available"));
      }
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      URL.revokeObjectURL(url);
      const cleanBase64 = dataUrl.replace(/^data:.+;base64,/, "");
      const approxBytes = Math.ceil((cleanBase64.length * 3) / 4);
      resolve({ dataUrl, cleanBase64, approxBytes });
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

async function dataUrlToResizedJpeg(
  dataUrl: string,
  maxSide = 1280,
  quality = 0.85
): Promise<{ dataUrl: string; cleanBase64: string; approxBytes: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      const scale = Math.min(1, maxSide / Math.max(width, height));
      width = Math.round(width * scale);
      height = Math.round(height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas context not available"));
      ctx.drawImage(img, 0, 0, width, height);

      const out = canvas.toDataURL("image/jpeg", quality);
      const clean = out.replace(/^data:.+;base64,/, "");
      const approxBytes = Math.ceil((clean.length * 3) / 4);
      resolve({ dataUrl: out, cleanBase64: clean, approxBytes });
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/** ===== Kamera dialog ===== */
function CameraCaptureDialog({
  open,
  onOpenChange,
  onCapture,
  preferredFacingMode = "environment",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (dataUrl: string) => void;
  preferredFacingMode?: "user" | "environment";
}) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    preferredFacingMode
  );
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startStream = useCallback(async () => {
    if (!open) return;
    setError(null);
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      setError(
        err?.name === "NotAllowedError"
          ? t("guestForm.camera.accessDenied", {
              defaultValue:
                "Camera access was denied. Please allow camera access.",
            })
          : t("guestForm.camera.accessFailed", {
              defaultValue:
                "Failed to access camera. Check device/permissions/HTTPS.",
            })
      );
    } finally {
      setStarting(false);
    }
  }, [facingMode, open, t]);

  useEffect(() => {
    if (open) startStream();
    return () => {
      stopStream();
    };
  }, [open, facingMode, startStream, stopStream]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video) return;

    let w = video.videoWidth || 1280;
    let h = video.videoHeight || 720;
    const maxSide = 1280;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    w = Math.round(w * scale);
    h = Math.round(h * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    onCapture(dataUrl);
    stopStream();
    onOpenChange(false);
  };

  const handleClose = () => {
    stopStream();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(o) : handleClose())}
    >
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>
            {t("guestForm.camera.title", { defaultValue: "Take a photo" })}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="aspect-video bg-black/90 rounded-lg overflow-hidden flex items-center justify-center">
            {error ? (
              <div className="text-red-500 p-4 text-center text-sm">
                {error}
              </div>
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-contain"
              />
            )}
          </div>

          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setFacingMode((prev) =>
                  prev === "user" ? "environment" : "user"
                )
              }
            >
              <RefreshCcw className="w-4 h-4 mr-2" />
              {t("guestForm.camera.flip", { defaultValue: "Flip Camera" })}
            </Button>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={handleClose}>
                {t("guestForm.camera.cancel", { defaultValue: "Cancel" })}
              </Button>
              <Button
                type="button"
                disabled={!!error || starting}
                onClick={handleCapture}
              >
                <Camera className="w-4 h-4 mr-2" />
                {t("guestForm.camera.capture", { defaultValue: "Capture" })}
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter />
      </DialogContent>
    </Dialog>
  );
}

type HouseItem = { id: string; label: string; subtitle: string };
type HousePage = { items: HouseItem[]; page: number; lastPage: number };

async function fetchHouseCodes({
  pageParam = 1,
  queryKey,
  signal,
}: {
  pageParam?: number;
  queryKey: readonly unknown[];
  signal?: AbortSignal;
}): Promise<HousePage> {
  // Safely extract search from queryKey
  const [, searchObj] = queryKey as [string, { search: string }];
  const search = searchObj?.search ?? "";
  const params: Record<string, unknown> = { page: pageParam };
  if (search) params.search = search;

  const res = await apiGetHouseCode(params, { signal });
  const data: ApiResponse = res.data;

  return {
    items: (data.records ?? []).map((r) => ({
      id: r.id,
      label: r.house_code,
      subtitle: r.detail_address ?? r.house_number ?? "",
    })),
    page: data.pages.meta.current_page,
    lastPage: data.pages.meta.last_page,
  };
}

function GuestRegistrationForm() {
  const { t } = useTranslation();
  const tt = useCallback(
    (k: string, d: string) => t(k, { defaultValue: d }),
    [t]
  );

  const location = useLocation();
  const navigate = useNavigate();
  const { resident } = (location.state || {}) as { resident?: any };

  const [loading, setLoading] = useState(false);
  const [guestImage, setGuestImage] = useState<string>("");
  const [guestImagePreview, setGuestImagePreview] = useState<string>("");

  const [formData, setFormData] = useState<FormData>({
    full_name: "",
    house_id: "",
    image: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const [open, setOpen] = useState(false);
  const [houseSearch, setHouseSearch] = useState("");
  const debouncedHouseSearch = useDebounce(houseSearch, 300);
  const [selectedHouseLabel, setSelectedHouseLabel] = useState<string>("");

  const {
    data: housePages,
    isLoading: housesLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchHouses,
  } = useInfiniteQuery<HousePage>({
    queryKey: ["house-codes", { search: debouncedHouseSearch }] as const,
    queryFn: ({ pageParam, queryKey, signal }) =>
      fetchHouseCodes({ pageParam: pageParam as number, queryKey, signal }),
    getNextPageParam: (last) =>
      last.page < last.lastPage ? last.page + 1 : undefined,
    initialPageParam: 1,
    staleTime: 30_000,
  });

  const houseItems = useMemo(
    () => (housePages?.pages ?? []).flatMap((p) => p.items),
    [housePages]
  );

  const onListScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!hasNextPage || isFetchingNextPage) return;
      const el = e.currentTarget;
      const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 48;
      if (nearBottom) fetchNextPage();
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage]
  );

  useEffect(() => {
    if (open) refetchHouses();
  }, [open, refetchHouses]);

  const [cameraOpenFor, setCameraOpenFor] = useState<null | "guest">(null);
  const guestFileRef = useRef<HTMLInputElement>(null);

  const isMobileLike = () => {
    if (typeof window === "undefined") return false;
    const coarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    const small = window.innerWidth <= 900;
    const ua = navigator.userAgent || "";
    const isiOS = /iPad|iPhone|iPod/.test(ua);
    const isAndroid = /Android/.test(ua);
    return coarse || small || isiOS || isAndroid;
  };

  const openGallery = (type: "guest") => {
    const input = type === "guest" ? guestFileRef.current : null;
    if (!input) return;
    input.setAttribute("accept", "image/*");
    input.removeAttribute("capture");
    input.click();
  };

  const openDeviceCamera = (type: "guest") => {
    if (isMobileLike()) {
      const input = type === "guest" ? guestFileRef.current : null;
      if (!input) return;
      input.setAttribute("accept", "image/*");
      input.setAttribute("capture", type === "guest" ? "user" : "environment");
      input.click();
    } else {
      setCameraOpenFor(type);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.full_name.trim()) {
      newErrors.full_name = tt(
        "guestForm.errors.full_name.required",
        "Full name is required"
      );
    } else if (formData.full_name.length < 2) {
      newErrors.full_name = tt(
        "guestForm.errors.full_name.min",
        "Name must be at least 2 characters"
      );
    } else if (formData.full_name.length > 35) {
      newErrors.full_name = tt(
        "guestForm.errors.full_name.max",
        "Name cannot exceed 35 characters"
      );
    }

    if (!formData.house_id)
      newErrors.house_id = tt(
        "guestForm.errors.house_id",
        "Please select house number"
      );

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleFileUpload = async (file: File, type: "guest") => {
    const isImage = file.type.startsWith("image/");
    if (!isImage) {
      toast.error(tt("guestForm.toasts.invalidImage", "Invalid Image File"), {
        description: tt(
          "guestForm.toasts.selectImage",
          "Please select an image file (e.g., JPEG, PNG, etc.)"
        ),
        duration: 3000,
      });
      return false;
    }

    try {
      let { dataUrl, cleanBase64, approxBytes } = await fileToJpegBase64(
        file,
        1280,
        0.85
      );

      if (approxBytes > 5 * 1024 * 1024) {
        ({ dataUrl, cleanBase64, approxBytes } = await fileToJpegBase64(
          file,
          1280,
          0.7
        ));
      }
      if (approxBytes > 5 * 1024 * 1024) {
        toast.error(
          tt("guestForm.toasts.sizeExceeded", "Image size exceeds 5MB"),
          {
            description: tt(
              "guestForm.toasts.selectSmaller",
              "Please select an image file less than 5MB"
            ),
            duration: 3000,
          }
        );
        return false;
      }

      if (type === "guest") {
        setGuestImage(cleanBase64);
        setGuestImagePreview(dataUrl);
      }
      return true;
    } catch {
      toast.error(
        tt("guestForm.toasts.uploadFailed", "Failed to upload image"),
        { duration: 3000 }
      );
      return false;
    }
  };

  const handleCameraCaptured = async (type: "guest", dataUrl: string) => {
    try {
      const {
        dataUrl: out,
        cleanBase64,
        approxBytes,
      } = await dataUrlToResizedJpeg(dataUrl, 1280, 0.85);

      if (approxBytes > 5 * 1024 * 1024) {
        const retry = await dataUrlToResizedJpeg(dataUrl, 1280, 0.7);
        if (retry.approxBytes > 5 * 1024 * 1024) {
          toast.error(
            tt("guestForm.toasts.sizeExceeded", "Image size exceeds 5MB"),
            {
              description: tt(
                "guestForm.toasts.selectSmaller",
                "Please select an image file less than 5MB"
              ),
              duration: 3000,
            }
          );
          return;
        }
        if (type === "guest") {
          setGuestImage(retry.cleanBase64);
          setGuestImagePreview(retry.dataUrl);
        }
        return;
      }

      if (type === "guest") {
        setGuestImage(cleanBase64);
        setGuestImagePreview(out);
      }
    } catch {
      toast.error(
        tt("guestForm.toasts.uploadFailed", "Failed to upload image"),
        { duration: 3000 }
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error(
        tt(
          "guestForm.toasts.fillRequired",
          "Please fill in all required fields"
        ),
        { duration: 3000 }
      );
      return;
    }
    if (!guestImage) {
      toast.error(
        tt("guestForm.toasts.uploadBoth", "Please upload both guest"),
        { duration: 3000 }
      );
      return;
    }

    if (!socket.connected) {
      toast.error(
        tt(
          "guestForm.toasts.socketDisconnected",
          "Cannot submit: Not connected to server"
        ),
        { duration: 4000 }
      );
      return;
    }

    const { ...rest } = formData;
    const submitData = {
      ...rest,
      image: guestImage,
      expired_at: new Date(Date.now() + 86400000 + 25200000)
        .toISOString()
        .slice(0, 19)
        .replace("T", " "),
    } as any;

    try {
      setLoading(true);
      const { data: response } = await ApiGuestRegister(submitData);
      console.log(response, "responseRegister");
      if (response.status !== 201) {
        throw new Error(response.message || "Failed to register guest");
      }

      socket.emit("synchronize-to-device", {
        ...response?.records,
        imageBase64: guestImage,
      });

      toast.success(
        tt("guestForm.toasts.regSuccess", "Guest registered successfully"),
        { duration: 3000 }
      );
      setFormData({ full_name: "", house_id: "", image: "" });
      setSelectedHouseLabel("");
      setGuestImage("");
      setGuestImagePreview("");
      setErrors({});
      return;
    } catch (err: any) {
      const serverMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message;

      try {
        const guestBytes = Math.ceil((guestImage.length * 3) / 4);
        console.log("Submit error debug:", {
          status: err?.response?.status,
          serverMsg,
          guestKB: Math.round(guestBytes / 1024),
        });
      } catch {
        /* empty */
      }

      toast.error(
        (typeof serverMsg === "string" && serverMsg) ||
          tt("guestForm.toasts.regFailed", "Failed to register guest"),
        { duration: 4000 }
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({ full_name: "", house_id: "", image: "" });
    setGuestImage("");
    setGuestImagePreview("");
    setErrors({});
  };

  useEffect(() => {
    if (resident) {
      setFormData((prev) => ({
        ...prev,
        full_name: resident.full_name || "",
        house_id: resident.resident_houses?.[0]?.house?.id || "",
        image: resident?.image_base64 || "",
      }));

      if (resident?.resident_houses?.[0]?.house?.house_code) {
        setSelectedHouseLabel(resident.resident_houses[0].house.house_code);
      }
      if (resident?.image_base64) {
        setGuestImagePreview(`data:image/jpeg;base64,${resident.image_base64}`);
        setGuestImage(resident.image_base64);
      }
    }
  }, [resident]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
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
                {tt("guestForm.buttons.backLabel", "Kembali ke")}{" "}
              </span>
              <span className="text-sm font-semibold text-gray-800 group-hover:text-blue-600 transition-colors duration-200">
                {tt("guestForm.buttons.previousPage", "Halaman sebelumnya")}
              </span>
            </div>
          </button>
        </div>
        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="text-center space-y-2 pb-8">
            <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4">
              <User className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {tt("guestForm.title", "Guest Registration")}
            </CardTitle>
            <CardDescription className="text-lg text-muted-foreground">
              {tt(
                "guestForm.subtitle",
                "Please fill out all required information below"
              )}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Personal Info */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">
                      {tt(
                        "guestForm.sections.personal.title",
                        "Personal Information"
                      )}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {tt(
                        "guestForm.sections.personal.desc_officer",
                        "Basic details about the guest"
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="full_name" className="text-sm font-medium">
                      {tt("guestForm.fields.full_name", "Full Name")}{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="full_name"
                      placeholder={tt(
                        "guestForm.placeholders.full_name",
                        "Enter full name"
                      )}
                      value={formData.full_name}
                      autoComplete="off"
                      onChange={(e) =>
                        handleInputChange("full_name", e.target.value)
                      }
                      className={cn(
                        "h-11",
                        errors.full_name &&
                          "border-red-500 focus-visible:ring-red-500"
                      )}
                    />
                    {errors.full_name && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <X className="w-3 h-3" /> {errors.full_name}
                      </p>
                    )}
                  </div>

                  {/* Destination Unit Number */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="destination_unit_number"
                      className="text-sm font-medium"
                    >
                      {tt(
                        "guestForm.fields.destination_unit_number",
                        "Destination Unit Number"
                      )}{" "}
                      <span className="text-red-500">*</span>
                    </Label>

                    <Popover open={open} onOpenChange={setOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          id="destination_unit_number"
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={open}
                          className={cn(
                            "h-11 w-full justify-between",
                            errors.house_id &&
                              "border-red-500 focus-visible:ring-red-500"
                          )}
                        >
                          {selectedHouseLabel ? (
                            <span className="font-normal">
                              {selectedHouseLabel}
                            </span>
                          ) : formData.house_id ? (
                            <span className="font-normal">
                              {formData.house_id}
                            </span>
                          ) : (
                            <span className="font-normal">
                              {tt(
                                "guestForm.placeholders.select_house",
                                "Select house number"
                              )}
                            </span>
                          )}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>

                      <PopoverContent className="p-0 w-[var(--radix-popover-trigger-width)]">
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder={tt(
                              "guestForm.placeholders.search_house",
                              "Type to search..."
                            )}
                            autoFocus
                            onValueChange={(v) => setHouseSearch(v)}
                          />
                          <CommandEmpty>
                            {housesLoading
                              ? tt("guestForm.loading", "Loading…")
                              : tt("guestForm.empty", "No house found.")}
                          </CommandEmpty>

                          <CommandList
                            onScroll={onListScroll}
                            style={{ maxHeight: 320, overflowY: "auto" }}
                          >
                            <CommandGroup>
                              {houseItems.map((house) => (
                                <CommandItem
                                  key={house.id}
                                  value={house.label}
                                  onSelect={() => {
                                    handleInputChange("house_id", house.id);
                                    setSelectedHouseLabel(house.label);
                                    setOpen(false);
                                  }}
                                  className="font-normal aria-selected:font-normal"
                                >
                                  <div className="flex items-center gap-2">
                                    <Home className="h-4 w-4 text-muted-foreground" />
                                    <div className="flex flex-col">
                                      <span className="truncate">
                                        {house.label}
                                      </span>
                                      {house.subtitle ? (
                                        <span className="text-xs text-muted-foreground truncate">
                                          {house.subtitle}
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                  {String(formData.house_id) ===
                                    String(house.id) && (
                                    <Check className="ml-auto h-4 w-4 opacity-100" />
                                  )}
                                </CommandItem>
                              ))}
                              {hasNextPage && (
                                <div className="p-2 text-center text-xs text-muted-foreground">
                                  {isFetchingNextPage
                                    ? tt(
                                        "guestForm.loadingMore",
                                        "Loading more…"
                                      )
                                    : tt(
                                        "guestForm.scrollMore",
                                        "Scroll to load more…"
                                      )}
                                </div>
                              )}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>

                    {errors.house_id && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <X className="w-3 h-3" /> {errors.house_id}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <Separator className="my-8" />

              {/* Photo Upload */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Camera className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">
                      {tt("guestForm.sections.photo.title", "Photo Upload")}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {tt(
                        "guestForm.sections.photo.desc_off",
                        "Upload guest photos"
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-1">
                  {/* Guest Photo */}
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">
                      {tt("guestForm.upload.guestPhoto", "Guest Photo")}
                    </Label>

                    {/* hidden input */}
                    <input
                      ref={guestFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, "guest");
                      }}
                    />

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => !guestImagePreview && openGallery("guest")}
                      onKeyDown={(e) => {
                        if (
                          !guestImagePreview &&
                          (e.key === "Enter" || e.key === " ")
                        ) {
                          openGallery("guest");
                        }
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleFileUpload(file, "guest");
                      }}
                      className={cn(
                        "relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 hover:border-blue-400 hover:bg-blue-50/50",
                        guestImagePreview
                          ? "border-green-300 bg-green-50/50"
                          : "border-gray-300 bg-gray-50/50"
                      )}
                    >
                      {guestImagePreview ? (
                        <div className="space-y-4">
                          <img
                            src={guestImagePreview || "/placeholder.svg"}
                            alt="Guest preview"
                            className="w-32 h-32 object-cover rounded-lg mx-auto border-2 border-white shadow-lg"
                          />
                          <div className="flex items-center justify-center gap-2">
                            <Check className="w-4 h-4 text-green-600" />
                            <span className="text-sm font-medium text-green-700">
                              {tt(
                                "guestForm.upload.photoUploaded",
                                "Photo uploaded"
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setGuestImage("");
                                setGuestImagePreview("");
                              }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="w-4 h-4 mr-1" />
                              {tt("guestForm.upload.remove", "Remove")}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeviceCamera("guest");
                              }}
                            >
                              <Camera className="w-4 h-4 mr-2" />
                              {tt("guestForm.upload.retake", "Retake (Camera)")}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                            <Upload className="w-8 h-8 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-lg font-medium text-gray-700">
                              {tt(
                                "guestForm.upload.dragDrop",
                                "Drag & Drop or Click to Upload"
                              )}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {tt(
                                "guestForm.hints.maxSize",
                                "Max 5MB • JPG, PNG supported"
                              )}
                            </p>
                          </div>
                          <div className="pt-2">
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeviceCamera("guest");
                              }}
                              className="mx-auto"
                            >
                              <Camera className="w-4 h-4 mr-2" />
                              {tt("guestForm.upload.useCamera", "Use Camera")}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-4 pt-8">
                {!resident && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    className="flex-1 h-12 text-base bg-transparent"
                    disabled={loading}
                  >
                    {tt("guestForm.buttons.reset", "Reset Form")}
                  </Button>
                )}
                <Button
                  type="submit"
                  className="flex-1 h-12 text-base bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {resident
                        ? tt("guestForm.buttons.updating", "Updating...")
                        : tt("guestForm.buttons.registering", "Registering...")}
                    </div>
                  ) : (
                    <>
                      {resident
                        ? tt("guestForm.buttons.update", "Update")
                        : tt("guestForm.buttons.register", "Register")}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Camera dialogs */}
      <CameraCaptureDialog
        open={cameraOpenFor === "guest"}
        onOpenChange={(o) => setCameraOpenFor(o ? "guest" : null)}
        onCapture={(dataUrl) => handleCameraCaptured("guest", dataUrl)}
        preferredFacingMode="user"
      />
    </div>
  );
}

export default GuestRegistrationForm;
