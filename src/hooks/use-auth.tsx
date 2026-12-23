import { canAccessModule, canWriteModule, hasOperationalRole, type ModuleKey } from "@/lib/rbac";

type LocalAuthUser = {
  id: string;
  email?: string;
  app_metadata: Record<string, unknown>;
  user_metadata: Record<string, unknown>;
  aud: string;
  created_at: string;
};

export const MOCK_USER_ID = "00000000-0000-4000-8000-000000000001";

const MOCK_USER: LocalAuthUser = {
  id: MOCK_USER_ID,
  email: "financeiro@adscontrol.local",
  app_metadata: { provider: "local" },
  user_metadata: { full_name: "Administrador Financeiro" },
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00.000Z",
};

const MOCK_ROLES = ["admin", "gestor"];

export function useAuth() {
  const hasRole = (r: string) => MOCK_ROLES.includes(r);
  const hasAnyRole = (rs: string[]) => rs.some((r) => MOCK_ROLES.includes(r));
  const canAccess = (m: ModuleKey) => canAccessModule(m, MOCK_ROLES);
  const canWrite = (m: ModuleKey) => canWriteModule(m, MOCK_ROLES);
  const hasOperational = hasOperationalRole(MOCK_ROLES);

  return {
    user: MOCK_USER,
    loading: false,
    rolesLoading: false,
    roles: MOCK_ROLES,
    hasRole,
    hasAnyRole,
    canAccess,
    canWrite,
    hasOperational,
    canEdit: true,
    canDelete: true,
  };
}
