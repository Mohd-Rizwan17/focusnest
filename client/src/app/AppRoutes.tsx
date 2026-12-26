import { createBrowserRouter, RouterProvider } from "react-router-dom";
import GuestRoute from "../features/auth/GuestRoute";
import ProtectedRoute from "../features/auth/ProtectedRoute";
import MainLayout from "../layouts/MainLayout";
import Dashboard from "../pages/Dashboard";
import ForgotPassword from "../pages/ForgotPassword";
import Home from "../pages/Home";
import JoinRoom from "../pages/JoinRoom";
import Login from "../pages/Login";
import NotFound from "../pages/NotFound";
import Onboarding from "../pages/Onboarding";
import Room from "../pages/Room";
import Rooms from "../pages/Rooms";
import Signup from "../pages/Signup";

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      {
        element: <GuestRoute />,
        children: [
          { path: "login", element: <Login /> },
          { path: "signup", element: <Signup /> },
          { path: "forgot-password", element: <ForgotPassword /> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "onboarding", element: <Onboarding /> },
          { path: "dashboard", element: <Dashboard /> },
          { path: "rooms", element: <Rooms /> },
          { path: "rooms/:roomId", element: <Room /> },
          { path: "join/:code", element: <JoinRoom /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function AppRoutes() {
  return <RouterProvider router={router} />;
}
