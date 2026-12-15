import type { INodeProperties } from 'n8n-workflow';
import { accountField } from '../../../../common/account';
import { paginationFields } from '../../../../common/pagination';

const show = { operation: ['getAll'], resource: ['call'] };

export const callGetAllDescription: INodeProperties[] = [
	accountField(show, 'filter'),
	...paginationFields(show),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show },
		options: [
			{
				displayName: 'Agent ID',
				name: 'agent_id',
				type: 'string',
				default: '',
				description: 'Only calls handled by this agent',
				routing: { send: { type: 'query', property: 'agent_id' } },
			},
			{
				displayName: 'Campaign ID',
				name: 'campaign_id',
				type: 'string',
				default: '',
				description: 'Only calls placed by this campaign',
				routing: { send: { type: 'query', property: 'campaign_id' } },
			},
			{
				displayName: 'Created After',
				name: 'created_after',
				type: 'string',
				default: '',
				placeholder: 'e.g. 2026-11-01',
				description:
					'Only calls created at or after this time: a date like 2026-11-01 or a date and time like 2026-11-01T09:00:00Z',
				routing: { send: { type: 'query', property: 'created_after' } },
			},
			{
				displayName: 'Created Before',
				name: 'created_before',
				type: 'string',
				default: '',
				placeholder: 'e.g. 2026-12-01',
				description:
					'Only calls created at or before this time: a date like 2026-12-01 or a date and time like 2026-12-01T09:00:00Z',
				routing: { send: { type: 'query', property: 'created_before' } },
			},
			{
				displayName: 'Direction',
				name: 'direction',
				type: 'options',
				default: 'outbound',
				options: [
					{ name: 'Inbound', value: 'inbound' },
					{ name: 'Outbound', value: 'outbound' },
				],
				routing: { send: { type: 'query', property: 'direction' } },
			},
			{
				displayName: 'Extracted Field',
				name: 'extracted_field',
				type: 'string',
				default: '',
				placeholder: 'e.g. appointment_booked',
				description:
					'Only calls whose extracted data has this field (lowercase letters, digits and underscores). Add Extracted Value to also match its value.',
				routing: { send: { type: 'query', property: 'extracted_field' } },
			},
			{
				displayName: 'Extracted Value',
				name: 'extracted_value',
				type: 'string',
				default: '',
				placeholder: 'e.g. true',
				description: 'With Extracted Field: only calls where that field has this value',
				routing: { send: { type: 'query', property: 'extracted_value' } },
			},
			{
				displayName: 'From Number',
				name: 'from_number',
				type: 'string',
				default: '',
				placeholder: 'e.g. +12125550123',
				description: 'Only calls from this number (E.164)',
				routing: { send: { type: 'query', property: 'from_number' } },
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Text to look for in the call',
				routing: { send: { type: 'query', property: 'q' } },
			},
			{
				displayName: 'Sentiment',
				name: 'sentiment',
				type: 'options',
				default: 'positive',
				options: [
					{ name: 'Negative', value: 'negative' },
					{ name: 'Neutral', value: 'neutral' },
					{ name: 'Positive', value: 'positive' },
				],
				routing: { send: { type: 'query', property: 'sentiment' } },
			},
			{
				displayName: 'Sort By',
				name: 'sort_by',
				type: 'options',
				default: 'created_at',
				options: [
					{ name: 'Created At', value: 'created_at' },
					{ name: 'Duration', value: 'duration_s' },
					{ name: 'Updated At', value: 'updated_at' },
				],
				routing: { send: { type: 'query', property: 'sort_by' } },
			},
			{
				displayName: 'Sort Order',
				name: 'sort_order',
				type: 'options',
				default: 'desc',
				options: [
					{ name: 'Ascending', value: 'asc' },
					{ name: 'Descending', value: 'desc' },
				],
				routing: { send: { type: 'query', property: 'sort_order' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'string',
				default: '',
				placeholder: 'e.g. failed,no-answer',
				description:
					'Only calls with this status, such as completed, voicemail, failed, no-answer, busy or queued. Separate up to 10 with commas. Scheduled or waiting calls are listed with <code>scheduled</code> or <code>waiting</code>, which cannot be combined with other statuses.',
				routing: { send: { type: 'query', property: 'status' } },
			},
			{
				displayName: 'To Number',
				name: 'to_number',
				type: 'string',
				default: '',
				placeholder: 'e.g. +12125550199',
				description: 'Only calls to this number (E.164)',
				routing: { send: { type: 'query', property: 'to_number' } },
			},
		],
	},
];
