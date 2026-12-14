import type { BentoItem } from "@foundly/domain/bento";
import demo from "@/features/bento/demo.json";
import { BentoEditor } from "@/features/bento/ui/bento-editor";
import { useLayoutMode } from "@/features/page/layout-mode";
import { ProfilePageLayout } from "@/features/page/ui/profile-page-layout";
import { ProfilePanel } from "@/features/page/ui/profile-panel";
import { bentoItemSchema } from "@foundly/domain/bento-item";
import {
  getBentoGridWidth,
  bentoLayoutSchema,
} from "@foundly/domain/bento-layout";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import * as v from "valibot";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [{ title: "Foundly Demo" }, { name: "robots", content: "noindex" }],
  }),
  component: DemoPage,
});

const compactWidth = getBentoGridWidth("compact") + 2 * 24;
const initialItems = v.parse(v.array(bentoItemSchema), demo.items);
v.parse(bentoLayoutSchema, initialItems);

function DemoPage() {
  const [items, setItems] = useState<readonly BentoItem[]>(initialItems);
  const layout = useLayoutMode();
  return (
    <ProfilePageLayout footer={null}>
      <ProfilePanel>
        <img
          src={demo.image}
          alt=""
          className="size-32 rounded-full object-cover page-wide:size-44"
        />
        <div className="space-y-3">
          <h1 className="text-4xl font-bold tracking-tight">{demo.name}</h1>
          <p className="text-lg text-muted-foreground">{demo.bio}</p>
        </div>
      </ProfilePanel>
      <div
        style={{ zoom: `min(1, tan(atan2(100vw, ${compactWidth}px)))` }}
        className="flex w-full flex-1 flex-col page-wide:w-max page-wide:min-w-4xl page-wide:flex-none"
      >
        {layout && (
          <BentoEditor
            isDemo
            items={items}
            mode={layout === "wide" ? "wide" : "compact"}
            onItemsChange={setItems}
          />
        )}
      </div>
    </ProfilePageLayout>
  );
}
