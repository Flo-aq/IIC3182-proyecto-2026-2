import type { Metadata } from "next";

import { Recientes } from "@/components/recientes/recientes";

export const metadata: Metadata = { title: "Reuniones recientes · WeMeet" };

export default function Page() {
  return <Recientes />;
}
