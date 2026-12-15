import type { INodeProperties } from 'n8n-workflow';
import { accountField } from '../../../../common/account';
import { idempotencyKeyField } from '../../../../common/idempotency';
import { sendJsonField } from '../../../../common/json';
import { agentLocator, phoneNumberLocator } from '../../../../common/locators';

const show = { operation: ['create'], resource: ['call'] };

export const SCHEDULED_AT_DESCRIPTION =
	'When to place the call: ISO 8601 with a UTC offset, between 1 minute and 90 days from now. Example: <code>{{ $now.plus(1, "day").toISO() }}</code>.';

export const callCreateDescription: INodeProperties[] = [
	{
		...accountField(show, 'resource'),
		description:
			'Optional. With an agency API key the call is placed from the account that holds the From Number; pick the account only when several accounts hold that number. Also narrows the agent and number lists.',
	},
	{
		...agentLocator(show, { description: 'The agent that makes the call' }),
		routing: { send: { type: 'body', property: 'agent_id', value: '={{ $parameter.agentId }}' } },
	},
	{
		...phoneNumberLocator(show),
		routing: {
			send: { type: 'body', property: 'from_number', value: '={{ $parameter.fromNumber }}' },
		},
	},
	{
		displayName: 'To Number',
		name: 'toNumber',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. +12125550199',
		displayOptions: { show },
		description: 'Number to call, in E.164 format, optionally with an extension',
		routing: { send: { type: 'body', property: 'to_number' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show },
		options: [
			{
				displayName: 'Calling Hours (JSON)',
				name: 'callingHours',
				type: 'json',
				default: '',
				placeholder:
					'{ "timezone": "America/New_York", "days": [1, 2, 3, 4, 5], "start": "09:00", "end": "17:00" }',
				description:
					'Only place the call inside these hours (days: 0 = Sunday to 6 = Saturday; times on a 24-hour clock). If they are closed when the call is due, it waits for them to open, within Max Wait.',
				routing: {
					send: {
						preSend: [
							sendJsonField('additionalFields.callingHours', 'Calling Hours', 'calling_hours'),
						],
					},
				},
			},
			{
				displayName: 'Dry Run',
				name: 'dryRun',
				type: 'boolean',
				default: false,
				description:
					'Whether to only check that the call could be placed (agent, number, credits, free lines) without dialling',
				routing: { send: { type: 'body', property: 'dry_run' } },
			},
			{
				displayName: 'Max Wait (Seconds)',
				name: 'maxWaitSeconds',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 86400 },
				default: 3600,
				description:
					'How long the call may wait for a free line before it is dropped and reported as failed',
				routing: { send: { type: 'body', property: 'max_wait_seconds' } },
			},
			{
				displayName: 'Metadata (JSON)',
				name: 'metadata',
				type: 'json',
				default: '',
				placeholder: '{ "crm_lead_id": "lead_8890" }',
				description:
					'Your own key/value pairs (text values), stored untouched and returned on the call and its webhook events',
				routing: {
					send: { preSend: [sendJsonField('additionalFields.metadata', 'Metadata', 'metadata')] },
				},
			},
			{
				displayName: 'On Busy',
				name: 'onBusy',
				type: 'options',
				default: 'queue',
				options: [
					{ name: 'Queue', value: 'queue', description: 'Wait for a free line' },
					{
						name: 'Reject',
						value: 'reject',
						description: 'Fail at once when every line is in use',
					},
				],
				description: 'What to do when every line of the account is in use',
				routing: { send: { type: 'body', property: 'on_busy' } },
			},
			{
				displayName: 'Scheduled At',
				name: 'scheduledAt',
				type: 'string',
				default: '',
				placeholder: 'e.g. 2026-07-01T14:30:00-04:00',
				description: SCHEDULED_AT_DESCRIPTION,
				routing: { send: { type: 'body', property: 'scheduled_at' } },
			},
			{
				displayName: 'Variables (JSON)',
				name: 'variables',
				type: 'json',
				default: '',
				placeholder: '{ "customer_name": "Alex" }',
				description: 'Values the agent prompt can use for this call',
				routing: {
					send: {
						preSend: [sendJsonField('additionalFields.variables', 'Variables', 'variables')],
					},
				},
			},
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				default: '',
				placeholder: 'e.g. https://example.com/hooks/dialora',
				description:
					'Public URL that receives the call’s final event (completed, failed, busy, no answer, canceled). To wait for the result inside n8n, use the Dialora Call & Wait node instead.',
				routing: { send: { type: 'body', property: 'webhook_url' } },
			},
		],
	},
	idempotencyKeyField(show),
];
