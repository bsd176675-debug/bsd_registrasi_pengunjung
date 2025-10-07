import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Lock, LogIn, EyeOff, Eye, Sparkles } from "lucide-react";
import Logo from "@/assets/logo.png";
import { useTranslation } from "react-i18next";
import "flag-icons/css/flag-icons.min.css";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { ApiLogin } from "@/services/auth";
import Cookies from "js-cookie";
import axios from "axios";

const HomePage = () => {
  const [showLangMenu, setShowLangMenu] = useState(false);
  const { t, i18n } = useTranslation();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isValid = username.trim().length > 0 && password.length >= 6;
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isValid) {
      setFormError(t("loginForm.errorInvalid"));
      return;
    }

    try {
      setIsSubmitting(true);
      const { data: response } = await ApiLogin({
        username: username.trim(),
        password: password,
      });

      if ([200, 201].includes(response.status)) {
        toast.success(t("loginForm.success"));
        Cookies.set(
          "auth_data",
          JSON.stringify({
            token: response?.records?.token,
            user: response?.records?.data,
            expired_at: response?.records?.expired_at,
          }),
          { expires: 1 / 24 }
        );
        navigate("/visitor-portal");
      } else {
        throw new Error(response.message || t("loginForm.error"));
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.message || t("loginForm.error"));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const changeLang = (lang: "en" | "id") => {
    i18n.changeLanguage(lang);
    localStorage.setItem("lang", lang);
    setShowLangMenu(false);
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50 p-6 overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-cyan-400/20 to-blue-400/20 rounded-full blur-3xl animate-pulse" />
      <div
        className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"
        style={{ animationDelay: "1s" }}
      />
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-br from-teal-400/10 to-emerald-400/10 rounded-full blur-3xl animate-pulse"
        style={{ animationDelay: "0.5s" }}
      />

      <div className="absolute top-4 right-6 z-50">
        <button
          onClick={() => setShowLangMenu(!showLangMenu)}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/80 backdrop-blur-md rounded-xl shadow-lg hover:shadow-xl hover:bg-white transition-all duration-300 border border-cyan-200/50"
        >
          <span
            className={`fi fi-${i18n.language === "en" ? "us" : "id"} text-lg`}
          ></span>
          <span className="text-sm font-semibold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
            {i18n.language === "en" ? "English" : "Indonesia"}
          </span>
        </button>

        {showLangMenu && (
          <div className="absolute right-0 mt-2 w-40 bg-white/90 backdrop-blur-lg rounded-xl shadow-2xl border border-cyan-200/50 overflow-hidden">
            <button
              onClick={() => changeLang("en")}
              className="flex items-center gap-3 w-full px-4 py-3 hover:bg-gradient-to-r hover:from-cyan-50 hover:to-blue-50 text-left transition-all duration-200"
            >
              <span className="fi fi-us text-lg"></span>
              <span className="font-medium text-slate-700">English</span>
            </button>
            <button
              onClick={() => changeLang("id")}
              className="flex items-center gap-3 w-full px-4 py-3 hover:bg-gradient-to-r hover:from-cyan-50 hover:to-blue-50 text-left transition-all duration-200"
            >
              <span className="fi fi-id text-lg"></span>
              <span className="font-medium text-slate-700">Indonesia</span>
            </button>
          </div>
        )}
      </div>

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="text-center space-y-5">
          <div className="mx-auto rounded-3xl flex items-center justify-center p-4">
            <img
              src={Logo}
              alt="Residence One BSD Logo"
              className="w-32 h-32 drop-shadow-2xl"
            />
          </div>

          <div className="space-y-3">
            <Badge
              variant="secondary"
              className="text-xs font-bold px-4 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-500 text-white border-0 shadow-lg hover:shadow-xl transition-shadow duration-300"
            >
              <Sparkles className="w-3 h-3 mr-1 inline" />
              {t("system")}
            </Badge>
            <h1 className="text-4xl font-black bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent tracking-tight">
              {t("title")}
            </h1>
          </div>
        </div>

        <Card className="border-2 border-cyan-200/50 bg-white/80 backdrop-blur-xl shadow-2xl hover:shadow-cyan-200/50 transition-shadow duration-300">
          <CardHeader className="text-center pb-4 space-y-2">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent flex items-center justify-center gap-2">
              <LogIn className="w-6 h-6 text-cyan-500" />
              {t("loginForm.title")}
            </CardTitle>
            <CardDescription className="text-slate-600 text-sm font-medium">
              {t("loginForm.subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="username"
                  className="text-sm font-bold text-slate-700"
                >
                  {t("loginForm.username")}
                </label>
                <div className="relative group">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-400 group-focus-within:text-cyan-600 transition-colors" />
                  <Input
                    id="username"
                    placeholder={t("loginForm.usernamePlaceholder")}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="h-12 pl-11 border-2 border-cyan-200/50 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 bg-white/50 backdrop-blur-sm transition-all duration-300 rounded-xl font-medium"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-bold text-slate-700"
                >
                  {t("loginForm.password")}
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400 group-focus-within:text-blue-600 transition-colors" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("loginForm.passwordPlaceholder")}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && isValid && !isSubmitting) {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        handleLogin(e as any);
                      }
                    }}
                    className="h-12 pl-11 pr-11 border-2 border-blue-200/50 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 bg-white/50 backdrop-blur-sm transition-all duration-300 rounded-xl font-medium"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    onMouseDown={(e) => e.preventDefault()}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-400 hover:text-blue-600 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
              <div className="text-sm text-right text-blue-600">
                <Link to="/forgot-password">
                  {t("loginForm.forgotPassword")}
                </Link>
              </div>
              {formError ? (
                <div
                  className="p-3 bg-red-50 border-2 border-red-200 rounded-xl"
                  role="alert"
                  aria-live="polite"
                >
                  <p className="text-sm text-red-600 font-semibold">
                    {formError}
                  </p>
                </div>
              ) : null}
              <div className="grid grid-cols-1 pt-2">
                <Button
                  onClick={handleLogin}
                  disabled={!isValid || isSubmitting}
                  className="h-13 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 hover:from-purple-600 hover:via-pink-600 hover:to-blue-600 text-white font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed flex items-center justify-center text-base"
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                      {t("loginForm.loading")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <LogIn className="w-5 h-5" />
                      {t("loginForm.submit")}
                    </span>
                  )}
                </Button>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
                  <span className="text-xs text-slate-500">
                    {t("loginForm.or")}
                  </span>
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
                </div>

                <div className="grid gap-3">
                  <Link to="/register" className="w-full">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full h-12 rounded-xl border-2 border-cyan-200/60 hover:bg-cyan-50/60"
                    >
                      {t("loginForm.createAccountCta")}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <p className="text-center text-sm font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          {t("footer_text")}
        </p>
      </div>
    </div>
  );
};

export default HomePage;
