import { createFileRoute, Outlet } from '@tanstack/react-router';
import { CorpGuard, EmpresaSelector } from '@/components/corp/corp-guard';
export const Route=createFileRoute('/_authenticated/financeiro')({component:Layout});
function Layout(){return <CorpGuard interface="financeiro"><div className="mb-4 flex justify-end lg:hidden"><EmpresaSelector/></div><Outlet/></CorpGuard>;}
