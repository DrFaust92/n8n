import { IsBoolean, IsHexColor, IsOptional, IsString, IsIn, Matches } from 'class-validator';

import { KeyPairType } from './key-pair-type';

export class SourceControlPreferences {
	constructor(preferences: Partial<SourceControlPreferences> | undefined = undefined) {
		if (preferences) Object.assign(this, preferences);
	}

	@IsBoolean()
	connected: boolean;

	@IsString()
	repositoryUrl: string;

	@IsString()
	@Matches(/^[a-zA-Z0-9]/, {
		message: 'branchName must start with an alphanumeric character',
	})
	branchName = 'main';

	@IsBoolean()
	branchReadOnly: boolean;

	@IsHexColor()
	branchColor: string;

	@IsOptional()
	@IsString()
	readonly publicKey?: string;

	@IsOptional()
	@IsBoolean()
	readonly initRepo?: boolean;

	@IsOptional()
	@IsString()
	readonly keyGeneratorType?: KeyPairType;

	@IsOptional()
	@IsIn(['ssh', 'https', 'github_app'])
	connectionType?: 'ssh' | 'https' | 'github_app' = 'ssh';

	@IsOptional()
	@IsString()
	httpsUsername?: string;

	@IsOptional()
	@IsString()
	httpsPassword?: string;

	// --- GitHub App auth (PoC) ---
	// Installation tokens are minted on demand from these, so no long-lived
	// credential is persisted on the git remote side. The private key is stored
	// encrypted (see preferences service), mirroring the HTTPS credential storage.
	@IsOptional()
	@IsString()
	githubAppId?: string;

	@IsOptional()
	@IsString()
	githubAppInstallationId?: string;

	@IsOptional()
	@IsString()
	githubAppPrivateKey?: string;

	static fromJSON(json: Partial<SourceControlPreferences>): SourceControlPreferences {
		return new SourceControlPreferences(json);
	}

	static merge(
		preferences: Partial<SourceControlPreferences>,
		defaultPreferences: Partial<SourceControlPreferences>,
	): SourceControlPreferences {
		return new SourceControlPreferences({
			connected: preferences.connected ?? defaultPreferences.connected,
			repositoryUrl: preferences.repositoryUrl ?? defaultPreferences.repositoryUrl,
			branchName: preferences.branchName ?? defaultPreferences.branchName,
			branchReadOnly: preferences.branchReadOnly ?? defaultPreferences.branchReadOnly,
			branchColor: preferences.branchColor ?? defaultPreferences.branchColor,
			keyGeneratorType: preferences.keyGeneratorType ?? defaultPreferences.keyGeneratorType,
			connectionType: preferences.connectionType ?? defaultPreferences.connectionType,
			httpsUsername: preferences.httpsUsername ?? defaultPreferences.httpsUsername,
			httpsPassword: preferences.httpsPassword ?? defaultPreferences.httpsPassword,
			githubAppId: preferences.githubAppId ?? defaultPreferences.githubAppId,
			githubAppInstallationId:
				preferences.githubAppInstallationId ?? defaultPreferences.githubAppInstallationId,
			githubAppPrivateKey:
				preferences.githubAppPrivateKey ?? defaultPreferences.githubAppPrivateKey,
		});
	}
}
