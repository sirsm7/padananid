import { Component } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
    };
    this.handleReset = this.handleReset.bind(this);
    this.handleReload = this.handleReload.bind(this);
  }

  static getDerivedStateFromError(error) {
    const message =
      error && typeof error.message === "string" && error.message.trim()
        ? error.message.trim()
        : "Ralat antaramuka yang tidak dijangka telah berlaku.";

    return {
      hasError: true,
      errorMessage: message,
    };
  }

  handleReset() {
    this.setState({
      hasError: false,
      errorMessage: "",
    });
  }

  handleReload() {
    window.location.reload();
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-canvas px-4 py-10 text-ink">
        <section
          role="alert"
          aria-live="assertive"
          className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface-elevated p-6 shadow-card-primary sm:p-8 motion-safe:animate-fade-in-up"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-critical-soft text-critical">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <h1 className="font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                Gangguan Antaramuka Dikesan
              </h1>
              <p className="text-sm leading-relaxed text-ink-muted">
                Maaf, bahagian aplikasi ini mengalami ralat semasa dipaparkan.
                Data fail tempatan anda tidak diubah di pelayan.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-critical/25 bg-card-tint-rose px-4 py-3 text-xs leading-relaxed text-critical-ink">
            <p className="font-semibold">Butiran ringkas</p>
            <p className="mt-1 break-words font-mono">
              {this.state.errorMessage}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center rounded-xl border border-border-strong bg-surface-structural px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-canvas"
            >
              Cuba Papar Semula
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent-primary px-4 py-2.5 text-sm font-semibold text-ink-on-accent transition hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Muat Semula Halaman
            </button>
          </div>
        </section>
      </div>
    );
  }
}
