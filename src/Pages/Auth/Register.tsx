/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useRef, useCallback } from "react";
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
  Upload,
  User,
  Camera,
  X,
  Check,
  RefreshCcw,
  Eye,
  EyeOff,
  ArrowLeft,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { ApiRegister } from "@/services/auth";

/** ===== Util kecil ===== */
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

/** ====== Tipe form ====== */
interface FormData {
  full_name: string;
  staff_id: string;
  username: string;
  password: string;
  password_confirmation: string;
  image: string;
}
interface FormErrors {
  [key: string]: string;
}

/** ====== Komponen utama ====== */
function GuestRegistrationForm() {
  const { t } = useTranslation();
  const tt = (k: string, d: string) => t(k, { defaultValue: d });

  const location = useLocation();
  const navigate = useNavigate();
  const { resident } = (location.state || {}) as { resident?: any };

  const [loading, setLoading] = useState(false);

  // Foto
  const [guestImage, setGuestImage] = useState<string>("");
  const [guestImagePreview, setGuestImagePreview] = useState<string>("");

  // Password toggle
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Data form
  const [formData, setFormData] = useState<FormData>({
    full_name: "",
    staff_id: "",
    username: "",
    password: "",
    password_confirmation: "",
    image: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});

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

  const openGallery = () => {
    const input = guestFileRef.current;
    if (!input) return;
    input.setAttribute("accept", "image/*");
    input.removeAttribute("capture");
    input.click();
  };

  const openDeviceCamera = () => {
    if (isMobileLike()) {
      const input = guestFileRef.current;
      if (!input) return;
      input.setAttribute("accept", "image/*");
      input.setAttribute("capture", "user");
      input.click();
    } else {
      setCameraOpenFor("guest");
    }
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // full_name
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

    // staff_id
    if (!formData.staff_id.trim()) {
      newErrors.staff_id = tt(
        "guestForm.errors.staff_id.required",
        "Staff ID is required"
      );
    }

    // username
    if (!formData.username.trim()) {
      newErrors.username = tt(
        "guestForm.errors.username.required",
        "Username is required"
      );
    } else if (formData.username.length < 3) {
      newErrors.username = tt(
        "guestForm.errors.username.min",
        "Username must be at least 3 characters"
      );
    }

    // password
    if (!formData.password) {
      newErrors.password = tt(
        "guestForm.errors.password.required",
        "Password is required"
      );
    } else if (formData.password.length < 6) {
      newErrors.password = tt(
        "guestForm.errors.password.min",
        "Password must be at least 6 characters"
      );
    }

    // password confirmation
    if (!formData.password_confirmation) {
      newErrors.password_confirmation = tt(
        "guestForm.errors.password_confirmation.required",
        "Confirm your password"
      );
    } else if (formData.password_confirmation !== formData.password) {
      newErrors.password_confirmation = tt(
        "guestForm.errors.password_confirmation.mismatch",
        "Passwords do not match"
      );
    }

    if (!guestImage) {
      newErrors.image = tt(
        "guestForm.errors.image.required",
        "Please upload a photo"
      );
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFileUpload = async (file: File) => {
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

      setGuestImage(cleanBase64);
      setGuestImagePreview(dataUrl);
      return true;
    } catch {
      toast.error(
        tt("guestForm.toasts.uploadFailed", "Failed to upload image"),
        { duration: 3000 }
      );
      return false;
    }
  };

  const handleCameraCaptured = async (dataUrl: string) => {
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
        setGuestImage(retry.cleanBase64);
        setGuestImagePreview(retry.dataUrl);
        return;
      }
      setGuestImage(cleanBase64);
      setGuestImagePreview(out);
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

    const submitData = {
      full_name: formData.full_name.trim(),
      id_petugas: formData.staff_id.trim(),
      username: formData.username.trim(),
      password: formData.password,
      image: guestImage,
    } as any;

    try {
      setLoading(true);
      const { data: response } = await ApiRegister(submitData);
      if (response.status !== 201) {
        throw new Error(response.message || "Failed to register");
      }

      toast.success(
        tt("guestForm.toasts.regSuccess", "Registration successful"),
        { duration: 3000 }
      );

      setFormData({
        full_name: "",
        staff_id: "",
        username: "",
        password: "",
        password_confirmation: "",
        image: "",
      });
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
        // skip error
      }
      toast.error(
        (typeof serverMsg === "string" && serverMsg) ||
          tt("guestForm.toasts.regFailed", "Failed to register"),
        { duration: 4000 }
      );
    } finally {
      setLoading(false);
      navigate("/");
    }
  };

  const handleReset = () => {
    setFormData({
      full_name: "",
      staff_id: "",
      username: "",
      password: "",
      password_confirmation: "",
      image: "",
    });
    setGuestImage("");
    setGuestImagePreview("");
    setErrors({});
  };

  useEffect(() => {
    if (resident) {
      setFormData((prev) => ({
        ...prev,
        full_name: resident.full_name || "",
        image: resident?.image_base64 || "",
      }));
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
            onClick={() => navigate("/")}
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
              {tt("guestForm.title_register", "Registration")}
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
              {/* Personal & Account Info */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">
                      {tt(
                        "guestForm.sections.personal.title",
                        "Personal & Account"
                      )}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {tt(
                        "guestForm.sections.personal.desc",
                        "Basic details for account creation"
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Full name */}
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

                  {/* Staff ID */}
                  <div className="space-y-2">
                    <Label htmlFor="staff_id" className="text-sm font-medium">
                      {tt("guestForm.fields.staff_id", "Staff ID")}{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="staff_id"
                      placeholder={tt(
                        "guestForm.placeholders.staff_id",
                        "Enter Staff ID"
                      )}
                      value={formData.staff_id}
                      autoComplete="off"
                      onChange={(e) =>
                        handleInputChange("staff_id", e.target.value)
                      }
                      className={cn(
                        "h-11",
                        errors.staff_id &&
                          "border-red-500 focus-visible:ring-red-500"
                      )}
                    />
                    {errors.staff_id && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <X className="w-3 h-3" /> {errors.staff_id}
                      </p>
                    )}
                  </div>

                  {/* Username */}
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-sm font-medium">
                      {tt("guestForm.fields.username", "Username")}{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="username"
                      placeholder={tt(
                        "guestForm.placeholders.username",
                        "Enter username"
                      )}
                      value={formData.username}
                      autoComplete="username"
                      onChange={(e) =>
                        handleInputChange("username", e.target.value)
                      }
                      className={cn(
                        "h-11",
                        errors.username &&
                          "border-red-500 focus-visible:ring-red-500"
                      )}
                    />
                    {errors.username && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <X className="w-3 h-3" /> {errors.username}
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-medium">
                      {tt("guestForm.fields.password", "Password")}{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder={tt(
                          "guestForm.placeholders.password",
                          "Enter password"
                        )}
                        value={formData.password}
                        autoComplete="new-password"
                        onChange={(e) =>
                          handleInputChange("password", e.target.value)
                        }
                        className={cn(
                          "h-11 pr-11",
                          errors.password &&
                            "border-red-500 focus-visible:ring-red-500"
                        )}
                      />
                      <button
                        type="button"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowPassword((p) => !p)}
                        onMouseDown={(e) => e.preventDefault()}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <X className="w-3 h-3" /> {errors.password}
                      </p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-2 md:col-span-2">
                    <Label
                      htmlFor="password_confirmation"
                      className="text-sm font-medium"
                    >
                      {tt(
                        "guestForm.fields.password_confirmation",
                        "Confirm Password"
                      )}{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="password_confirmation"
                        type={showConfirm ? "text" : "password"}
                        placeholder={tt(
                          "guestForm.placeholders.password_confirmation",
                          "Re-enter password"
                        )}
                        value={formData.password_confirmation}
                        autoComplete="new-password"
                        onChange={(e) =>
                          handleInputChange(
                            "password_confirmation",
                            e.target.value
                          )
                        }
                        className={cn(
                          "h-11 pr-11",
                          errors.password_confirmation &&
                            "border-red-500 focus-visible:ring-red-500"
                        )}
                      />
                      <button
                        type="button"
                        aria-label={
                          showConfirm ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowConfirm((p) => !p)}
                        onMouseDown={(e) => e.preventDefault()}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showConfirm ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    {errors.password_confirmation && (
                      <p className="text-sm text-red-500 flex items-center gap-1">
                        <X className="w-3 h-3" /> {errors.password_confirmation}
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
                        "guestForm.sections.photo.desc_officer",
                        "Upload a portrait photo"
                      )}
                    </p>
                  </div>
                </div>

                {/* hidden input */}
                <input
                  ref={guestFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => !guestImagePreview && openGallery()}
                  onKeyDown={(e) => {
                    if (
                      !guestImagePreview &&
                      (e.key === "Enter" || e.key === " ")
                    )
                      openGallery();
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileUpload(file);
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
                        alt="Preview"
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
                            openDeviceCamera();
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
                            openDeviceCamera();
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
                {errors.image && (
                  <p className="text-sm text-red-500 flex items-center gap-1">
                    <X className="w-3 h-3" /> {errors.image}
                  </p>
                )}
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
        onCapture={(dataUrl) => handleCameraCaptured(dataUrl)}
        preferredFacingMode="user"
      />
    </div>
  );
}

export default GuestRegistrationForm;
