import * as React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { buttonClass, panelClass } from "./controls";
import "./styles.css";

class CrashMessage extends React.Component<{ children: React.ReactNode }, { crashed: boolean }> {
  override state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  override render() {
    if (!this.state.crashed) {
      return this.props.children;
    }
    return (
      <div className={`${panelClass} mx-auto mt-16 max-w-lg p-6`} role="alert">
        <h1 className="m-0 text-xl font-bold text-slate-900">The editor stopped working</h1>
        <p className="my-3 text-slate-700">
          Changes since your last save are lost. Reload the page to continue from the draft saved in
          this browser.
        </p>
        <button className={buttonClass} onClick={() => window.location.reload()} type="button">
          Reload the page
        </button>
      </div>
    );
  }
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <CrashMessage>
      <App />
    </CrashMessage>
  </React.StrictMode>,
);
