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
import { User, Lock, LogIn, EyeOff, Eye } from "lucide-react";
import Logo from "../../assets/logo.png";
import { useTranslation } from "react-i18next";
import "flag-icons/css/flag-icons.min.css";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { ApiLogin } from "@/services/auth";
import Cookies from "js-cookie";

export default function HomePage() {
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
        navigate("/guest-form");
      } else {
        throw new Error(response.message || t("loginForm.error"));
      }
      // await new Promise((resolve) => setTimeout(resolve, 1500));
      // if (username != "sec-001" && password != "rs1bsd01") {
      //   throw new Error("Invalid username or password.");
      // }
      // navigate("/guest-form");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("loginForm.error"));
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
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 p-6">
      <div className="absolute top-4 right-6 z-50">
        <button
          onClick={() => setShowLangMenu(!showLangMenu)}
          className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg shadow hover:bg-slate-100 transition"
        >
          <span
            className={`fi fi-${i18n.language === "en" ? "us" : "id"}`}
          ></span>
          <span className="text-sm font-medium text-slate-700">
            {i18n.language === "en" ? "English" : "Indonesia"}
          </span>
        </button>

        {showLangMenu && (
          <div className="absolute right-0 mt-2 w-36 bg-white rounded-lg shadow-lg border border-slate-200 overflow-hidden">
            <button
              onClick={() => changeLang("en")}
              className="flex items-center gap-2 w-full px-4 py-2 hover:bg-slate-100 text-left"
            >
              <span className="fi fi-us"></span> English
            </button>
            <button
              onClick={() => changeLang("id")}
              className="flex items-center gap-2 w-full px-4 py-2 hover:bg-slate-100 text-left"
            >
              <span className="fi fi-id"></span> Indonesia
            </button>
          </div>
        )}
      </div>

      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-4">
          <div className="mx-auto rounded-2xl flex items-center justify-center">
            <img
              src={Logo}
              alt="Residence One BSD Logo"
              className="w-34 h-34 drop-shadow-md"
            />
          </div>

          <div className="space-y-2">
            <Badge variant="secondary" className="text-xs font-medium">
              {t("system")}
            </Badge>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              {t("title")}
            </h1>
          </div>
        </div>

        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-xl text-foreground flex items-center justify-center gap-2">
              <LogIn className="w-5 h-5" />
              {t("loginForm.title")}
            </CardTitle>
            <CardDescription className="text-muted-foreground text-[0.8rem]">
              {t("loginForm.subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div className="space-y-2">
                <label
                  htmlFor="username"
                  className="text-sm font-medium text-foreground"
                >
                  {t("loginForm.username")}
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="username"
                    placeholder={t("loginForm.usernamePlaceholder")}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="h-11 pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-medium text-foreground"
                >
                  {t("loginForm.password")}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("loginForm.passwordPlaceholder")}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 pl-10"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    onMouseDown={(e) => e.preventDefault()}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {/* <p className="text-xs text-muted-foreground">
                  {t("loginForm.passwordHint")}
                </p> */}
              </div>

              {formError ? (
                <p
                  className="text-sm text-destructive"
                  role="alert"
                  aria-live="polite"
                >
                  {formError}
                </p>
              ) : null}

              <div className="grid grid-cols-1">
                <Button
                  type="submit"
                  disabled={!isValid || isSubmitting}
                  className="h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md hover:shadow-lg transition hover:cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      {t("loginForm.loading")}
                    </span>
                  ) : (
                    t("loginForm.submit")
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
