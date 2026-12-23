import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRoute,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Toaster } from "sonner";
import { BrandLogo } from "@/components/brand";
import { subscribeRealtimeUpdates } from "@/integrations/supabase/client";
import { AuthProvider } from "@/lib/auth-store";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function NotFoundComponent() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex justify-center">
          <BrandLogo variant="light" size="md" showTagline />
        </div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">Erro 404</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy">Página não encontrada</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          O endereço acessado não existe neste módulo Financeiro.
        </p>
        <div className="mt-6">
          <Link
            to="/financeiro"
            className="inline-flex items-center justify-center rounded-lg bg-navy px-5 py-2.5 text-sm font-medium text-navy-foreground shadow-sm hover:bg-navy/90"
          >
            Ir para o Financeiro
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex justify-center">
          <BrandLogo variant="light" size="md" />
        </div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-destructive">Erro</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy">Algo inesperado aconteceu</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : String(error)}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-navy-foreground hover:bg-navy/90"
          >
            Tentar novamente
          </button>
          <Link
            to="/financeiro"
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-navy hover:bg-secondary"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootLayout() {
  useEffect(() => {
    return subscribeRealtimeUpdates(() => {
      void queryClient.invalidateQueries({ queryKey: ["financeiro"] });
      void queryClient.invalidateQueries({ queryKey: ["fin-sidebar-badges"] });
      void queryClient.invalidateQueries({ queryKey: ["fin-comercial"] });
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Outlet />
        <Toaster position="top-right" richColors closeButton />
      </AuthProvider>
    </QueryClientProvider>
  );
}
