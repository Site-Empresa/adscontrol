import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";

export type OpcaoBuscaSelect = {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  searchText?: string;
};

type CampoBuscaSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: OpcaoBuscaSelect[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  allowClear?: boolean;
};

function norm(v: string) {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function CampoBuscaSelect({
  value,
  onChange,
  options,
  placeholder = "Selecionar...",
  searchPlaceholder = "Digite para buscar...",
  emptyText = "Nenhum resultado encontrado.",
  disabled = false,
  className = "",
  allowClear = true,
}: CampoBuscaSelectProps) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    acima: boolean;
    maxListHeight: number;
  }>({
    top: 0,
    left: 0,
    width: 280,
    acima: false,
    maxListHeight: 240,
  });
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selecionada = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value],
  );

  const filtradas = useMemo(() => {
    const q = norm(busca);
    const ordenadas = [...options].sort((a, b) =>
      a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }),
    );
    if (!q) return ordenadas;
    const termos = q.split(/\s+/).filter(Boolean);
    return ordenadas
      .filter((o) => {
        const alvo = norm(`${o.label} ${o.sublabel || ""} ${o.badge || ""} ${o.searchText || ""}`);
        return termos.every((t) => alvo.includes(t));
      })
      .sort((a, b) => {
        const aStarts = norm(a.label).startsWith(q) ? 0 : 1;
        const bStarts = norm(b.label).startsWith(q) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
        return a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" });
      });
  }, [options, busca]);

  const atualizarPosicao = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margem = 12;
    const espacoAbaixo = Math.max(0, window.innerHeight - rect.bottom - margem);
    const espacoAcima = Math.max(0, rect.top - margem);
    const acima = espacoAbaixo < 210 && espacoAcima > espacoAbaixo;
    const espacoDisponivel = acima ? espacoAcima : espacoAbaixo;
    const maxListHeight = Math.max(110, Math.min(260, espacoDisponivel - 58));
    const width = Math.max(rect.width, 280);
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    setCoords({
      top: acima ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(rect.left, maxLeft),
      width,
      acima,
      maxListHeight,
    });
  };

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [busca, aberto]);

  useEffect(() => {
    if (!aberto) return;
    atualizarPosicao();
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setAberto(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    const onScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      atualizarPosicao();
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [aberto]);

  const selecionar = (val: string) => {
    onChange(val);
    setAberto(false);
    setBusca("");
  };

  const visiveis = filtradas.slice(0, 120);

  return (
    <div ref={triggerRef} className={`relative ${className}`}>
      <div
        role="combobox"
        aria-expanded={aberto}
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled) setAberto((v) => !v);
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setAberto((v) => !v);
          }
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-left text-xs transition ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
            : aberto
              ? "cursor-pointer border-[#C8A96A] ring-2 ring-[#C8A96A]/20"
              : "cursor-pointer border-slate-200 hover:border-slate-300"
        }`}
      >
        <span className={`truncate ${selecionada ? "font-medium text-[#0F2747]" : "text-slate-400"}`}>
          {selecionada ? selecionada.label : placeholder}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {allowClear && selecionada && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              aria-label="Limpar seleção"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${aberto ? "rotate-180" : ""}`}
          />
        </div>
      </div>

      {aberto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.acima ? "translateY(-100%)" : undefined,
              zIndex: 9999,
            }}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="border-b border-slate-100 bg-slate-50/90 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && visiveis.length > 0) {
                      e.preventDefault();
                      selecionar(visiveis[0].value);
                    }
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A]"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div
              ref={listRef}
              style={{ maxHeight: coords.maxListHeight }}
              className="overflow-y-auto py-1"
            >
              {visiveis.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-slate-400">{emptyText}</div>
              ) : (
                visiveis.map((opt) => {
                  const ativo = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => selecionar(opt.value)}
                      className={`flex w-full items-start justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                        ativo
                          ? "bg-[#FAF3E0] font-semibold text-[#0F2747]"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-[#0F2747]">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="truncate text-[10.5px] text-slate-500">{opt.sublabel}</div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {opt.badge && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {opt.badge}
                          </span>
                        )}
                        {ativo && <Check className="h-3.5 w-3.5 text-[#B8924A]" />}
                      </div>
                    </button>
                  );
                })
              )}
              {filtradas.length > visiveis.length && (
                <div className="border-t border-slate-100 px-3 py-1.5 text-center text-[10.5px] text-slate-400">
                  Mostrando {visiveis.length} de {filtradas.length} — digite mais letras para refinar
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
