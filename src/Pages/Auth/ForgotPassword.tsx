import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Eye,
  EyeOff,
  User,
  Award as IdCard,
  Lock,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "@/assets/logo.png";
import { ApiForgotPassword } from "@/services/auth";
import { toast } from "sonner";
import axios from "axios";

type FormState = {
  username: string;
  id_petugas: string;
  new_password: string;
  confirm_password: string;
};

type ErrorState = Partial<Record<keyof FormState, string>>;

const ForgotPasswordForm = () => {
  const [formData, setFormData] = useState<FormState>({
    username: "",
    id_petugas: "",
    new_password: "",
    confirm_password: "",
  });
  const [errors, setErrors] = useState<ErrorState>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const tt = (k: string, d: string) => t(k, { defaultValue: d });

  const validateField = (
    name: keyof FormState,
    value: string,
    current: FormState
  ): string => {
    switch (name) {
      case "username":
        if (!value.trim())
          return tt("forgot.errors.username.required", "Username wajib diisi.");
        return "";
      case "id_petugas":
        if (!value.trim())
          return tt(
            "forgot.errors.staffId.required",
            "ID Petugas wajib diisi."
          );
        return "";
      case "new_password":
        if (!value)
          return tt(
            "forgot.errors.newPassword.required",
            "Password baru wajib diisi."
          );
        if (value.length < 3)
          return tt("forgot.errors.newPassword.min", "Minimal 3 karakter.");
        return "";
      case "confirm_password":
        if (!value)
          return tt(
            "forgot.errors.confirmPassword.required",
            "Konfirmasi password wajib diisi."
          );
        if (value !== current.new_password)
          return tt(
            "forgot.errors.confirmPassword.mismatch",
            "Konfirmasi tidak sama dengan password."
          );
        return "";
      default:
        return "";
    }
  };

  const validateAll = (data: FormState): ErrorState => {
    const e: ErrorState = {};
    (Object.keys(data) as (keyof FormState)[]).forEach((k) => {
      const msg = validateField(k, data[k], data);
      if (msg) e[k] = msg;
    });
    return e;
  };

  const focusFirstError = (e: ErrorState) => {
    const firstKey = Object.keys(e)[0] as keyof FormState | undefined;
    if (firstKey) {
      const el = document.getElementById(firstKey as string);
      el?.focus();
    }
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const errs = validateAll(formData);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      focusFirstError(errs);
      toast.error(tt("forgot.toast.error", "Terdapat kesalahan pada form."));
      return;
    }

    try {
      setIsLoading(true);
      const { data: response } = await ApiForgotPassword(formData);
      if (response?.status !== 200) {
        throw new Error(response?.message || "Error");
      }

      toast.success(
        response?.message ||
          tt("forgot.toast.success", "Password berhasil direset.")
      );
      setFormData({
        username: "",
        id_petugas: "",
        new_password: "",
        confirm_password: "",
      });
      setErrors({});
      navigate("/");
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response) {
        toast.error(
          error?.message ||
            tt("forgot.toast.error", "Gagal mereset password. Coba lagi.")
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const key = name as keyof FormState;
    const nextState = { ...formData, [key]: value } as FormState;
    setFormData(nextState);

    // live-validate only the field being edited (optional but nice UX)
    const msg = validateField(key, value, nextState);
    setErrors((prev) => ({ ...prev, [key]: msg || undefined }));
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const key = name as keyof FormState;
    const msg = validateField(key, value, formData);
    setErrors((prev) => ({ ...prev, [key]: msg || undefined }));
  };

  // helper component
  const FieldError = ({ id, message }: { id: string; message?: string }) =>
    message ? (
      <p id={id} className="mt-1 text-sm text-red-600">
        {message}
      </p>
    ) : null;

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50 p-6 overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-cyan-400/20 to-blue-400/20 rounded-full blur-3xl animate-pulse motion-reduce:animate-none" />
      <div
        className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse motion-reduce:animate-none"
        style={{ animationDelay: "1s" }}
      />
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-br from-teal-400/10 to-emerald-400/10 rounded-full blur-3xl animate-pulse motion-reduce:animate-none"
        style={{ animationDelay: "0.5s" }}
      />

      <div className="w-full max-w-md relative z-10 space-y-6">
        <div className="mb-1">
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

        <Card className="border-2 border-cyan-200/50 bg-white/80 backdrop-blur-xl shadow-2xl hover:shadow-cyan-200/50 transition-shadow duration-300">
          <CardHeader className="text-center pb-4 space-y-2">
            <div className="text-center space-y-4">
              <div className="mx-auto rounded-3xl flex items-center justify-center">
                <img
                  src={Logo}
                  alt={tt("forgot.logoAlt", "Logo")}
                  className="w-20 h-20 md:w-24 md:h-24 object-contain"
                />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <ShieldCheck className="w-6 h-6 text-cyan-500" />
              {tt("forgot.title", "Account Recovery")}
            </CardTitle>
          </CardHeader>

          {/* Disable native validation so we can show custom red errors */}
          <form noValidate onSubmit={handleSubmit}>
            <CardContent className="space-y-5">
              {/* Username */}
              <div className="space-y-2">
                <Label
                  htmlFor="username"
                  className={`text-sm font-bold  "text-slate-700`}
                >
                  {tt("forgot.fields.username.label", "Username")}
                </Label>
                <div className="relative group">
                  <User
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${
                      errors.username
                        ? "text-red-500"
                        : "text-cyan-400 group-focus-within:text-cyan-600"
                    }`}
                  />
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    placeholder={tt(
                      "forgot.fields.username.placeholder",
                      "Enter your username"
                    )}
                    value={formData.username}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`h-12 pl-11 bg-white/50 backdrop-blur-sm transition-all duration-300 rounded-xl font-medium border-2 focus:ring-4 ${
                      errors.username
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-cyan-200/50 focus:border-cyan-400 focus:ring-cyan-100"
                    }`}
                    disabled={isLoading}
                    autoComplete="username"
                    aria-invalid={!!errors.username}
                    aria-describedby={
                      errors.username ? "username-error" : undefined
                    }
                  />
                </div>
                <FieldError id="username-error" message={errors.username} />
              </div>

              {/* Staff ID */}
              <div className="space-y-2">
                <Label
                  htmlFor="id_petugas"
                  className={`text-sm font-bold text-slate-700`}
                >
                  {tt("forgot.fields.staffId.label", "Staff ID (ID Petugas)")}
                </Label>
                <div className="relative group">
                  <IdCard
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${
                      errors.id_petugas
                        ? "text-red-500"
                        : "text-blue-400 group-focus-within:text-blue-600"
                    }`}
                  />
                  <Input
                    id="id_petugas"
                    name="id_petugas"
                    type="text"
                    placeholder={tt(
                      "forgot.fields.staffId.placeholder",
                      "Enter your staff ID"
                    )}
                    value={formData.id_petugas}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`h-12 pl-11 bg-white/50 backdrop-blur-sm transition-all duration-300 rounded-xl font-medium border-2 focus:ring-4 ${
                      errors.id_petugas
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-blue-200/50 focus:border-blue-400 focus:ring-blue-100"
                    }`}
                    disabled={isLoading}
                    autoComplete="off"
                    aria-invalid={!!errors.id_petugas}
                    aria-describedby={
                      errors.id_petugas ? "id_petugas-error" : undefined
                    }
                  />
                </div>
                <FieldError id="id_petugas-error" message={errors.id_petugas} />
              </div>

              {/* New Password */}
              <div className="space-y-2">
                <Label
                  htmlFor="new_password"
                  className={`text-sm font-bold text-slate-700`}
                >
                  {tt("forgot.fields.newPassword.label", "New Password")}
                </Label>
                <div className="relative group">
                  <Lock
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${
                      errors.new_password
                        ? "text-red-500"
                        : "text-indigo-400 group-focus-within:text-indigo-600"
                    }`}
                  />
                  <Input
                    id="new_password"
                    name="new_password"
                    type={showPassword ? "text" : "password"}
                    placeholder={tt(
                      "forgot.fields.newPassword.placeholder",
                      "Enter your new password"
                    )}
                    value={formData.new_password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`h-12 pl-11 pr-11 bg-white/50 backdrop-blur-sm transition-all duration-300 rounded-xl font-medium border-2 focus:ring-4 ${
                      errors.new_password
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-indigo-200/50 focus:border-indigo-400 focus:ring-indigo-100"
                    }`}
                    disabled={isLoading}
                    autoComplete="new-password"
                    aria-invalid={!!errors.new_password}
                    aria-describedby={
                      errors.new_password ? "new_password-error" : undefined
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                      errors.new_password
                        ? "text-red-500"
                        : "text-indigo-400 hover:text-indigo-600"
                    }`}
                    disabled={isLoading}
                    aria-label={
                      showPassword
                        ? tt("forgot.a11y.hidePassword", "Hide password")
                        : tt("forgot.a11y.showPassword", "Show password")
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                <FieldError
                  id="new_password-error"
                  message={errors.new_password}
                />
              </div>

              {/* Confirm Password */}
              <div className="space-y-2">
                <Label htmlFor="confirm_password text-slate-700">
                  {tt(
                    "forgot.fields.confirmPassword.label",
                    "Confirm Password"
                  )}
                </Label>
                <div className="relative group">
                  <ShieldCheck
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${
                      errors.confirm_password
                        ? "text-red-500"
                        : "text-purple-400 group-focus-within:text-purple-600"
                    }`}
                  />
                  <Input
                    id="confirm_password"
                    name="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder={tt(
                      "forgot.fields.confirmPassword.placeholder",
                      "Confirm your new password"
                    )}
                    value={formData.confirm_password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`h-12 pl-11 pr-11 bg-white/50 backdrop-blur-sm transition-all duration-300 rounded-xl font-medium border-2 focus:ring-4 ${
                      errors.confirm_password
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-purple-200/50 focus:border-purple-400 focus:ring-purple-100"
                    }`}
                    disabled={isLoading}
                    autoComplete="new-password"
                    aria-invalid={!!errors.confirm_password}
                    aria-describedby={
                      errors.confirm_password
                        ? "confirm_password-error"
                        : undefined
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                      errors.confirm_password
                        ? "text-red-500"
                        : "text-purple-400 hover:text-purple-600"
                    }`}
                    disabled={isLoading}
                    aria-label={
                      showConfirmPassword
                        ? tt("forgot.a11y.hidePassword", "Hide password")
                        : tt("forgot.a11y.showPassword", "Show password")
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                <FieldError
                  id="confirm_password-error"
                  message={errors.confirm_password}
                />
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-4 pt-2">
              <Button
                type="submit"
                className="w-full h-13 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 hover:from-purple-600 hover:via-pink-600 hover:to-blue-600 text-white font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed flex items-center justify-center text-base"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {tt("forgot.buttons.submitting", "Resetting Password...")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5" />
                    {tt("forgot.buttons.submit", "Reset Password")}
                  </span>
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
