import {
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
} from 'n8n-workflow';
import { accountField } from '../common/account';
import { listSearch } from '../common/listSearch';
import {
	callsToCheck,
	ENDED_STATUSES,
	nextCursor,
	pruneEmitted,
	shouldWaitForAnalysis,
	type PollState,
} from './poll';

/** At most this many pages of 100 calls per poll; the rest is picked up on the next poll. */
const MAX_PAGES_PER_POLL = 10;

interface CallList {
	data?: IDataObject[];
	pagination?: { has_more?: boolean };
}

export class DialoraCallTrigger implements INodeType {
	methods = { listSearch };

	description: INodeTypeDescription = {
		displayName: 'Dialora Call Ended Trigger',
		name: 'dialoraCallTrigger',
		icon: { light: 'file:dialora.svg', dark: 'file:dialora.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: 'When a call ends',
		description: 'Starts the workflow when a Dialora call ends, inbound or outbound',
		defaults: { name: 'Dialora Call Ended Trigger' },
		polling: true,
		usableAsTool: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'dialoraApi', required: true }],
		properties: [
			{
				displayName:
					'Checks Dialora for calls that ended since the last check and outputs each one once, with its summary, transcript and extracted data. Works for every agent without setting up a webhook. Needs the <code>calls:read</code> scope.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			accountField({}, 'filter'),
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				options: [
					{
						displayName: 'Agent ID',
						name: 'agent_id',
						type: 'string',
						default: '',
						description: 'Only calls handled by this agent',
					},
					{
						displayName: 'Campaign ID',
						name: 'campaign_id',
						type: 'string',
						default: '',
						description: 'Only calls placed by this campaign',
					},
					{
						displayName: 'Direction',
						name: 'direction',
						type: 'options',
						default: 'inbound',
						options: [
							{ name: 'Inbound', value: 'inbound' },
							{ name: 'Outbound', value: 'outbound' },
						],
					},
				],
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Wait for Summary',
						name: 'waitForAnalysis',
						type: 'boolean',
						default: true,
						description:
							'Whether to hold a completed call back until its summary and extracted data are ready (up to 10 minutes)',
					},
				],
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const credentials = await this.getCredentials('dialoraApi');
		const baseUrl = String(credentials.baseUrl).replace(/\/$/, '');
		const filters = this.getNodeParameter('filters', {}) as IDataObject;
		const options = this.getNodeParameter('options', {}) as { waitForAnalysis?: boolean };
		const accountId = this.getNodeParameter('accountId', '', { extractValue: true }) as string;
		const baseQuery: IDataObject = { ...filters, status: ENDED_STATUSES.join(',') };

		if (accountId) baseQuery.account_id = accountId;

		const request = async (path: string, qs: IDataObject = {}) =>
			(await this.helpers.httpRequestWithAuthentication.call(this, 'dialoraApi', {
				method: 'GET',
				url: `${baseUrl}${path}`,
				qs,
				json: true,
			})) as IDataObject;

		if (this.getMode() === 'manual') {
			const latest = (await request('/api/v1/calls', {
				...baseQuery,
				sort_by: 'updated_at',
				sort_order: 'desc',
				limit: 1,
			})) as CallList;
			const call = latest.data?.[0];

			if (!call) return null;

			const detail = await request(`/api/v1/calls/${String(call.id)}`);

			return [this.helpers.returnJsonArray([detail.data as IDataObject])];
		}

		const state = this.getWorkflowStaticData('node') as PollState;
		const now = Date.now();

		if (!state.cursor) {
			state.cursor = new Date(now).toISOString();
			state.emitted = {};
			state.pending = [];

			return null;
		}

		const rows: IDataObject[] = [];

		for (let page = 1; page <= MAX_PAGES_PER_POLL; page++) {
			const list = (await request('/api/v1/calls', {
				...baseQuery,
				updated_after: state.cursor,
				sort_by: 'updated_at',
				sort_order: 'asc',
				limit: 100,
				page,
			})) as CallList;

			rows.push(...(list.data ?? []));

			if (list.pagination?.has_more !== true) break;
		}

		const emitted = { ...(state.emitted ?? {}) };
		const pending: string[] = [];
		const output: IDataObject[] = [];
		const ids = callsToCheck(rows, state);

		for (let index = 0; index < ids.length; index++) {
			const id = ids[index];

			if (id === undefined) continue;

			const call = (await request(`/api/v1/calls/${id}`)).data as IDataObject;

			if (shouldWaitForAnalysis(call, options.waitForAnalysis ?? true, now)) {
				pending.push(id);
				continue;
			}

			output.push(call);
			emitted[id] = now;
		}

		state.cursor = nextCursor(state.cursor, rows);
		state.emitted = pruneEmitted(emitted, now);
		state.pending = pending;

		return output.length > 0 ? [this.helpers.returnJsonArray(output)] : null;
	}
}
