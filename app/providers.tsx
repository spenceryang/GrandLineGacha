'use client';

import React from 'react';
import { PrivyProvider } from '@privy-io/react-auth';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';

const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
const rawClientId = process.env.NEXT_PUBLIC_PRIVY_CLIENT_ID;
// Client ID is optional — only used if a real one is provided
const clientId =
    rawClientId && rawClientId !== 'your_privy_client_id'
        ? rawClientId
        : undefined;

const isConfigured = !!appId && appId !== 'your_privy_app_id';

export default function Providers({ children }: { children: React.ReactNode }) {
    if (!isConfigured) {
        return (
            <div
                style={{
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 24,
                    textAlign: 'center',
                    background: '#0d3b5e',
                    color: '#f1e3c3',
                }}
            >
                <div>
                    <h1 style={{ fontSize: '1.6rem', marginBottom: 12 }}>
                        ⚓ Almost ready to set sail
                    </h1>
                    <p>
                        Set <code>NEXT_PUBLIC_PRIVY_APP_ID</code> in{' '}
                        <code>.env.local</code> (see <code>.env.example</code>),
                        then restart the dev server.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <PrivyProvider
            appId={appId!}
            clientId={clientId}
            config={{
                // Put wallet first so the Privy modal prioritizes wallet connect
                loginMethods: ['google', 'wallet', 'email'],

                // Ensure Solana wallets are actually offered in the UI
                appearance: {
                    walletChainType: 'ethereum-and-solana',
                    // Add theme to potentially fix rendering issues
                    theme: 'light',
                },

                embeddedWallets: {
                    solana: { createOnLogin: 'users-without-wallets' },
                    showWalletUIs: false,
                },

                externalWallets: { solana: { connectors: toSolanaWalletConnectors() } },

                solana: {
                    rpcs: {
                        'solana:mainnet': {
                            rpc: createSolanaRpc('https://api.mainnet-beta.solana.com'),
                            rpcSubscriptions: createSolanaRpcSubscriptions('wss://api.mainnet-beta.solana.com'),
                        },
                        'solana:devnet': {
                            rpc: createSolanaRpc('https://api.devnet.solana.com'),
                            rpcSubscriptions: createSolanaRpcSubscriptions('wss://api.devnet.solana.com'),
                        },
                    },
                },
            }}
        >
            {children}
        </PrivyProvider>
    );
}