import type { BentoItem } from "@grabbin/domain/bento";
import { useEffect, useRef, useState, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";

type SectionItem = Extract<BentoItem, { type: "section" }>;

export function SectionContent({
  item,
  isEditing,
  onCommand,
}: Readonly<{
  item: SectionItem;
  isEditing: boolean;
  onCommand?: (command: BentoCommand) => void;
}>): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(item.data.title);
  const shouldAutoFocusRef = useRef(item.data.title.length === 0);

  useEffect(() => {
    if (!isEditing || !shouldAutoFocusRef.current) return;

    const input = inputRef.current;
    if (input === null) return;

    shouldAutoFocusRef.current = false;
    input.focus({ preventScroll: true });
    input.setSelectionRange(input.value.length, input.value.length);
  }, [isEditing]);

  if (isEditing) {
    return (
      <div className="bento-item-drag-handle flex size-full cursor-grab items-center overflow-hidden bg-background p-3 active:cursor-grabbing">
        <input
          ref={inputRef}
          data-bento-item-drag-cancel="true"
          type="text"
          value={title}
          placeholder="Add title..."
          aria-label="Section title"
          className="field-sizing-content h-full w-fit max-w-full min-w-32 truncate overflow-hidden rounded-lg bg-transparent px-2 text-xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground hover:bg-secondary focus-visible:bg-secondary"
          onChange={(event) => {
            setTitle(event.currentTarget.value);
          }}
          onBlur={() => {
            const nextTitle = title.trim();
            setTitle(nextTitle);
            onCommand?.({
              type: "update-data",
              id: item.id,
              itemType: "section",
              data: { title: nextTitle },
            });
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.blur();
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex size-full items-center overflow-hidden bg-background p-3">
      <h2 className="flex h-full w-full max-w-full min-w-32 items-center truncate rounded-2xl px-2 text-xl font-semibold tracking-tight">
        {item.data.title}
      </h2>
    </div>
  );
}
