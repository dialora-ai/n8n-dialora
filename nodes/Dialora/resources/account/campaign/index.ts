import type { INodeProperties } from 'n8n-workflow';
import { unwrapData } from '../../../../common/pagination';
import { campaignByIdDescription, campaignCreateDescription } from './fields';

const byIdUrl = '=/api/v1/campaigns/{{$parameter.campaignId}}';

export const campaignDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['campaign'] } },
		options: [
			{
				name: 'Change Status',
				value: 'changeStatus',
				action: 'Change the status of a campaign',
				description:
					'Start, pause, resume or stop a campaign. Starting or resuming places real calls.',
				routing: {
					request: { method: 'PATCH', url: `${byIdUrl}/status` },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Create',
				value: 'create',
				action: 'Create a campaign',
				description:
					'Create a draft campaign that calls a contact group; start it with Change Status',
				routing: {
					request: { method: 'POST', url: '/api/v1/campaigns' },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a campaign',
				description: 'Get a campaign and its current status',
				routing: {
					request: { method: 'GET', url: byIdUrl },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Get Analytics',
				value: 'getAnalytics',
				action: 'Get analytics of a campaign',
				description: 'Get how a campaign is going: contacts dialled, outcomes, connect rate, leads',
				routing: {
					request: { method: 'GET', url: `${byIdUrl}/analytics` },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Get Contacts',
				value: 'getContacts',
				action: 'Get contacts of a campaign',
				description:
					'Get each contact the campaign called or will call, with its outcome and call ID',
				routing: {
					request: { method: 'GET', url: `${byIdUrl}/contacts` },
					output: { postReceive: [unwrapData] },
				},
			},
		],
		default: 'create',
	},
	...campaignCreateDescription,
	...campaignByIdDescription,
];
