import { Container } from '@n8n/di';
import { Logger } from 'n8n-core';
import jwt from 'jsonwebtoken';

/**
 * GitHub App authentication for Source Control (PoC).
 *
 * A GitHub App authenticates by signing a short-lived JWT with the App's
 * private key, then exchanging it for an *installation access token* that is
 * used as the HTTPS git password. Installation tokens are valid ~1h, so we
 * mint a fresh one each time the git client is initialised (the git client is
 * rebuilt per operation), avoiding any long-lived stored credential.
 */

export interface GitHubAppCredentials {
	appId: string;
	installationId: string;
	/** PEM-encoded RSA private key for the GitHub App. */
	privateKey: string;
	/** Defaults to https://api.github.com; override for GitHub Enterprise Server. */
	apiBaseUrl?: string;
}

export interface InstallationToken {
	token: string;
	/** ISO-8601 expiry timestamp returned by GitHub. */
	expiresAt: string;
}

/** Build the RS256 App JWT (iss = appId, max 10-minute lifetime per GitHub). */
export function buildAppJwt(appId: string, privateKey: string, now = Math.floor(Date.now() / 1000)): string {
	return jwt.sign(
		{
			// issued 60s in the past to tolerate clock drift, expire in 9 minutes (<10 min cap)
			iat: now - 60,
			exp: now + 9 * 60,
			iss: appId,
		},
		privateKey,
		{ algorithm: 'RS256' },
	);
}

/**
 * Exchange the App JWT for an installation access token.
 * Returns the token + its expiry so callers can optionally cache it.
 */
export async function mintInstallationToken(
	credentials: GitHubAppCredentials,
): Promise<InstallationToken> {
	const logger = Container.get(Logger);
	const apiBaseUrl = credentials.apiBaseUrl ?? 'https://api.github.com';
	const appJwt = buildAppJwt(credentials.appId, credentials.privateKey);

	const url = `${apiBaseUrl}/app/installations/${credentials.installationId}/access_tokens`;
	const response = await fetch(url, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${appJwt}`,
			Accept: 'application/vnd.github+json',
			'X-GitHub-Api-Version': '2022-11-28',
		},
	});

	if (!response.ok) {
		const body = await response.text();
		logger.error('Failed to mint GitHub App installation token', {
			status: response.status,
			installationId: credentials.installationId,
		});
		throw new Error(
			`GitHub App token request failed (${response.status}): ${body.slice(0, 200)}`,
		);
	}

	const data = (await response.json()) as { token: string; expires_at: string };
	return { token: data.token, expiresAt: data.expires_at };
}
