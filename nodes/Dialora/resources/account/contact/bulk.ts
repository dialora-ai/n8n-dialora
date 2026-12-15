import {
	NodeApiError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type JsonObject,
} from 'n8n-workflow';
import { parseJsonObject } from '../../../../common/json';

/** `POST /contacts/bulk` takes at most this many contacts, all for one group. */
export const MAX_BULK_ROWS = 1000;

export interface ContactRowInput {
	firstName: string;
	lastName: string;
	phone: string;
	email?: string;
	context?: IDataObject;
}

export interface BulkRow {
	itemIndex: number;
	accountId: string;
	groupId: string;
	contact: IDataObject;
}

export interface BulkRequest {
	accountId: string;
	groupId: string;
	rows: BulkRow[];
}

interface BulkResult {
	index: number;
	status: string;
	id?: string;
	error?: IDataObject;
}

export function buildContactRow(input: ContactRowInput): IDataObject {
	const contact: IDataObject = {
		first_name: input.firstName,
		last_name: input.lastName,
		phone: input.phone,
	};
	const email = input.email?.trim() ?? '';

	if (email !== '') {
		contact.email = email;
	}

	if (input.context !== undefined) {
		contact.context = input.context;
	}

	return contact;
}

/**
 * One request per account + group, in the order the items arrive, starting a new request when the current
 * one for that group is full.
 */
export function planBulkRequests(rows: BulkRow[], maxRows = MAX_BULK_ROWS): BulkRequest[] {
	const requests: BulkRequest[] = [];
	const openRequest = new Map<string, BulkRequest>();

	for (let index = 0; index < rows.length; index++) {
		const row = rows[index];

		if (!row) continue;

		const key = `${row.accountId}\u0000${row.groupId}`;
		const current = openRequest.get(key);

		if (current === undefined || current.rows.length >= maxRows) {
			const created: BulkRequest = { accountId: row.accountId, groupId: row.groupId, rows: [row] };

			requests.push(created);
			openRequest.set(key, created);
			continue;
		}

		current.rows.push(row);
	}

	return requests;
}

/** Turn the per-row results back into the input item each row came from. */
export function mapBulkResults(
	request: BulkRequest,
	results: BulkResult[],
): Array<{ itemIndex: number; json: IDataObject }> {
	const output: Array<{ itemIndex: number; json: IDataObject }> = [];

	for (let index = 0; index < results.length; index++) {
		const result = results[index];
		const row = result ? request.rows[result.index] : undefined;

		if (!result || !row) continue;

		const json: IDataObject = { status: result.status, group_id: request.groupId, ...row.contact };

		if (result.id !== undefined) json.id = result.id;

		if (result.error !== undefined) json.error = result.error;

		output.push({ itemIndex: row.itemIndex, json });
	}

	return output;
}

export async function contactCreateMany(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
	const items = this.getInputData();
	const rows: BulkRow[] = [];

	for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
		const additional = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;

		rows.push({
			itemIndex,
			accountId: this.getNodeParameter('accountId', itemIndex, '', {
				extractValue: true,
			}) as string,
			groupId: this.getNodeParameter('groupId', itemIndex, '', { extractValue: true }) as string,
			contact: buildContactRow({
				firstName: this.getNodeParameter('firstName', itemIndex) as string,
				lastName: this.getNodeParameter('lastName', itemIndex, '') as string,
				phone: this.getNodeParameter('phone', itemIndex) as string,
				email: additional.email as string | undefined,
				context: parseJsonObject(this.getNode(), additional.context, 'Context'),
			}),
		});
	}

	const credentials = await this.getCredentials('dialoraApi');
	const baseUrl = String(credentials.baseUrl).replace(/\/$/, '');
	const requests = planBulkRequests(rows);
	const outputByItem: INodeExecutionData[][] = items.map(() => []);

	for (let index = 0; index < requests.length; index++) {
		const request = requests[index];

		if (!request) continue;

		try {
			const response = (await this.helpers.httpRequestWithAuthentication.call(this, 'dialoraApi', {
				method: 'POST',
				url: `${baseUrl}/api/v1/contacts/bulk`,
				qs: request.accountId ? { account_id: request.accountId } : {},
				body: { group_id: request.groupId, contacts: request.rows.map((row) => row.contact) },
				json: true,
			})) as { data?: { results?: BulkResult[] } };

			const mapped = mapBulkResults(request, response.data?.results ?? []);

			for (let resultIndex = 0; resultIndex < mapped.length; resultIndex++) {
				const result = mapped[resultIndex];

				if (!result) continue;

				outputByItem[result.itemIndex]?.push({
					json: result.json,
					pairedItem: { item: result.itemIndex },
				});
			}
		} catch (error) {
			if (!this.continueOnFail()) {
				throw new NodeApiError(this.getNode(), error as JsonObject);
			}

			for (let rowIndex = 0; rowIndex < request.rows.length; rowIndex++) {
				const row = request.rows[rowIndex];

				if (!row) continue;

				outputByItem[row.itemIndex]?.push({
					json: { error: (error as Error).message, group_id: request.groupId, ...row.contact },
					pairedItem: { item: row.itemIndex },
				});
			}
		}
	}

	return [outputByItem.flat()];
}
