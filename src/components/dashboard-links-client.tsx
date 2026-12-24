"use client";

import { useState } from "react";
import { CreateLinkForm } from "@/components/create-link-form";
import { LinksTable, type LinkRow } from "@/components/links-table";

type Props = {
  initialLinks: LinkRow[];
  appUrl: string;
};

export function DashboardLinksClient({ initialLinks, appUrl }: Props) {
  const [links, setLinks] = useState<LinkRow[]>(initialLinks);

  function handleCreated(link: LinkRow) {
    setLinks((prev) => [link, ...prev]);
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Links</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create, manage and track all your short links.
        </p>
      </div>

      <CreateLinkForm appUrl={appUrl} onCreated={handleCreated} />

      <LinksTable links={links} appUrl={appUrl} />
    </div>
  );
}
