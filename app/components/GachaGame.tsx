"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";
import PrivyConnect from "@/app/components/PrivyConnect";
import WantedPoster, { type PackResult } from "@/app/components/WantedPoster";
import {
  generateInitialBarrels,
  spawnBarrel,
  PACK_INFO,
  type BarrelData,
} from "@/app/lib/barrels";
import { base64ToBytes, bytesToBase64 } from "@/app/lib/base64";

const PirateShipScene = dynamic(
  () => import("@/app/components/three/PirateShipScene"),
  {
    ssr: false,
    loading: () => (
      <div className="scene-loading">
        <div className="scene-loading-text">Setting sail…</div>
      </div>
    ),
  }
);

type FlowStep =
  | "idle"
  | "generating"
  | "signing"
  | "submitting"
  | "opening";

const STEP_LABELS: Record<Exclude<FlowStep, "idle">, string> = {
  generating: "Charting a course… (creating transaction)",
  signing: "Captain's signature required… (sign in your wallet)",
  submitting: "Hoisting the sails… (submitting to Solana)",
  opening: "Cracking open the barrel…",
};

export default function GachaGame() {
  const { ready, authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const wallet = wallets?.[0];

  const [barrels, setBarrels] = React.useState<BarrelData[] | null>(null);
  const [pendingBarrel, setPendingBarrel] = React.useState<BarrelData | null>(null);
  const [openingBarrelId, setOpeningBarrelId] = React.useState<string | null>(null);
  const [step, setStep] = React.useState<FlowStep>("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<PackResult | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);
  const [balanceRefreshKey, setBalanceRefreshKey] = React.useState(0);

  // Random barrels per visit — generated client-side to avoid hydration mismatch
  React.useEffect(() => {
    setBarrels(generateInitialBarrels());
  }, []);

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const busy = step !== "idle";

  const handleBarrelClick = (barrel: BarrelData) => {
    if (busy) return;
    setError(null);
    if (!ready) {
      setError(
        "Wallet system isn't ready. Check NEXT_PUBLIC_PRIVY_APP_ID / NEXT_PUBLIC_PRIVY_CLIENT_ID in .env.local and restart the dev server."
      );
      return;
    }
    if (!authenticated || !wallet) {
      setError("Connect a wallet first — opening the Privy login.");
      login();
      return;
    }
    setPendingBarrel(barrel);
  };

  const openBarrel = async (barrel: BarrelData) => {
    if (!ready || !wallet) {
      setError("No wallet connected");
      return;
    }
    setPendingBarrel(null);
    setOpeningBarrelId(barrel.id);
    setError(null);

    const info = PACK_INFO[barrel.kind];

    try {
      setStep("generating");
      const generateRes = await fetch("/api/generatePack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: wallet.address,
          packType: info.packType,
        }),
      });
      if (!generateRes.ok) {
        const data = await generateRes.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to generate pack");
      }
      const { transaction, memo } = await generateRes.json();

      setStep("signing");
      const signResult = await wallet.signTransaction({
        transaction: base64ToBytes(transaction),
      });
      const signedTx = bytesToBase64(new Uint8Array(signResult.signedTransaction));

      setStep("submitting");
      const submitRes = await fetch("/api/submitTransaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction: signedTx }),
      });
      if (!submitRes.ok) {
        const data = await submitRes.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to submit transaction");
      }

      setStep("opening");
      const openRes = await fetch("/api/openPack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memo }),
      });
      if (!openRes.ok) {
        const data = await openRes.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to open pack");
      }
      const openResult: PackResult = await openRes.json();

      setResult(openResult);
      setBalanceRefreshKey((k) => k + 1);

      // The opened barrel washes overboard; a fresh one drifts onto the deck
      setBarrels((prev) => {
        if (!prev) return prev;
        const remaining = prev.filter((b) => b.id !== barrel.id);
        return [...remaining, spawnBarrel(barrel.kind, remaining)];
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to open pack");
    } finally {
      setStep("idle");
      setOpeningBarrelId(null);
    }
  };

  const pendingInfo = pendingBarrel ? PACK_INFO[pendingBarrel.kind] : null;

  return (
    <div className="game-root">
      {barrels && (
        <PirateShipScene
          barrels={barrels}
          openingBarrelId={openingBarrelId}
          busy={busy}
          onBarrelClick={handleBarrelClick}
        />
      )}

      {/* Top HUD */}
      <header className="hud-top">
        <div className="hud-title">
          <h1>Grand Line Gacha</h1>
          <p>Click a barrel on deck to open a pack</p>
        </div>
        <PrivyConnect refreshKey={balanceRefreshKey} />
      </header>

      {/* Legend */}
      <div className="hud-legend">
        <div>
          <span className="legend-dot legend-regular" /> Barrel — ${PACK_INFO.regular.price} {PACK_INFO.regular.label}
        </div>
        <div>
          <span className="legend-dot legend-golden" /> Golden barrel — ${PACK_INFO.golden.price} {PACK_INFO.golden.label}
        </div>
      </div>

      {/* Flow status */}
      {step !== "idle" && (
        <div className="hud-status">
          <span className="spinner" />
          {STEP_LABELS[step]}
        </div>
      )}

      {/* Errors */}
      {error && (
        <div className="hud-error" onClick={() => setError(null)}>
          ⚓ {error} <span className="hud-error-dismiss">(dismiss)</span>
        </div>
      )}

      {/* Toast */}
      {toast && <div className="hud-toast">{toast}</div>}

      {/* Confirm dialog */}
      {pendingBarrel && pendingInfo && (
        <div className="overlay-backdrop" onClick={() => setPendingBarrel(null)}>
          <div className="confirm-card" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-emoji">
              {pendingBarrel.kind === "golden" ? "🌟🛢️" : "🛢️"}
            </div>
            <h2>Open this barrel?</h2>
            <p>
              {pendingInfo.label} — <strong>${pendingInfo.price} USDC</strong>
            </p>
            <p className="confirm-hint">
              You&apos;ll sign a transaction, then the barrel cracks open to
              reveal a random graded card NFT.
            </p>
            <div className="confirm-actions">
              <button className="btn btn-open" onClick={() => openBarrel(pendingBarrel)}>
                Crack it open!
              </button>
              <button className="btn btn-cancel" onClick={() => setPendingBarrel(null)}>
                Leave it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <WantedPoster
          result={result}
          onClose={() => setResult(null)}
          onSold={(sig) => {
            setToast(`Sold back for USDC! Tx: ${sig.slice(0, 8)}…`);
            setBalanceRefreshKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
