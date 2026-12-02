"use client"

import { Badge } from "@/components/ui/badge"
import { Wifi, WifiOff } from "lucide-react"
import { useWebSocket } from "@/lib/websocket"
import { useLanguage } from "@/components/language-provider"

export function ConnectionStatus() {
  const { isConnected } = useWebSocket()
  const { t } = useLanguage()

  return (
    <Badge variant={isConnected ? "default" : "destructive"} className="flex items-center gap-1">
      {isConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
      {isConnected ? t("nav.connected") : t("nav.offline")}
    </Badge>
  )
}
