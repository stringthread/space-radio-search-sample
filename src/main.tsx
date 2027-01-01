import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./view/common/App";
import "./view/common/style.css";
import "./view/reception/radar/style.css";
import "./view/components/app-status/style.css";
import "./view/reception/antenna/style.css";
import "./view/discovery/components/style.css";
import "./view/frequency/components/style.css";
import "./view/components/controls/style.css";
import "./view/components/onboarding/style.css";
import "./view/components/notification/style.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode><App /></StrictMode>
);
