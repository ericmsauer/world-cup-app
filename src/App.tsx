import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "./components/Layout";
import { BracketPage } from "./pages/BracketPage";
import { GroupStagePage } from "./pages/GroupStagePage";
import { UpcomingPage } from "./pages/UpcomingPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <GroupStagePage /> },
      { path: "bracket", element: <BracketPage /> },
      { path: "upcoming", element: <UpcomingPage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
