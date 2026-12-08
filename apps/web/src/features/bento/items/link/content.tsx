import type { Handle } from "@foundly/domain/page";
import type { ReactElement } from "react";
import { getLinkView } from "@foundly/contracts/link-view";
import {
  BENTO_BLOCK_SIZE_PRESETS,
  type BentoLayoutMode,
  type BentoSizePreset,
} from "@foundly/domain/bento-layout";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import type { BentoCommand } from "../../commands";
import type { LinkCardPreset, LinkItem, LinkPresetProps } from "./types";
import { getScrapperMetadata } from "../../scrapper-metadata";
import { HalfBannerLinkContent } from "./half-banner";
import { LandscapeLinkContent } from "./landscape";
import { PortraitLinkContent } from "./portrait";
import { SquareLargeLinkContent } from "./square-large";
import { SquareSmallLinkContent } from "./square-small";

type LinkContentProps = Readonly<{
  item: LinkItem;
  mode: BentoLayoutMode;
  isEditing: boolean;
  handle?: Handle;
  onCommand?: (command: BentoCommand) => void;
}>;

function renderLinkPresetContent(
  preset: LinkCardPreset,
  props: LinkPresetProps,
): ReactElement {
  switch (preset) {
    case "halfBanner":
      return <HalfBannerLinkContent {...props} />;
    case "landscape":
      return <LandscapeLinkContent {...props} />;
    case "portrait":
      return <PortraitLinkContent {...props} />;
    case "squareLarge":
      return <SquareLargeLinkContent {...props} />;
    case "squareSmall":
      return <SquareSmallLinkContent {...props} />;
    default: {
      const exhaustivePreset: never = preset;
      return exhaustivePreset;
    }
  }
}

function getLinkCardPreset(preset: BentoSizePreset): LinkCardPreset {
  const linkPreset = BENTO_BLOCK_SIZE_PRESETS.link.find(
    (candidatePreset) => candidatePreset === preset,
  );
  if (linkPreset === undefined)
    throw new TypeError("Unsupported link layout preset.");
  return linkPreset;
}

export function LinkContent({
  item,
  mode,
  isEditing,
  handle,
  onCommand,
}: LinkContentProps): ReactElement {
  const metadata = getScrapperMetadata(item.data.metadata);
  const preset = getLinkCardPreset(item.layouts[mode].preset);
  const view = getLinkView(metadata, preset);
  const isEditable =
    isEditing && handle !== undefined && onCommand !== undefined;

  return (
    <PermissionGate
      allowed={isEditable}
      whenAllowed={
        <div className="bento-item-drag-handle image-outline size-full cursor-grab overflow-hidden rounded-[inherit] active:cursor-grabbing">
          {renderLinkPresetContent(preset, {
            item,
            metadata,
            view,
            isEditing: true,
            handle,
            onCommand,
          })}
        </div>
      }
      whenDenied={
        <a
          className="bento-link-view-trigger image-outline block size-full touch-manipulation rounded-[inherit]"
          draggable={false}
          href={item.data.url}
          rel="noreferrer"
          target="_blank"
        >
          <div className="size-full">
            {renderLinkPresetContent(preset, {
              item,
              metadata,
              view,
              isEditing: false,
            })}
          </div>
        </a>
      }
    />
  );
}
