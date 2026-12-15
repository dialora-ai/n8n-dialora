import type { INodeProperties } from 'n8n-workflow';
import { unwrapData } from '../../../../common/pagination';
import { agentByIdDescription, agentCreateDescription } from './fields';

export const agentDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['agent'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create an agent',
				description:
					'Create an agent in one step, from scratch or from a template, optionally answering a phone number',
				routing: {
					request: { method: 'POST', url: '/api/v1/agents' },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Publish',
				value: 'publish',
				action: 'Publish an agent',
				description: 'Make the agent’s saved changes live, so calls use them',
				routing: {
					request: { method: 'POST', url: '=/api/v1/agents/{{$parameter.agentId}}/publish' },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update an agent',
				description:
					'Change an agent’s prompt, welcome message or other settings (saved as a draft until published)',
				routing: {
					request: { method: 'PATCH', url: '=/api/v1/agents/{{$parameter.agentId}}' },
					output: { postReceive: [unwrapData] },
				},
			},
		],
		default: 'create',
	},
	...agentCreateDescription,
	...agentByIdDescription,
];
