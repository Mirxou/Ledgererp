"use client"

import * as React from "react"
import { GripVerticalIcon } from "lucide-react"
import * as ResizablePrimitive from "react-resizable-panels"

import { cn } from "@/lib/utils"

/**
 * react-resizable-panels renamed its exports in v4:
 *   v3 → PanelGroup / Panel / PanelResizeHandle
 *   v4 → Group      / Panel / Separator
 * We resolve whichever export exists so this component builds and runs
 * against either major version (bun.lock pins v3, package-lock.json may pin v4).
 */
type CompatComponent = React.ComponentType<Record<string, unknown>>

const panels = ResizablePrimitive as unknown as Record<
  string,
  CompatComponent | undefined
>

const PanelGroupPrimitive = (panels.PanelGroup ?? panels.Group) as CompatComponent
const PanelPrimitive = panels.Panel as CompatComponent
const PanelResizeHandlePrimitive = (
  panels.PanelResizeHandle ?? panels.Separator
) as CompatComponent

type ResizablePanelGroupProps = React.ComponentProps<"div"> & {
  /** v3 API */
  direction?: "horizontal" | "vertical"
  autoSaveId?: string
  /** v4 API */
  orientation?: "horizontal" | "vertical"
}

type ResizablePanelProps = React.ComponentProps<"div"> & {
  defaultSize?: number
  minSize?: number
  maxSize?: number
  collapsible?: boolean
  collapsedSize?: number
  onResize?: (size: number | undefined) => void
}

function ResizablePanelGroup({
  className,
  ...props
}: ResizablePanelGroupProps) {
  return (
    <PanelGroupPrimitive
      data-slot="resizable-panel-group"
      className={cn(
        "flex h-full w-full data-[panel-group-direction=vertical]:flex-col",
        className
      )}
      {...props}
    />
  )
}

function ResizablePanel({ ...props }: ResizablePanelProps) {
  return <PanelPrimitive data-slot="resizable-panel" {...props} />
}

function ResizableHandle({
  withHandle,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  withHandle?: boolean
}) {
  return (
    <PanelResizeHandlePrimitive
      data-slot="resizable-handle"
      className={cn(
        "bg-border focus-visible:ring-ring relative flex w-px items-center justify-center after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-offset-1 focus-visible:outline-hidden data-[panel-group-direction=vertical]:h-px data-[panel-group-direction=vertical]:w-full data-[panel-group-direction=vertical]:after:left-0 data-[panel-group-direction=vertical]:after:h-1 data-[panel-group-direction=vertical]:after:w-full data-[panel-group-direction=vertical]:after:translate-x-0 data-[panel-group-direction=vertical]:after:-translate-y-1/2 [&[data-panel-group-direction=vertical]>div]:rotate-90",
        className
      )}
      {...props}
    >
      {withHandle && (
        <div className="bg-border z-10 flex h-4 w-3 items-center justify-center rounded-xs border">
          <GripVerticalIcon className="size-2.5" />
        </div>
      )}
    </PanelResizeHandlePrimitive>
  )
}

export { ResizablePanelGroup, ResizablePanel, ResizableHandle }
