import type { INodeProperties } from 'n8n-workflow';
import { accountField } from '../../../../common/account';
import { idempotencyKeyField } from '../../../../common/idempotency';
import {
	agentLocator,
	campaignLocator,
	contactGroupLocator,
	phoneNumberLocator,
} from '../../../../common/locators';
import { paginationFields } from '../../../../common/pagination';
import { sendCallingWindow } from './callingWindow';

const showForCreate = { operation: ['create'], resource: ['campaign'] };
const showForById = {
	operation: ['get', 'changeStatus', 'getContacts', 'getAnalytics'],
	resource: ['campaign'],
};
const showForContacts = { operation: ['getContacts'], resource: ['campaign'] };

const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const campaignCreateDescription: INodeProperties[] = [
	accountField(showForCreate, 'target'),
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. November reactivation',
		displayOptions: { show: showForCreate },
		routing: { send: { type: 'body', property: 'title' } },
	},
	{
		...agentLocator(showForCreate, {
			description: 'The agent that makes the calls; it must have been published at least once',
		}),
		routing: { send: { type: 'body', property: 'agent_id', value: '={{ $parameter.agentId }}' } },
	},
	{
		...contactGroupLocator(showForCreate, { description: 'The contacts the campaign calls' }),
		routing: {
			send: { type: 'body', property: 'contact_group_id', value: '={{ $parameter.groupId }}' },
		},
	},
	{
		...phoneNumberLocator(showForCreate, {
			description: 'One of the account’s active numbers the calls come from',
		}),
		routing: {
			send: { type: 'body', property: 'from_number', value: '={{ $parameter.fromNumber }}' },
		},
	},
	{
		displayName: 'Start At',
		name: 'startAt',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 2026-01-15T09:00:00-05:00',
		displayOptions: { show: showForCreate },
		description:
			'When the campaign may start calling: a future time in ISO 8601 with an offset or Z. Example: <code>{{ $now.plus(1, "hour").toISO() }}</code>.',
		routing: { send: { type: 'body', property: 'start_at' } },
	},
	{
		displayName: 'Time Zone',
		name: 'timeZone',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. America/New_York',
		displayOptions: { show: showForCreate },
		description:
			'IANA time zone the calling window is read in, such as America/New_York or UTC. Abbreviations like EST are refused.',
		routing: { send: { type: 'body', property: 'time_zone' } },
	},
	{
		displayName: 'Contacts Agreed to Be Called',
		name: 'consent',
		type: 'boolean',
		required: true,
		default: false,
		displayOptions: { show: showForCreate },
		description:
			'Whether you confirm the contacts agreed to be called. The campaign cannot be created without it.',
		routing: { send: { type: 'body', property: 'consent' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showForCreate },
		options: [
			{
				displayName: 'Call Delay (Seconds)',
				name: 'callDelaySeconds',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 3600 },
				default: 0,
				description: 'Seconds to wait between one call and the next',
				routing: { send: { type: 'body', property: 'call_delay_s' } },
			},
			{
				displayName: 'Calling Days',
				name: 'callingDays',
				type: 'multiOptions',
				default: [],
				options: WEEKDAYS.map((day) => ({
					name: day.charAt(0).toUpperCase() + day.slice(1),
					value: day,
				})),
				description:
					'Days the campaign may place calls, in the time zone above. Leave empty for no calling window.',
				routing: { send: { preSend: [sendCallingWindow] } },
			},
			{
				displayName: 'Calling End Time',
				name: 'callingEnd',
				type: 'string',
				default: '17:00',
				placeholder: 'e.g. 17:00',
				description: 'With Calling Days: when calls stop each day (24-hour HH:mm)',
			},
			{
				displayName: 'Calling Start Time',
				name: 'callingStart',
				type: 'string',
				default: '09:00',
				placeholder: 'e.g. 09:00',
				description: 'With Calling Days: when calls may start each day (24-hour HH:mm)',
			},
			{
				displayName: 'Retry',
				name: 'retry',
				type: 'options',
				default: 'none',
				options: [
					{ name: 'After 24 Hours', value: 'after_24_hours' },
					{ name: 'After 48 Hours', value: 'after_48_hours' },
					{ name: 'Immediately', value: 'immediately' },
					{ name: 'None', value: 'none' },
				],
				description: 'Whether and when to call again a contact who did not answer',
				routing: { send: { type: 'body', property: 'retry' } },
			},
		],
	},
	idempotencyKeyField(showForCreate),
];

export const campaignByIdDescription: INodeProperties[] = [
	campaignLocator(showForById),
	accountField(showForById, 'resource'),
	{
		displayName: 'Status',
		name: 'status',
		type: 'options',
		required: true,
		default: 'active',
		displayOptions: { show: { operation: ['changeStatus'], resource: ['campaign'] } },
		options: [
			{
				name: 'Active',
				value: 'active',
				description:
					'Start a draft (calls begin at Start At) or resume a paused campaign. This places real calls.',
			},
			{ name: 'Paused', value: 'paused', description: 'Pause calling; resume later with Active' },
			{
				name: 'Stopped',
				value: 'stopped',
				description: 'End the campaign for good and hang up its calls in progress',
			},
		],
		routing: { send: { type: 'body', property: 'status' } },
	},
	...paginationFields(showForContacts),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: showForContacts },
		options: [
			{
				displayName: 'Outcome',
				name: 'status',
				type: 'options',
				default: 'completed',
				options: [
					{ name: 'Balance Low', value: 'balance-low' },
					{ name: 'Blocked', value: 'blocked' },
					{ name: 'Busy', value: 'busy' },
					{ name: 'Call Disconnected', value: 'call-disconnected' },
					{ name: 'Canceled', value: 'canceled' },
					{ name: 'Completed', value: 'completed' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'In Progress', value: 'in-progress' },
					{ name: 'Initiated', value: 'initiated' },
					{ name: 'No Answer', value: 'no-answer' },
					{ name: 'Queued', value: 'queued' },
					{ name: 'Ringing', value: 'ringing' },
					{ name: 'Voicemail', value: 'voicemail' },
				],
				description: 'Only contacts with this outcome',
				routing: { send: { type: 'query', property: 'status' } },
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Text in the name or phone number',
				routing: { send: { type: 'query', property: 'q' } },
			},
		],
	},
];
