import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';

export interface CallingWindowInput {
	callingDays?: string[];
	callingStart?: string;
	callingEnd?: string;
}

/** Build `calling_window` from the node's day/time inputs; no days picked means no window is sent. */
export function buildCallingWindow(input: CallingWindowInput): IDataObject | undefined {
	const days = input.callingDays ?? [];

	if (days.length === 0) {
		return undefined;
	}

	return {
		days,
		start_time: input.callingStart || '09:00',
		end_time: input.callingEnd || '17:00',
	};
}

export async function sendCallingWindow(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const window = buildCallingWindow(
		this.getNodeParameter('additionalFields', {}) as CallingWindowInput,
	);

	if (window) {
		requestOptions.body = {
			...((requestOptions.body ?? {}) as IDataObject),
			calling_window: window,
		};
	}

	return requestOptions;
}
