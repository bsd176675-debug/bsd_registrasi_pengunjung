/* eslint-disable @typescript-eslint/no-explicit-any */
import type React from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Camera,
  Copy,
  Edit,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Phone,
  Calendar,
  CheckCircle2,
  Upload,
  ArrowLeft,
  IdCard,
} from "lucide-react";
import {
  formatTanggalLokal,
  getInitials,
  validatePassword,
} from "@/lib/profile-utils";
import { useNavigate } from "react-router";
import { ApiChangePassword, ApiGetMe } from "@/services/auth";
import { FourSquare } from "react-loading-indicators";
import Cookies from "js-cookie";
import { ApiChangeImage, ApiUpdateProfile } from "@/services/resident";
import axios from "axios";

const INITIAL_DATA = {
  id: "",
  user_id: "",
  person_id: "",
  full_name: "",
  phone_number: null as string | null,
  email: null as string | null,
  gender: null as string | null,
  birth_date: null as string | null,
  image: "",
  blacklist_status: null as string | null,
  created_at: "",
  updated_at: "",
  deleted_at: null as string | null,
  created_by: null as string | null,
  username: "",
  id_petugas: "",
  approved_by: "",
  approval_status: "",
  approved_at: "",
  approval_notes: "",
};

export default function PetugasProfilePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [profileData, setProfileData] = useState(INITIAL_DATA);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  const ImageBaseUrl = import.meta.env.VITE_API_BASE_IMAGE;

  const navigate = useNavigate();

  const [editForm, setEditForm] = useState({
    full_name: profileData.full_name,
    phone_number: profileData.phone_number || "",
    id_petugas: profileData.id_petugas || "",
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [passwordForm, setPasswordForm] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const handleCopyId = () => {
    navigator.clipboard.writeText(profileData.id_petugas);
    toast.success("ID Petugas disalin ke clipboard");
  };

  const handleEditSubmit = async () => {
    if (!isEditFormValid()) return;

    setIsLoading(true);
    try {
      const { data: response } = await ApiUpdateProfile(profileData.id, {
        full_name: editForm.full_name,
        phone_number: editForm.phone_number || null,
        id_petugas: editForm.id_petugas || null,
      });

      if (response?.status !== 200) {
        throw new Error(response?.message || "Gagal memperbarui profil");
      }

      toast.success(response?.message || "Profil berhasil diperbarui");
      setEditDialogOpen(false);
      getProfile();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setIsLoading(false);
    }
  };

  const isEditFormValid = () => {
    if (editForm.full_name.trim().length < 3) return false;
    if (editForm.phone_number && !/^08\d{8,11}$/.test(editForm.phone_number))
      return false;
    // if (editForm.id_petugas && !/^\d+$/.test(editForm.id_petugas)) return false;
    return true;
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Format file harus JPEG atau PNG");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 2MB");
      return;
    }

    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoSubmit = async () => {
    if (!photoFile) return;

    setIsLoading(true);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      // Create FormData
      const formData = new FormData();
      formData.append("image", photoFile);

      // Call API
      const { data: response } = await ApiChangeImage(profileData.id, formData);

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response?.status !== 200) {
        throw new Error(response?.message || "Gagal mengupload foto");
      }

      // Update local state with new image path from API response
      const newImagePath = response?.records?.data?.image || photoPreview;
      setProfileData({ ...profileData, image: newImagePath });

      toast.success(response?.message || "Foto profil berhasil diperbarui");

      // Reset state after short delay
      setTimeout(() => {
        setPhotoDialogOpen(false);
        setPhotoFile(null);
        setPhotoPreview(null);
        setUploadProgress(0);
      }, 500);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      toast.error(errorMessage);
      setUploadProgress(0);
    } finally {
      setIsLoading(false);
      getProfile();
    }
  };

  function normalizeApiError(data: any, fallback = "Terjadi kesalahan") {
    if (!data) return fallback;
    if (typeof data.message === "string") return data.message;

    const collect = (obj: any) =>
      obj && typeof obj === "object"
        ? Object.values(obj).flat().map(String).filter(Boolean)
        : [];

    const msgs = [...collect(data.message), ...collect(data.errors)];

    return msgs[0] || fallback;
  }

  const handlePasswordSubmit = async () => {
    if (!isPasswordFormValid()) return;

    setIsLoading(true);
    try {
      const { data: response } = await ApiChangePassword({
        username: profileData.username,
        id_petugas: profileData.id_petugas,
        old_password: passwordForm.current,
        new_password: passwordForm.new,
      });
      if (response?.status !== 200) {
        throw new Error(response);
      }
      toast.success(response?.message || "Password berhasil diganti");
      setPasswordDialogOpen(false);
      setPasswordForm({ current: "", new: "", confirm: "" });
      setTimeout(() => {
        Cookies.remove("auth_data");
        navigate("/");
      }, 1000);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response) {
        toast.error(
          normalizeApiError(error.response?.data, "Gagal mengganti password")
        );
      } else {
        toast.error(error instanceof Error ? error.message : String(error));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const isPasswordFormValid = () => {
    if (!passwordForm.current) return false;
    const validation = validatePassword(passwordForm.new);
    if (!validation.isValid) return false;
    if (passwordForm.new !== passwordForm.confirm) return false;
    return true;
  };

  const passwordStrength = validatePassword(passwordForm.new);

  const getProfile = async () => {
    setIsInitialLoading(true);
    try {
      const { data: response } = await ApiGetMe();
      if (response?.status !== 200) {
        throw new Error(response?.message || "Gagal memuat data profil");
      }
      setProfileData(response?.records?.data?.resident);
      setEditForm({
        full_name: response?.records?.data?.resident.full_name,
        phone_number: response?.records?.data?.resident.phone_number || "",
        id_petugas: response?.records?.data?.resident.id_petugas || "",
      });
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setIsInitialLoading(false);
    }
  };

  useEffect(() => {
    getProfile();
  }, []);

  // Show loading indicator while fetching initial data
  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <FourSquare color="#499ee0" size="medium" text="" textColor="" />
          <p className="text-sm text-slate-600 font-medium">Memuat profil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="mb-2">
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

        <div className="space-y-2">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Profil Petugas
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola informasi profil dan keamanan akun Anda
          </p>
        </div>

        <Card className="border-2 border-cyan-200/50 bg-white/80 backdrop-blur-xl shadow-xl">
          <CardContent className="p-6">
            <div className="grid gap-6 md:grid-cols-[auto_1fr]">
              {/* Avatar Section */}
              <div className="flex flex-col items-center gap-3">
                <Avatar className="h-32 w-32 border-4 border-cyan-100 shadow-lg md:h-40 md:w-40">
                  <AvatarImage
                    src={ImageBaseUrl + profileData.image || "/placeholder.svg"}
                    alt={profileData.full_name}
                  />
                  <AvatarFallback className="bg-gradient-to-br from-cyan-400 to-blue-500 text-2xl font-bold text-white">
                    {getInitials(profileData.full_name)}
                  </AvatarFallback>
                </Avatar>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPhotoDialogOpen(true)}
                  className="gap-2 border-cyan-200 hover:bg-cyan-50"
                >
                  <Camera className="h-4 w-4" />
                  Ganti Foto
                </Button>
              </div>

              {/* Info Section */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-slate-800">
                    {profileData.full_name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    {profileData.approval_status === "approved" && (
                      <Badge className="gap-1 bg-green-500 hover:bg-green-600">
                        <CheckCircle2 className="h-3 w-3" />
                        Disetujui
                      </Badge>
                    )}
                    <span className="text-sm text-muted-foreground">
                      @{profileData.username}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <code className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-mono font-semibold text-slate-700">
                    {profileData.id_petugas}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyId}
                    className="h-8 w-8 p-0"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>

                <Separator />

                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={() => setEditDialogOpen(true)}
                    className="gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
                  >
                    <Edit className="h-4 w-4" />
                    Edit Profil
                  </Button>
                  <Button
                    onClick={() => setPasswordDialogOpen(true)}
                    variant="outline"
                    className="gap-2 border-blue-200 hover:bg-blue-50"
                  >
                    <KeyRound className="h-4 w-4" />
                    Ganti Password
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detail Card */}
        <Card className="border-2 border-cyan-200/50 bg-white/80 backdrop-blur-xl shadow-xl">
          <CardHeader>
            <CardTitle>Informasi Detail</CardTitle>
            <CardDescription>
              Data pribadi dan informasi kontak Anda
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-2">
              <DetailField
                icon={<Phone className="h-5 w-5 text-cyan-500" />}
                label="Nomor HP Petugas"
                value={profileData.phone_number}
              />
              <DetailField
                icon={<IdCard className="h-5 w-5 text-blue-500" />}
                label="ID Petugas"
                value={profileData.id_petugas}
              />
              <DetailField
                icon={<Calendar className="h-5 w-5 text-indigo-500" />}
                label="Tanggal Dibuat"
                value={
                  profileData.created_at
                    ? formatTanggalLokal(profileData.created_at)
                    : null
                }
              />
              <DetailField
                icon={<Calendar className="h-5 w-5 text-purple-500" />}
                label="Tanggal Terakhir Diperbarui"
                value={
                  profileData.updated_at
                    ? formatTanggalLokal(profileData.updated_at)
                    : null
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Profil</DialogTitle>
            <DialogDescription>
              Perbarui informasi profil Anda di sini
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">
                Nama Lengkap <span className="text-red-500">*</span>
              </Label>
              <Input
                id="edit-name"
                value={editForm.full_name}
                onChange={(e) =>
                  setEditForm({ ...editForm, full_name: e.target.value })
                }
                placeholder="Masukkan nama lengkap"
              />
              {editForm.full_name.trim().length > 0 &&
                editForm.full_name.trim().length < 3 && (
                  <p className="text-xs text-red-500">
                    Nama minimal 3 karakter
                  </p>
                )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-phone">Nomor HP</Label>
              <Input
                id="edit-phone"
                value={editForm.phone_number}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone_number: e.target.value })
                }
                placeholder="08xxxxxxxxxx"
              />
              {editForm.phone_number &&
                !/^08\d{8,11}$/.test(editForm.phone_number) && (
                  <p className="text-xs text-red-500">
                    Format nomor HP tidak valid
                  </p>
                )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-id">ID Petugas</Label>
              <Input
                id="edit-id"
                type="text"
                value={editForm.id_petugas}
                onChange={(e) =>
                  setEditForm({ ...editForm, id_petugas: e.target.value })
                }
                placeholder="ID Petugas"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={isLoading}
            >
              Batal
            </Button>
            <Button
              onClick={handleEditSubmit}
              disabled={!isEditFormValid() || isLoading}
            >
              {isLoading ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Photo Dialog */}
      <Dialog open={photoDialogOpen} onOpenChange={setPhotoDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ganti Foto Profil</DialogTitle>
            <DialogDescription>
              Upload foto profil baru (JPEG/PNG, maks. 2MB)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex flex-col items-center gap-4">
              <Avatar className="h-32 w-32 border-4 border-cyan-100">
                <AvatarImage
                  src={photoPreview || profileData.image}
                  alt="Preview"
                />
                <AvatarFallback className="bg-gradient-to-br from-cyan-400 to-blue-500 text-2xl font-bold text-white">
                  {getInitials(profileData.full_name)}
                </AvatarFallback>
              </Avatar>

              <div className="w-full">
                <Label
                  htmlFor="photo-upload"
                  className="flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-cyan-300 bg-cyan-50/50 transition-colors hover:bg-cyan-100/50"
                >
                  <Upload className="h-8 w-8 text-cyan-500" />
                  <span className="text-sm font-medium text-slate-700">
                    Klik untuk upload foto
                  </span>
                  <span className="text-xs text-muted-foreground">
                    JPEG atau PNG, maks. 2MB
                  </span>
                </Label>
                <Input
                  id="photo-upload"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>

              {uploadProgress > 0 && uploadProgress < 100 && (
                <div className="w-full space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-center text-xs text-muted-foreground">
                    Mengupload... {uploadProgress}%
                  </p>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPhotoDialogOpen(false);
                setPhotoFile(null);
                setPhotoPreview(null);
              }}
              disabled={isLoading}
            >
              Batal
            </Button>
            <Button
              onClick={handlePhotoSubmit}
              disabled={!photoFile || isLoading}
            >
              {isLoading ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ganti Password</DialogTitle>
            <DialogDescription>
              Pastikan password baru Anda kuat dan aman
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">
                Password Saat Ini <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="current-password"
                  type={showPasswords.current ? "text" : "password"}
                  value={passwordForm.current}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      current: e.target.value,
                    })
                  }
                  placeholder="Masukkan password saat ini"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPasswords({
                      ...showPasswords,
                      current: !showPasswords.current,
                    })
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPasswords.current ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-password">
                Password Baru <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPasswords.new ? "text" : "password"}
                  value={passwordForm.new}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, new: e.target.value })
                  }
                  placeholder="Masukkan password baru"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPasswords({
                      ...showPasswords,
                      new: !showPasswords.new,
                    })
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPasswords.new ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              {passwordForm.new && (
                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full transition-all duration-300 ${
                          passwordStrength.strength === "weak"
                            ? "w-1/3 bg-red-500"
                            : passwordStrength.strength === "medium"
                            ? "w-2/3 bg-yellow-500"
                            : "w-full bg-green-500"
                        }`}
                      />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        passwordStrength.strength === "weak"
                          ? "text-red-600"
                          : passwordStrength.strength === "medium"
                          ? "text-yellow-600"
                          : "text-green-600"
                      }`}
                    >
                      {passwordStrength.strength === "weak"
                        ? "Lemah"
                        : passwordStrength.strength === "medium"
                        ? "Sedang"
                        : "Kuat"}
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600">
                    <li
                      className={
                        passwordForm.new.length >= 6
                          ? "text-green-600"
                          : "text-slate-400"
                      }
                    >
                      ✓ Minimal 6 karakter
                    </li>
                    <li
                      className={
                        /[a-zA-Z]/.test(passwordForm.new) &&
                        /\d/.test(passwordForm.new)
                          ? "text-green-600"
                          : "text-slate-400"
                      }
                    >
                      ✓ Kombinasi huruf dan angka
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">
                Konfirmasi Password Baru <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="confirm-password"
                  type={showPasswords.confirm ? "text" : "password"}
                  value={passwordForm.confirm}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      confirm: e.target.value,
                    })
                  }
                  placeholder="Konfirmasi password baru"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPasswords({
                      ...showPasswords,
                      confirm: !showPasswords.confirm,
                    })
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPasswords.confirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordForm.confirm &&
                passwordForm.new !== passwordForm.confirm && (
                  <p className="text-xs text-red-500">Password tidak cocok</p>
                )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPasswordDialogOpen(false);
                setPasswordForm({ current: "", new: "", confirm: "" });
              }}
              disabled={isLoading}
            >
              Batal
            </Button>
            <Button
              onClick={handlePasswordSubmit}
              disabled={!isPasswordFormValid() || isLoading}
            >
              {isLoading ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Helper component for detail fields
function DetailField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        {icon}
        {label}
      </div>
      {value ? (
        <p className="text-base text-slate-900">{value}</p>
      ) : (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Info className="h-4 w-4" />
          <span>Belum diisi</span>
        </div>
      )}
    </div>
  );
}
