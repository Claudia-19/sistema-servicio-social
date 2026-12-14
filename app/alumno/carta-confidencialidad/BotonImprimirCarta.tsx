"use client";

export default function BotonImprimirCarta() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-[#621132] px-5 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-[#9D2449]"
    >
      Imprimir carta
    </button>
  );
}
