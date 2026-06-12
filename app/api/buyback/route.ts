import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = "https://dev-gacha.collectorcrypt.com/api";
const API_KEY = process.env.API_KEY;
const API_HEADERS: Record<string, string> = {
    "Content-Type": "application/json",
    ...(API_KEY && API_KEY !== "your_collector_crypt_api_key"
        ? { "x-api-key": API_KEY }
        : {}),
};

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const response = await fetch(`${API_BASE_URL}/buyback`, {
            method: "POST",
            headers: API_HEADERS,
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            return NextResponse.json(
                { error: `Failed to generate buyback: ${response.statusText}` },
                { status: response.status }
            );
        }

        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
