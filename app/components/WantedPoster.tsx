"use client";

import * as React from "react";
import { useWallets } from "@privy-io/react-auth/solana";
import { base64ToBytes, bytesToBase64 } from "@/app/lib/base64";

export type PackResult = {
  success: boolean;
  transactionSignature: string;
  nft_address: string;
  nftWon: {
    id?: string;
    content: {
      files?: Array<{
        uri?: string;
        mime?: string;
        cc_cdn?: string;
        cdn_uri?: string;
      }>;
      links?: { image?: string };
      metadata: {
        name: string;
        symbol?: string;
        attributes?: Array<{ value: string; trait_type: string }>;
      };
    };
  };
  points: number;
  rarity: string;
  code?: string;
  buybackAmount?: number;
};

const RARITY_STYLES: Record<string, { color: string; label: string }> = {
  Epic: { color: "#c9a227", label: "EPIC BOUNTY" },
  Rare: { color: "#7b3fb8", label: "RARE BOUNTY" },
  Uncommon: { color: "#1f7a4d", label: "UNCOMMON BOUNTY" },
  Common: { color: "#6b5b45", label: "COMMON BOUNTY" },
};

function getAttr(result: PackResult, trait: string): string | undefined {
  return result.nftWon.content.metadata.attributes?.find(
    (a) => a.trait_type === trait
  )?.value;
}

function getImage(result: PackResult): string {
  const file = result.nftWon.content.files?.find((f) =>
    (f.mime || "").startsWith("image/")
  );
  return (
    file?.cc_cdn ||
    file?.cdn_uri ||
    file?.uri ||
    result.nftWon.content.links?.image ||
    ""
  );
}

export default function WantedPoster({
  result,
  onClose,
  onSold,
}: {
  result: PackResult;
  onClose: () => void;
  onSold: (signature: string) => void;
}) {
  const { wallets } = useWallets();
  const wallet = wallets?.[0];
  const [selling, setSelling] = React.useState(false);
  const [sellError, setSellError] = React.useState<string | null>(null);

  const rarity = RARITY_STYLES[result.rarity] ?? RARITY_STYLES.Common;
  const insuredValue = getAttr(result, "Insured Value");
  const grade = getAttr(result, "The Grade");
  const image = getImage(result);
  const alreadySoldByTurbo = result.code === "TURBO_MODE_BUYBACK";

  const sellPrice = insuredValue
    ? (parseFloat(insuredValue) * 0.85).toFixed(2)
    : null;
  // bounty = insured value formatted like a One Piece bounty
  const bounty = insuredValue
    ? Math.round(parseFloat(insuredValue) * 1_000_000).toLocaleString()
    : null;

  const handleSell = async () => {
    if (!wallet) {
      setSellError("No wallet connected");
      return;
    }
    setSelling(true);
    setSellError(null);
    try {
      const buybackRes = await fetch("/api/buyback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerAddress: wallet.address,
          nftAddress: result.nft_address,
        }),
      });
      if (!buybackRes.ok) throw new Error("Failed to generate buyback transaction");
      const { serializedTransaction } = await buybackRes.json();

      const signResult = await wallet.signTransaction({
        transaction: base64ToBytes(serializedTransaction),
      });
      const signedTx = bytesToBase64(new Uint8Array(signResult.signedTransaction));

      const submitRes = await fetch("/api/submitTransaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction: signedTx }),
      });
      if (!submitRes.ok) throw new Error("Failed to submit buyback transaction");
      const submitResult = await submitRes.json();

      if (submitResult.success && submitResult.signature) {
        onSold(submitResult.signature);
      }
      onClose();
    } catch (e) {
      setSellError(e instanceof Error ? e.message : "Failed to sell card");
    } finally {
      setSelling(false);
    }
  };

  return (
    <div className="overlay-backdrop" onClick={onClose}>
      <div className="wanted-poster" onClick={(e) => e.stopPropagation()}>
        <button className="poster-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <div className="poster-header">WANTED</div>
        <div className="poster-sub">DEAD OR ALIVE</div>

        <div className="poster-photo">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={result.nftWon.content.metadata.name} />
          ) : (
            <div className="poster-photo-empty">?</div>
          )}
        </div>

        <div className="poster-name">{result.nftWon.content.metadata.name}</div>

        <div className="poster-rarity" style={{ color: rarity.color }}>
          {rarity.label}
        </div>

        {bounty && (
          <div className="poster-bounty">
            <span className="berry">฿</span> {bounty}
          </div>
        )}

        <div className="poster-details">
          {insuredValue && (
            <div>
              <span>Insured Value</span>
              <strong>${insuredValue}</strong>
            </div>
          )}
          {grade && (
            <div>
              <span>Grade</span>
              <strong>{grade}</strong>
            </div>
          )}
          <div>
            <span>Points</span>
            <strong>{result.points}</strong>
          </div>
        </div>

        {alreadySoldByTurbo && result.buybackAmount !== undefined && (
          <div className="poster-turbo-note">
            Turbo mode: auto-sold for ${(result.buybackAmount / 1_000_000).toFixed(2)} USDC
          </div>
        )}

        {sellError && <div className="poster-error">{sellError}</div>}

        <div className="poster-actions">
          {!alreadySoldByTurbo && sellPrice && (
            <button
              className="btn btn-sell"
              onClick={handleSell}
              disabled={selling}
            >
              {selling ? "Selling…" : `Sell back for $${sellPrice}`}
            </button>
          )}
          <button className="btn btn-keep" onClick={onClose}>
            Keep the treasure
          </button>
        </div>

        <div className="poster-footer">MARINE &nbsp;•&nbsp; GRAND LINE GACHA</div>
      </div>
    </div>
  );
}
