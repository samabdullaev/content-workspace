"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type BrainTab = "brand" | "market";

/** Brand | Market tabs. The tab lives in ?tab= so a link can open Market directly; switching doesn't reload. */
export function BrainTabs({ initial, brand, market }: { initial: BrainTab; brand: React.ReactNode; market: React.ReactNode }) {
  return (
    <Tabs
      defaultValue={initial}
      onValueChange={(value) => {
        const url = new URL(window.location.href);
        if (value === "market") url.searchParams.set("tab", "market");
        else url.searchParams.delete("tab");
        window.history.replaceState(window.history.state, "", url);
      }}
      className="gap-4"
    >
      <TabsList>
        <TabsTrigger value="brand">Brand</TabsTrigger>
        <TabsTrigger value="market">Market</TabsTrigger>
      </TabsList>
      <TabsContent value="brand" className="text-base">{brand}</TabsContent>
      <TabsContent value="market" className="text-base">{market}</TabsContent>
    </Tabs>
  );
}
