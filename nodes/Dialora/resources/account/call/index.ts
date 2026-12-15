import type { INodeProperties } from 'n8n-workflow';
import { unwrapData } from '../../../../common/pagination';
import { callByIdDescription } from './byId';
import { callCreateDescription } from './create';
import { callGetAllDescription } from './getAll';
import { flattenCreatedCall } from './responses';

const showOnlyForCalls = { resource: ['call'] };

export const callDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: showOnlyForCalls },
		options: [
			{
				name: 'Cancel',
				value: 'cancel',
				action: 'Cancel a call',
				description:
					'Cancel a call that has not started yet (scheduled or waiting for a free line)',
				routing: {
					request: { method: 'DELETE', url: '=/api/v1/calls/{{$parameter.callId}}' },
					output: {
						postReceive: [
							{
								type: 'set',
								properties: { value: '={{ { "id": $parameter.callId, "canceled": true } }}' },
							},
						],
					},
				},
			},
			{
				name: 'Create',
				value: 'create',
				action: 'Create a call',
				description: 'Place an outbound call now or at a scheduled time. This dials a real number.',
				routing: {
					request: { method: 'POST', url: '/api/v1/calls' },
					output: { postReceive: [flattenCreatedCall] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a call',
				description: 'Get a call with its summary, transcript and extracted data',
				routing: {
					request: { method: 'GET', url: '=/api/v1/calls/{{$parameter.callId}}' },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many calls',
				description: 'Search calls by status, outcome, extracted data, agent, campaign or date',
				routing: {
					request: { method: 'GET', url: '/api/v1/calls' },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Reschedule',
				value: 'reschedule',
				action: 'Reschedule a call',
				description: 'Move a call that has not started yet to a new time',
				routing: {
					request: { method: 'PATCH', url: '=/api/v1/calls/{{$parameter.callId}}' },
					output: { postReceive: [unwrapData] },
				},
			},
		],
		default: 'create',
	},
	...callCreateDescription,
	...callByIdDescription,
	...callGetAllDescription,
];
