import type { IDataObject, INodeExecutionData } from 'n8n-workflow';

/**
 * `POST /calls` answers `{ data, webhook_secret }`. Output the call itself, keeping the one-time signing
 * secret on it when the call has a webhook URL (the secret is never returned again).
 */
export async function flattenCreatedCall(
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	return items.map((item) => {
		const call = (item.json.data ?? item.json) as IDataObject;
		const secret = item.json.webhook_secret;

		return {
			...item,
			json: typeof secret === 'string' ? { ...call, webhook_secret: secret } : call,
		};
	});
}
