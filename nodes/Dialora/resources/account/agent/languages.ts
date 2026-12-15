import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';

/** "en-US, es-ES" (or an array from an expression) → ["en-US", "es-ES"]; nothing left means not sent. */
export function parseLanguages(value: unknown): string[] | undefined {
	const parts = Array.isArray(value) ? value.map(String) : String(value ?? '').split(',');
	const languages = parts.map((language) => language.trim()).filter((language) => language !== '');

	return languages.length > 0 ? languages : undefined;
}

export function sendLanguages(parameterPath: string) {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const languages = parseLanguages(this.getNodeParameter(parameterPath, ''));

		if (languages) {
			requestOptions.body = { ...((requestOptions.body ?? {}) as IDataObject), languages };
		}

		return requestOptions;
	};
}
