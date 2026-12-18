import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { Layout } from "./UI/Layout";
import { Root } from "Root/Root";
import { AppErrorBoundary } from "UI/AppErrorBoundary";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <Layout>
        <Root />
      </Layout>
    </AppErrorBoundary>
  </React.StrictMode>
);
