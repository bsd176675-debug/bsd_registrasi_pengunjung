import { lazy, Suspense } from "react";
import { useRoutes } from "react-router-dom";
import { RequireAuth, PublicOnly } from "./route-guards";
import { FourSquare } from "react-loading-indicators";
import VisitorSelectionPage from "@/Pages/visition-selection/VisitorSelection";
import RegistrationForm from "@/Pages/Auth/Register";
import ForgotPasswordForm from "@/Pages/Auth/ForgotPassword";
import PetugasProfilePage from "@/Pages/Profile/ProfilePage";
import VisitorsList from "@/Pages/VisitorLog/VisitorLog";

const HomePage = lazy(() => import("../Pages/HomePage/HomePage"));
const GuestRegistrationForm = lazy(
  () => import("../Pages/Guest/GuestRegistrationForm")
);

function RoutesElement() {
  const element = useRoutes([
    {
      element: <PublicOnly />,
      children: [{ path: "/", element: <HomePage /> }],
    },
    {
      element: <PublicOnly />,
      children: [{ path: "/register", element: <RegistrationForm /> }],
    },
    {
      element: <PublicOnly />,
      children: [{ path: "/forgot-password", element: <ForgotPasswordForm /> }],
    },
    {
      element: <RequireAuth />,
      children: [
        { path: "/visitor-portal", element: <VisitorSelectionPage /> },
      ],
    },
    {
      element: <RequireAuth />,
      children: [
        { path: "/visitor-registration", element: <GuestRegistrationForm /> },
      ],
    },
    {
      element: <RequireAuth />,
      children: [{ path: "/profile", element: <PetugasProfilePage /> }],
    },
    {
      element: <RequireAuth />,
      children: [{ path: "/visitor-history", element: <VisitorsList /> }],
    },
  ]);

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen">
          <FourSquare color="#499ee0" size="medium" text="" textColor="" />
        </div>
      }
    >
      {element}
    </Suspense>
  );
}

export default RoutesElement;
