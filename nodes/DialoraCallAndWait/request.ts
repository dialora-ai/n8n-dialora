import type { IDataObject } from 'n8n-workflow';

export interface CallAndWaitInput {
	agentId: string;
	fromNumber: string;
	toNumber: string;
	resumeUrl: string;
	accountId?: unknown;
	variables?: IDataObject;
	metadata?: IDataObject;
}

/**
 * The `POST /calls` request Call & Wait sends. n8n's resume URL is the call's `webhook_url`, so Dialora's final
 * call event resumes this execution. `account_id` goes only when an agency user picked an account (version 2).
 */
export function buildCallAndWaitRequest(input: CallAndWaitInput): {
	body: IDataObject;
	qs: IDataObject;
} {
	const body: IDataObject = {
		agent_id: input.agentId,
		from_number: input.fromNumber.trim(),
		to_number: input.toNumber,
		webhook_url: input.resumeUrl,
	};
	const qs: IDataObject = {};

	if (input.variables) body.variables = input.variables;

	if (input.metadata) body.metadata = input.metadata;

	if (typeof input.accountId === 'string' && input.accountId !== '') {
		qs.account_id = input.accountId;
	}

	return { body, qs };
}
