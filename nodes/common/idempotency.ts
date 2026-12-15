import type { IDisplayOptions, INodeProperties } from 'n8n-workflow';

/** Optional `Idempotency-Key` header for creates the API lets you retry safely. */
export function idempotencyKeyField(show: IDisplayOptions['show']): INodeProperties {
	return {
		displayName: 'Idempotency Key',
		name: 'idempotencyKey',
		type: 'string',
		default: '',
		displayOptions: { show },
		description:
			'Optional client-supplied key (≤255 ASCII chars) to make retries safe within a 24-hour window. Replaying with the same key and identical body returns the original response.',
		routing: {
			request: {
				headers: {
					'Idempotency-Key': '={{ $value || undefined }}',
				},
			},
		},
	};
}
