import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  details: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', details: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erreur inattendue lors du chargement.',
      details: error?.stack || '',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('UnivPro ErrorBoundary:', error, info);
  }

  handleReload = () => {
    try {
      if ('caches' in window) {
        caches.keys().then((keys) => {
          keys.forEach((k) => caches.delete(k).catch(() => {}));
        });
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister().catch(() => {}));
        });
      }
    } catch {
      // Ignore cleanup errors
    }
    window.location.reload();
  };

  handleResetLocalData = () => {
    try {
      localStorage.removeItem('univpro_scolapro_congo_v3');
    } catch {
      // Ignore storage errors
    }
    this.handleReload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#05070B] p-4 text-slate-100">
          <div className="w-full max-w-md rounded-3xl border-2 border-[#FFD700]/60 bg-[#081226] p-6 text-center shadow-2xl">
            <h1 className="text-[22px] font-extrabold text-[#FFD700]">
              UnivPro — ScolaPro Congo
            </h1>
            <p className="mt-3 text-[16px] font-bold text-red-300">
              Une erreur a bloqué l’affichage de l’application :
            </p>
            <div className="mt-3 rounded-xl border border-red-400/40 bg-[#05070B] p-3 text-left text-[14px] break-words text-red-200">
              {this.state.message}
            </div>
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full rounded-xl bg-[#FFD700] py-3.5 text-[17px] font-extrabold text-[#05070B] hover:bg-[#FFE44D]"
              >
                Recharger l’application
              </button>
              <button
                type="button"
                onClick={this.handleResetLocalData}
                className="w-full rounded-xl border border-[#FFD700]/45 bg-[#05070B] py-3 text-[16px] font-bold text-[#FFD700] hover:bg-[#11192A]"
              >
                Réinitialiser le cache local et recharger
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
