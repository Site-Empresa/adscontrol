export type ModuleKey = string;

export function canAccessModule(_module: ModuleKey, _roles: string[]): boolean {
  return true;
}

export function canWriteModule(_module: ModuleKey, _roles: string[]): boolean {
  return true;
}

export function hasOperationalRole(_roles: string[]): boolean {
  return true;
}

export function canAccessRoute(_path: string, _roles: string[]): boolean {
  return true;
}
