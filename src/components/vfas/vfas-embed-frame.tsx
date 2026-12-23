import { useEffect, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";

const PATH_TO_VFAS_ROUTE: Record<string, string> = {
  "/vfas": "dashboard",
  "/vfas/": "dashboard",
  "/vfas/enfermarias": "wards",
  "/vfas/catalogo": "catalog",
  "/vfas/listas": "ward_lists",
  "/vfas/estoque": "stock_general",
  "/vfas/auditoria-fisica": "physical_audit",
  "/vfas/equipe": "technicians",
  "/vfas/movimentacoes": "movements",
  "/vfas/alertas": "alerts",
  "/vfas/reposicoes": "replenishments",
  "/vfas/relatorios": "reports",
  "/vfas/configuracoes": "settings",
};

const VFAS_ROUTE_TO_PATH: Record<string, string> = {
  dashboard: "/vfas",
  wards: "/vfas/enfermarias",
  catalog: "/vfas/catalogo",
  ward_lists: "/vfas/listas",
  stock_general: "/vfas/estoque",
  physical_audit: "/vfas/auditoria-fisica",
  technicians: "/vfas/equipe",
  movements: "/vfas/movimentacoes",
  alerts: "/vfas/alertas",
  replenishments: "/vfas/reposicoes",
  reports: "/vfas/relatorios",
  settings: "/vfas/configuracoes",
};

export function VfasEmbedFrame() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  const targetVfasRoute = PATH_TO_VFAS_ROUTE[pathname] || "dashboard";
  const initialSrcRef = useRef(
    `/vfas-embed/?embed=1&route=${encodeURIComponent(targetVfasRoute)}`,
  );

  // Envia mudança de rota instantaneamente ao motor VFAS sem recarregar o iframe
  useEffect(() => {
    if (!loaded || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: "VFAS_SET_ROUTE", route: targetVfasRoute },
      window.location.origin,
    );
  }, [targetVfasRoute, loaded]);

  // Sincroniza a barra lateral do ADS CONTROL quando o usuário clica em links internos do VFAS
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== window.location.origin) return;
      if (ev.data?.type === "VFAS_ROUTE_CHANGED" && typeof ev.data.route === "string") {
        const destPath = VFAS_ROUTE_TO_PATH[ev.data.route];
        if (destPath && destPath !== pathname) {
          void navigate({ to: destPath as never, replace: true });
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [navigate, pathname]);

  return (
    <div className="relative w-full">
      {!loaded && (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-slate-500">
          Carregando VFAS Control em tempo real…
        </div>
      )}
      <iframe
        ref={iframeRef}
        src={initialSrcRef.current}
        title="VFAS Control · Integrado ao ADS CONTROL"
        onLoad={() => {
          setLoaded(true);
          if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage(
              { type: "VFAS_SET_ROUTE", route: targetVfasRoute },
              window.location.origin,
            );
          }
        }}
        className={`w-full border-0 bg-transparent transition-opacity duration-200 ${
          loaded ? "opacity-100" : "opacity-0 h-0"
        }`}
        style={{ height: loaded ? "calc(100vh - 108px)" : 0, minHeight: loaded ? 760 : 0 }}
      />
    </div>
  );
}
