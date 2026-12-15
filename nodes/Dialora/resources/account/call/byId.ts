import type { INodeProperties } from 'n8n-workflow';
import { accountField } from '../../../../common/account';
import { SCHEDULED_AT_DESCRIPTION } from './create';

const showForById = { operation: ['get', 'reschedule', 'cancel'], resource: ['call'] };

export const callByIdDescription: INodeProperties[] = [
	{
		displayName: 'Call ID',
		name: 'callId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. cm9x2k41r0001abcd12345678',
		displayOptions: { show: showForById },
		description: 'ID of the call, as returned by Create, Get Many or a call event',
	},
	accountField(showForById, 'resource'),
	{
		displayName: 'Scheduled At',
		name: 'scheduledAt',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 2026-07-01T16:00:00-04:00',
		displayOptions: { show: { operation: ['reschedule'], resource: ['call'] } },
		description: SCHEDULED_AT_DESCRIPTION,
		routing: { send: { type: 'body', property: 'scheduled_at' } },
	},
];
