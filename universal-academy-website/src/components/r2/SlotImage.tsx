"use client";

import Image, { type ImageProps } from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useSyncExternalStore } from "react";
import { preferredSlotStyle, rememberSlotStyle, SLOT_STYLE, slotImg, subscribeToSlotStyle, type SlotId } from "@/content/slots";

function RememberQuery() {
  const style = useSearchParams().get("img");
  useEffect(() => rememberSlotStyle(style), [style]);
  return null;
}

/** Capture the query even when the current page has no switchable art. */
export function SlotStyleVisit() {
  return <Suspense fallback={null}><RememberQuery /></Suspense>;
}

type Props = Omit<ImageProps, "src" | "alt"> & { slot: SlotId };

export default function SlotImage({ slot, ...props }: Props) {
  const style = useSyncExternalStore(subscribeToSlotStyle, preferredSlotStyle, () => SLOT_STYLE);
  const { src, alt } = slotImg(slot, style);
  return <Image {...props} src={src} alt={alt} />;
}
