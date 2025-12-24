import React from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
} from "react-router-dom";
import "./App.css";
import 'bootstrap/dist/css/bootstrap.min.css';
import Navbar from "./components/Navbar";
import video from "./assets/video3.mp4";
import Home from "./routes/Home";

const AppLayout = () => (
  <div className="background">
    <video
      className="background-video"
      width="100%"
      height="auto"
      autoPlay
      muted
      loop
      controls
    >
      <source src={video} type="video/mp4" />
      Your browser does not support the video tag.
    </video>
    <Navbar />
    <Outlet />
  </div>
);

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        path: "/",
        element: <Home />
      }
    ]
  },
]);

createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />
);