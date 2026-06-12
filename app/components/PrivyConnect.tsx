"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";
import { useState, useEffect } from "react";

export default function PrivyConnect({ refreshKey = 0 }: { refreshKey?: number }) {
    const { ready, authenticated, login, logout } = usePrivy();
    const { wallets } = useWallets();
    const wallet = wallets?.[0];
    const [usdcBalance, setUsdcBalance] = useState<number | null>(null);
    const [loadingBalance, setLoadingBalance] = useState(false);

    // Fetch USDC balance when wallet is connected (and after each pack/buyback)
    useEffect(() => {
        const fetchUsdcBalance = async () => {
            if (!wallet?.address) return;

            setLoadingBalance(true);
            try {
                const response = await fetch("/api/getUsdcBalance", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ address: wallet.address }),
                });

                if (response.ok) {
                    const data = await response.json();
                    setUsdcBalance(data.balance || 0);
                }
            } catch (error) {
                console.error("Failed to fetch USDC balance:", error);
            } finally {
                setLoadingBalance(false);
            }
        };

        if (authenticated && wallet?.address) {
            fetchUsdcBalance();
        } else {
            setUsdcBalance(null);
        }
    }, [authenticated, wallet?.address, refreshKey]);

    if (!ready) {
        return <div className="wallet-chip">Loading…</div>;
    }

    if (!authenticated) {
        return (
            <button onClick={login} className="btn btn-connect">
                ⚓ Join the Crew
            </button>
        );
    }

    return (
        <div className="wallet-bar">
            <div className="wallet-chip">
                <span className="wallet-chip-label">Pirate</span>
                <span className="wallet-chip-value">
                    {wallet?.address
                        ? `${wallet.address.slice(0, 4)}…${wallet.address.slice(-4)}`
                        : "No wallet"}
                </span>
            </div>

            <div className="wallet-chip">
                <span className="wallet-chip-label">USDC</span>
                <span className="wallet-chip-value">
                    {loadingBalance
                        ? "…"
                        : usdcBalance !== null
                            ? `$${usdcBalance.toFixed(2)}`
                            : "—"}
                </span>
                <a
                    href="https://spl-token-faucet.com/?token-name=USDC-Dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Get dev USDC"
                    className="wallet-faucet"
                >
                    💧
                </a>
            </div>

            <button onClick={logout} className="btn btn-disconnect">
                Abandon Ship
            </button>
        </div>
    );
}
