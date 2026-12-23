import { createFileRoute } from "@tanstack/react-router";
import { VfasEmbedFrame } from "@/components/vfas/vfas-embed-frame";

export const Route = createFileRoute("/_authenticated/vfas")({
  component: () => <VfasEmbedFrame />,
});
