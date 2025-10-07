import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  UserPlus,
  History,
  Sparkles,
  ArrowRight,
  LogOut,
  Check,
  Globe,
  User,
} from "lucide-react";
import { useNavigate } from "react-router";
import Cookies from "js-cookie";
import Logo from "@/assets/logo.png";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuGroup,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import i18n from "@/i18n";
import { useState } from "react";

function getAuthData() {
  try {
    const raw = Cookies.get("auth_data");
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function initialsFromName(name: string) {
  if (!name) return "U";
  const trimmed = name.trim();
  const trailingNum = trimmed.match(/\d+$/)?.[0];
  const firstAlpha = (trimmed.match(/[A-Za-z]/) || [""])[0].toUpperCase();

  if (firstAlpha && trailingNum) return `${firstAlpha}${trailingNum}`;

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (words[0]?.[0] || "U").toUpperCase();
}

const VisitorSelectionPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const ImageBaseUrl = import.meta.env.VITE_API_BASE_IMAGE;

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const handleNavigate = (path: string) => {
    navigate(path);
  };

  const handleLogout = () => {
    Cookies.remove("auth_data");
    navigate("/");
  };

  const auth = getAuthData();
  const user = auth?.user || null;
  const resident = user?.resident || null;

  const displayName =
    resident?.full_name || user?.full_name || t("common.guest");
  const username = resident?.username || user?.username || "user";
  const avatarText = initialsFromName(displayName);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50 p-6 overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-cyan-400/20 to-blue-400/20 rounded-full blur-3xl animate-pulse" />
      <div
        className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"
        style={{ animationDelay: "1s" }}
      />
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-br from-teal-400/10 to-emerald-400/10 rounded-full blur-3xl animate-pulse"
        style={{ animationDelay: "0.5s" }}
      />

      <div className="w-full max-w-5xl space-y-8 relative z-10">
        <div className="flex items-center justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="group relative flex items-center gap-3 rounded-2xl border border-white/60 bg-white/70 backdrop-blur px-3 py-2 sm:px-4 shadow-sm hover:shadow-lg transition-all focus:outline-none"
              >
                <span className="pointer-events-none absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 opacity-60 blur-sm transition duration-300 group-hover:opacity-100 group-hover:blur" />
                <div className="relative hidden sm:flex flex-col items-end leading-tight">
                  <span className="text-sm font-semibold text-slate-800">
                    {displayName}
                  </span>
                  <span className="text-xs text-slate-500">{username}</span>
                </div>
                <Avatar className="relative h-10 w-10 ring-2 ring-white/80 shadow-md">
                  <AvatarImage
                    src={resident?.image ? ImageBaseUrl + resident.image : ""}
                    alt={displayName}
                  />
                  <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-indigo-600 text-white font-bold">
                    {avatarText}
                  </AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={10}
              className="w-[min(92vw,18rem)] p-0 overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 backdrop-blur-xl shadow-2xl"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500" />
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white grid place-items-center font-bold shadow">
                  {avatarText}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {displayName}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {username}
                  </div>
                </div>
              </div>

              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className="gap-2 py-4"
                  onSelect={() => handleNavigate("/profile")}
                >
                  <User className="h-4 w-4" />
                  {t("common.profile", { defaultValue: "Profile" })}
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuItem
                className="gap-2 sm:hidden"
                onSelect={() => setLangOpen(true)}
              >
                <Globe className="h-4 w-4" />
                {t("common.language", { defaultValue: "Language" })}
              </DropdownMenuItem>

              <div className="hidden sm:block">
                <DropdownMenuGroup>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="gap-2">
                      <Globe className="h-4 w-4" />
                      {t("common.language", { defaultValue: "Language" })}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuPortal>
                      <DropdownMenuSubContent
                        className="rounded-xl w-56 max-w-[80vw]"
                        sideOffset={8}
                        alignOffset={-4}
                      >
                        <DropdownMenuItem
                          onClick={() => i18n.changeLanguage("en")}
                          className="gap-2"
                        >
                          <span className="text-sm">English</span>
                          {i18n.language === "en" && (
                            <Check className="ml-auto h-4 w-4" />
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => i18n.changeLanguage("id")}
                          className="gap-2"
                        >
                          <span className="text-sm">Indonesia</span>
                          {i18n.language === "id" && (
                            <Check className="ml-auto h-4 w-4" />
                          )}
                        </DropdownMenuItem>
                      </DropdownMenuSubContent>
                    </DropdownMenuPortal>
                  </DropdownMenuSub>
                </DropdownMenuGroup>
              </div>

              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600 focus:text-red-600 py-4"
                onSelect={(e) => {
                  e.preventDefault();
                  setLogoutOpen(true);
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                {t("common.logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog open={langOpen} onOpenChange={setLangOpen}>
            <DialogContent className="rounded-2xl max-w-sm w-[92vw]">
              <DialogHeader>
                <DialogTitle>
                  {t("common.language", { defaultValue: "Language" })}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    i18n.changeLanguage("en");
                    setLangOpen(false);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left text-sm flex items-center gap-2"
                >
                  <span>English</span>
                  {i18n.language === "en" && (
                    <Check className="ml-auto h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    i18n.changeLanguage("id");
                    setLangOpen(false);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left text-sm flex items-center gap-2"
                >
                  <span>Indonesia</span>
                  {i18n.language === "id" && (
                    <Check className="ml-auto h-4 w-4" />
                  )}
                </button>
              </div>
            </DialogContent>
          </Dialog>

          <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
            <AlertDialogContent className="rounded-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t("visitorSelection.logoutConfirm.title")}
                </AlertDialogTitle>
              </AlertDialogHeader>
              <p className="text-sm text-muted-foreground">
                {t("visitorSelection.logoutConfirm.body")}
              </p>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-xl">
                  {t("common.cancel")}
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleLogout}
                  className="rounded-xl bg-gradient-to-r from-rose-500 to-red-500 hover:from-rose-600 hover:to-red-600"
                >
                  {t("common.logout")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        <div className="text-center space-y-6">
          <div className="mx-auto w-fit rounded-3xl flex items-center justify-center p-4 bg-white/50 backdrop-blur-sm shadow-xl border border-cyan-200/30 hover:scale-105 transition-transform duration-300">
            <img
              src={Logo}
              alt={`${t("title")} Logo`}
              width={128}
              height={128}
              className="drop-shadow-2xl"
              loading="eager"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-500 animate-pulse" />
              <h1 className="text-4xl md:text-5xl font-black bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent tracking-tight">
                {t("visitorSelection.header")}
              </h1>
              <Sparkles
                className="w-5 h-5 text-indigo-500 animate-pulse"
                style={{ animationDelay: "0.5s" }}
              />
            </div>
            <p className="text-slate-600 text-lg font-medium">
              {t("visitorSelection.subtitle")}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          <Card className="group border-2 border-cyan-200/50 bg-white/80 backdrop-blur-xl shadow-2xl hover:shadow-cyan-300/50 hover:scale-105 hover:border-cyan-400/70 transition-all duration-300 cursor-pointer overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <CardHeader className="text-center pb-4 space-y-4 relative">
              <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-lg group-hover:shadow-cyan-500/50 group-hover:scale-110 transition-all duration-300">
                <UserPlus className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
                {t("visitorSelection.cards.register.title")}
              </CardTitle>
              <CardDescription className="text-slate-600 text-base font-medium leading-relaxed">
                {t("visitorSelection.cards.register.desc")}
              </CardDescription>
            </CardHeader>
            <CardContent className="relative">
              <Button
                onClick={() => handleNavigate("/visitor-registration")}
                className="w-full h-14 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold shadow-xl hover:shadow-2xl transition-all duration-300 text-base group/btn"
              >
                <span className="flex items-center justify-center gap-2">
                  {t("visitorSelection.actions.getStarted")}
                  <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform duration-300" />
                </span>
              </Button>
            </CardContent>
          </Card>
          <Card className="group border-2 border-indigo-200/50 bg-white/80 backdrop-blur-xl shadow-2xl hover:shadow-indigo-300/50 hover:scale-105 hover:border-indigo-400/70 transition-all duration-300 cursor-pointer overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <CardHeader className="text-center pb-4 space-y-4 relative">
              <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg group-hover:shadow-indigo-500/50 group-hover:scale-110 transition-all duration-300">
                <History className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                {t("visitorSelection.cards.history.title")}
              </CardTitle>
              <CardDescription className="text-slate-600 text-base font-medium leading-relaxed">
                {t("visitorSelection.cards.history.desc")}
              </CardDescription>
            </CardHeader>
            <CardContent className="relative">
              <Button
                onClick={() => handleNavigate("/visitor-history")}
                className="w-full h-14 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold shadow-xl hover:shadow-2xl transition-all duration-300 text-base group/btn"
              >
                <span className="flex items-center justify-center gap-2">
                  {t("visitorSelection.actions.viewHistory")}
                  <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform duration-300" />
                </span>
              </Button>
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-sm font-semibold bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
          {t("visitorSelection.footer")}
        </p>
      </div>
    </div>
  );
};

export default VisitorSelectionPage;
