"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckIcon, InfoIcon, TriangleAlertIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        // Los avisos de éxito llevan el check en un círculo amarillo (el lima de la app) sobre fondo blanco con borde.
        success: (
          <span className="grid size-5 place-items-center rounded-full bg-lime text-foreground">
            <CheckIcon className="size-3" strokeWidth={3} />
          </span>
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <TriangleAlertIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          fontFamily: "var(--font-sans)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast !px-5 !py-4",
          success: "[&_[data-icon]]:!size-5",
          // El aviso de error va con fondo rojo suave, título e ícono rojos y el resto del texto en negro.
          error:
            "!border-destructive/40 !bg-[color-mix(in_srgb,var(--destructive)_10%,var(--background))] !text-foreground [&_[data-icon]]:!text-destructive [&_[data-title]]:!text-destructive",
          title: "!font-semibold",
          description: "!text-current",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
