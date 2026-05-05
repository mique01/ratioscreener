"use client"

import { useState } from "react"
import { Trade, TradeType } from "@/lib/types"
import { X } from "lucide-react"

interface AddOperationModalProps {
  ratioId: string
  assetA: string
  assetB: string
  currentRatio: number
  onAdd: (ratioId: string, trade: Trade) => void
  onClose: () => void
}

export default function AddOperationModal({
  ratioId,
  assetA,
  assetB,
  currentRatio,
  onAdd,
  onClose,
}: AddOperationModalProps) {
  const today = new Date().toISOString().split("T")[0]
  const [date, setDate] = useState(today)
  const [type, setType] = useState<TradeType>("long")
  const [entryRatio, setEntryRatio] = useState(currentRatio.toString())
  const [entryPriceA, setEntryPriceA] = useState("")
  const [entryPriceB, setEntryPriceB] = useState("")
  const [comment, setComment] = useState("")

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trade: Trade = {
      id: `t-${Date.now()}`,
      date,
      type,
      entryRatio: parseFloat(entryRatio),
      entryPriceA: entryPriceA ? parseFloat(entryPriceA) : undefined,
      entryPriceB: entryPriceB ? parseFloat(entryPriceB) : undefined,
      comment: comment || undefined,
      status: "open",
    }
    onAdd(ratioId, trade)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 bg-[#111111] border border-[#2a2a2a] w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a2a] bg-[#0a0a0a]">
          <div>
            <h2 className="text-xs font-semibold text-[#e2e2e2] uppercase tracking-widest">
              + Nueva Operación
            </h2>
            <p className="text-[10px] text-[#6b7280] mt-0.5">
              {assetA}/{assetB}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[#6b7280] hover:text-[#e2e2e2] transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Date */}
          <div>
            <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1">
              Fecha
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-xs px-3 py-2 font-mono focus:outline-none focus:border-[#3b82f6]"
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1">
              Tipo
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType("long")}
                className={`px-3 py-2 text-xs font-semibold border transition-colors ${
                  type === "long"
                    ? "bg-green-dim border-green text-green-text"
                    : "bg-[#0a0a0a] border-[#2a2a2a] text-[#6b7280] hover:border-[#3a3a3a]"
                }`}
              >
                LONG {assetA} / SHORT {assetB}
              </button>
              <button
                type="button"
                onClick={() => setType("short")}
                className={`px-3 py-2 text-xs font-semibold border transition-colors ${
                  type === "short"
                    ? "bg-red-dim border-red text-red-text"
                    : "bg-[#0a0a0a] border-[#2a2a2a] text-[#6b7280] hover:border-[#3a3a3a]"
                }`}
              >
                SHORT {assetA} / LONG {assetB}
              </button>
            </div>
          </div>

          {/* Entry Ratio */}
          <div>
            <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1">
              Precio Ratio Entrada
            </label>
            <input
              type="number"
              step="0.0001"
              value={entryRatio}
              onChange={(e) => setEntryRatio(e.target.value)}
              required
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-xs px-3 py-2 font-mono focus:outline-none focus:border-[#3b82f6]"
              placeholder="0.0000"
            />
          </div>

          {/* Optional prices */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1">
                {assetA} (opc.)
              </label>
              <input
                type="number"
                step="0.01"
                value={entryPriceA}
                onChange={(e) => setEntryPriceA(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-xs px-3 py-2 font-mono focus:outline-none focus:border-[#3b82f6]"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1">
                {assetB} (opc.)
              </label>
              <input
                type="number"
                step="0.01"
                value={entryPriceB}
                onChange={(e) => setEntryPriceB(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-xs px-3 py-2 font-mono focus:outline-none focus:border-[#3b82f6]"
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Comment */}
          <div>
            <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1">
              Comentario (opc.)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-xs px-3 py-2 font-mono focus:outline-none focus:border-[#3b82f6] resize-none"
              placeholder="Notas sobre la operación..."
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-xs border border-[#2a2a2a] text-[#6b7280] hover:border-[#3a3a3a] hover:text-[#e2e2e2] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 text-xs bg-[#00c853] text-black font-semibold hover:bg-[#00e85e] transition-colors"
            >
              Guardar Operación
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
